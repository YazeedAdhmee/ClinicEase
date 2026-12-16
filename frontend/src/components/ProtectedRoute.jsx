// Wraps a page that needs a logged-in user with one of the given roles.
// Not logged in -> go to the login page. Wrong role -> show a message.
// (The backend checks the role again; this only improves the UI.)
import { Navigate } from 'react-router'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute({ roles, children }) {
  const { user, checking } = useAuth()

  if (checking) {
    return <p className="muted">Loading...</p>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (roles && !roles.includes(user.role)) {
    return <p className="error">You do not have access to this page.</p>
  }
  return children
}

export default ProtectedRoute
