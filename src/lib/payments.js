import { auth } from './firebase'

const MESSAGES = {
  not_confirmed: 'The supplier has not accepted this yet.',
  already_paid: 'This has already been paid.',
  listing: 'This listing is no longer available. Please contact the supplier.',
  amount: 'The amount could not be worked out. Please contact the supplier.',
}

export function paymentErrorMessage(err) {
  return MESSAGES[err?.message] || 'Could not start the payment. Please try again.'
}

export async function startPayment(kind, id) {
  const user = auth.currentUser
  if (!user) throw new Error('auth')
  const token = await user.getIdToken()
  const res = await fetch('/api/ikhokha-create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ kind, id }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'server')
  if (!data.url) throw new Error('server')

  window.location.href = data.url
}