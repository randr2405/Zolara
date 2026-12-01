import crypto from 'node:crypto'

const BASE = 'https://api.ikhokha.com'
export const PAY_PATH = '/public-api/v1/api/payment'

const escape = (s) => s.replace(/[\\"']/g, '\\$&').replace(/\u0000/g, '\\0')

export function sign(path, body = '') {
  const secret = (process.env.IKHOKHA_APP_SECRET || '').trim()
  return crypto.createHmac('sha256', secret).update(escape(path + body)).digest('hex')
}

export async function createPaylink(payload) {
  const body = JSON.stringify(payload)
  const res = await fetch(BASE + PAY_PATH, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'IK-APPID': (process.env.IKHOKHA_APP_ID || '').trim(),
      'IK-SIGN': sign(PAY_PATH, body),
    },
    body,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.responseCode !== '00' || !data.paylinkUrl) {
    throw new Error(`ikhokha ${res.status} ${data.responseCode || ''} ${data.message || ''}`.slice(0, 300))
  }
  return data
}