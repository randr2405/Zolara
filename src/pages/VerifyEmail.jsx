import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

const MESSAGES = {
  wrong: 'That code is not correct. Check the email and try again.',
  expired: 'That code has expired. Send a new one.',
  attempts: 'Too many tries. Send a new code.',
  wait: 'Please wait a minute before asking for another code.',
  limit: 'You have reached today’s limit for new codes. Try again tomorrow.',
}

export default function VerifyEmail() {
  const { user, loading, needsOtp, refreshUser, logout } = useAuth()
  const [code, setCode] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function call(body) {
    const token = await user.getIdToken()
    const res = await fetch('/api/otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error)
    if (data.verified) await refreshUser()
  }

  async function run(body, success, quiet) {
    setError('')
    setNote('')
    setBusy(true)
    try {
      await call(body)
      setNote(success)
    } catch (err) {
      if (!(quiet && err.message === 'wait')) {
        setError(MESSAGES[err.message] || 'Something went wrong. Please try again.')
      }
    }
    setBusy(false)
  }

  useEffect(() => {
    if (needsOtp) run({ action: 'send' }, '', true)
  }, [user?.uid])

  if (loading) return <p className="p-6 text-center">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (!needsOtp) return <Navigate to="/account" replace />

  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="text-2xl font-semibold text-emerald-brand">Confirm your email</h1>
      <p className="mt-2 text-sm">Enter the 6-digit code sent to {user.email}. Check your spam folder too.</p>
      <form
        className="mt-6 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          run({ action: 'verify', code }, '')
        }}
      >
        <input
          aria-label="6-digit code"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className="w-full rounded-xl border border-gold/50 bg-white p-3 text-center text-2xl tracking-[0.5em] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
        />
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        {note && <p role="status" className="text-sm text-emerald-brand">{note}</p>}
        <button
          disabled={busy || code.length !== 6}
          className="min-h-[48px] rounded-full bg-emerald-brand px-6 font-medium text-cream disabled:opacity-60"
        >
          Confirm email
        </button>
      </form>
      <div className="mt-4 flex justify-between text-sm text-emerald-brand underline">
        <button type="button" disabled={busy} onClick={() => run({ action: 'send' }, 'New code sent.')}>
          Send a new code
        </button>
        <button type="button" onClick={logout}>Log out</button>
      </div>
    </main>
  )
}