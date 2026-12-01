import crypto from 'node:crypto'
import { adminDb, FieldValue } from './_lib/admin.js'
import { sign } from './_lib/ikhokha.js'
import { notifyEvent } from './_lib/notifications.js'

const COLLECTION = { booking: 'bookings', order: 'orders' }
const CALLBACK_PATH = '/api/ikhokha-notify'

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''))
  const y = Buffer.from(String(b || ''))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : { ...(req.body || {}) }
    delete body.text

    const appId = String(req.headers['ik-appid'] || '')
    if (!safeEqual(appId, (process.env.IKHOKHA_APP_ID || '').trim())) {
      console.error('ikhokha-notify: app id mismatch')
      return res.status(403).end()
    }

    const expected = sign(CALLBACK_PATH, JSON.stringify(body))
    if (!safeEqual(expected, req.headers['ik-sign'])) {
      console.error('ikhokha-notify: bad signature')
      return res.status(403).end()
    }

    const payRef = adminDb.collection('payments').doc(String(body.externalTransactionID || '_'))
    const paySnap = await payRef.get()
    if (!paySnap.exists) {
      console.error('ikhokha-notify: unknown payment')
      return res.status(400).end()
    }
    const payment = paySnap.data()
    if (payment.paylinkId && body.paylinkID && payment.paylinkId !== body.paylinkID) {
      console.error('ikhokha-notify: paylink mismatch')
      return res.status(400).end()
    }

    if (body.status !== 'SUCCESS' || body.responseCode !== '00') {
      if (payment.status === 'pending') {
        await payRef.update({ status: 'failed', updatedAt: FieldValue.serverTimestamp() })
      }
      return res.status(200).end()
    }

    const pct = parseFloat(process.env.IKHOKHA_FEE_PERCENT || '0') || 0
    const feeCents = Math.round((payment.amountCents * pct) / 100)

    const paidNow = await adminDb.runTransaction(async (tx) => {
      const current = await tx.get(payRef)
      const p = current.data()
      if (p.status === 'paid') return null
      const itemRef = adminDb.collection(COLLECTION[p.kind]).doc(p.refId)
      const itemSnap = await tx.get(itemRef)
      const itemOk = itemSnap.exists && itemSnap.data().status === 'confirmed'
      tx.update(payRef, {
        status: 'paid',
        pfPaymentId: body.paylinkID || '',
        feeCents,
        feeEstimated: true,
        needsAttention: !itemOk,
        paidAt: FieldValue.serverTimestamp(),
      })
      if (itemSnap.exists) {
        tx.update(itemRef, {
          paymentStatus: 'paid',
          paymentId: payRef.id,
          paidCents: p.amountCents,
          feeCents,
          paidAt: FieldValue.serverTimestamp(),
        })
      }
      return { kind: p.kind, id: p.refId }
    })

    if (paidNow) {
      try {
        await notifyEvent({ kind: paidNow.kind, id: paidNow.id, event: 'paid' })
      } catch (err) {
        console.error('ikhokha-notify: paid email failed', err)
      }
    }

    return res.status(200).end()
  } catch (err) {
    console.error('ikhokha-notify', err)
    return res.status(500).end()
  }
}