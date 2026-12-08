import { auth } from './firebase'

export async function notify(kind, id, event) {
  try {
    const user = auth.currentUser
    if (!user) return
    const token = await user.getIdToken()
    const res = await fetch('/api/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, id, event }),
      keepalive: true,
    })
    console.log('notify', kind, event, res.status, await res.text())
  } catch (err) {
    console.error('notify', err)
  }
}