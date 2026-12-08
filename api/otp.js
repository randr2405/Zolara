import { createHash, randomInt } from 'node:crypto'
import { adminAuth, adminDb } from './_lib/admin.js'
import { sendEmail, siteUrl } from './_lib/email.js'

const EXPIRY = 10 * 60 * 1000
const COOLDOWN = 60 * 1000
const DAY = 24 * 60 * 60 * 1000
const MAX_SENDS = 8
const MAX_ATTEMPTS = 5

const hash = (uid, code) => createHash('sha256').update(`${uid}:${code}`).digest('hex')

function fail(res, status, error) {
  return res.status(status).json({ error })
}

async function send(res, user, ref) {
  const code = String(randomInt(0, 1000000)).padStart(6, '0')
  const now = Date.now()
  const problem = await adminDb.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data() || {}
    const fresh = now - (data.windowStart || 0) > DAY
    const sends = fresh ? 0 : data.sends || 0
    if (now - (data.sentAt || 0) < COOLDOWN) return 'wait'
    if (sends >= MAX_SENDS) return 'limit'
    tx.set(ref, {
      hash: hash(user.uid, code),
      expiresAt: now + EXPIRY,
      sentAt: now,
      sends: sends + 1,
      windowStart: fresh ? now : data.windowStart,
      attempts: 0,
    })
    return ''
  })
  if (problem) return fail(res, 429, problem)

  try {
    await sendEmail({
      to: user.email,
      subject: `${code} is your Zolara code`,
      heading: 'Confirm your email',
      lines: ['Enter this code on Zolara to finish creating your account.', 'It expires in 10 minutes.'],
      details: [['Your code', code]],
    })
  } catch (err) {
    await ref.update({ sentAt: 0 })
    throw err
  }
  return res.status(200).json({ sent: true })
}

async function verify(res, user, ref, code) {
  const problem = await adminDb.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data()
    if (!data || Date.now() > data.expiresAt) return 'expired'
    if (data.attempts >= MAX_ATTEMPTS) return 'attempts'
    if (data.hash !== hash(user.uid, code)) {
      tx.update(ref, { attempts: data.attempts + 1 })
      return 'wrong'
    }
    return ''
  })
  if (problem) return fail(res, 400, problem)

  await adminAuth.updateUser(user.uid, { emailVerified: true })
  await ref.delete()

  const profile = (await adminDb.collection('users').doc(user.uid).get()).data() || {}
  const seller = profile.role === 'seller'
  await sendEmail({
    to: user.email,
    subject: 'Welcome to Zolara',
    heading: `Welcome to Zolara, ${profile.displayName || user.displayName || 'there'}`,
    lines: [
      'Your email is confirmed and your account is ready.',
      seller
        ? 'Next, set up your business profile so we can review it.'
        : 'Browse local suppliers to shop and book.',
    ],
    button: seller
      ? { label: 'Set up my business', url: `${siteUrl()}/seller` }
      : { label: 'Browse the shop', url: `${siteUrl()}/shop` },
  }).catch((err) => console.error('otp welcome', err))

  return res.status(200).json({ verified: true })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return fail(res, 405, 'method')
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) return fail(res, 401, 'auth')
    const decoded = await adminAuth.verifyIdToken(token)
    const user = await adminAuth.getUser(decoded.uid)
    if (user.emailVerified) return res.status(200).json({ verified: true })

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
    const ref = adminDb.collection('emailCodes').doc(user.uid)
    if (body.action === 'send') return await send(res, user, ref)
    if (body.action === 'verify' && /^\d{6}$/.test(body.code)) return await verify(res, user, ref, body.code)
    return fail(res, 400, 'request')
  } catch (err) {
    console.error('otp', err)
    return fail(res, 500, 'server')
  }
}