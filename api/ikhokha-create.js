import { adminAuth, adminDb, FieldValue } from './_lib/admin.js'
import { createPaylink } from './_lib/ikhokha.js'

const COLLECTION = { booking: 'bookings', order: 'orders' }

function fail(res, status, error) {
  return res.status(status).json({ error })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'method')
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) return fail(res, 401, 'auth')
    const decoded = await adminAuth.verifyIdToken(token)

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const { kind, id } = body
    const col = COLLECTION[kind]
    if (!col || typeof id !== 'string' || !id) return fail(res, 400, 'request')

    const snap = await adminDb.collection(col).doc(id).get()
    if (!snap.exists) return fail(res, 404, 'not_found')
    const item = snap.data()
    if (item.buyerId !== decoded.uid) return fail(res, 403, 'forbidden')
    if (item.status !== 'confirmed') return fail(res, 409, 'not_confirmed')
    if (item.paymentStatus === 'paid') return fail(res, 409, 'already_paid')

    const listing = await adminDb.collection('listings').doc(item.listingId).get()
    if (!listing.exists) return fail(res, 409, 'listing')
    const unit = listing.data().priceCents
    const quantity = kind === 'order' ? item.quantity : 1
    const amountCents = unit * quantity
    if (!Number.isInteger(unit) || !Number.isInteger(quantity) || unit < 1 || quantity < 1) {
      return fail(res, 409, 'amount')
    }

    const payRef = adminDb.collection('payments').doc()
    await payRef.set({
      kind,
      refId: id,
      provider: 'ikhokha',
      buyerId: item.buyerId,
      sellerId: item.sellerId,
      sellerName: item.sellerName || '',
      title: item.listingTitle || '',
      amountCents,
      status: 'pending',
      createdAt: FieldValue.serverTimestamp(),
    })

    const site = (process.env.SITE_URL || '').replace(/\/$/, '')
    const link = await createPaylink({
      entityID: (process.env.IKHOKHA_APP_ID || '').trim(),
      externalEntityID: item.sellerId,
      amount: amountCents,
      currency: 'ZAR',
      requesterUrl: site,
      mode: process.env.IKHOKHA_MODE || 'live',
      description: String(item.listingTitle || 'Zolara order').slice(0, 100),
      externalTransactionID: payRef.id,
      urls: {
        callbackUrl: `${site}/api/ikhokha-notify`,
        successPageUrl: `${site}/payment/success?type=${kind}&id=${id}`,
        failurePageUrl: `${site}/payment/cancelled?type=${kind}&id=${id}`,
        cancelUrl: `${site}/payment/cancelled?type=${kind}&id=${id}`,
      },
    })

    await payRef.update({ paylinkId: link.paylinkID || '' })
    return res.status(200).json({ url: link.paylinkUrl })
  } catch (err) {
    console.error('ikhokha-create', err)
    return fail(res, 500, 'server')
  }
}