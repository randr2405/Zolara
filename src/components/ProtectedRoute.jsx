import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children, role }) {
  const { user, profile, loading, needsOtp } = useAuth()
  if (loading) return <p className="p-6 text-center">Loading…</p>
  if (!user) return <Navigate to="/login" replace />
  if (needsOtp) return <Navigate to="/verify" replace />
  if (role && profile?.role !== role) return <Navigate to="/" replace />
  return children
}