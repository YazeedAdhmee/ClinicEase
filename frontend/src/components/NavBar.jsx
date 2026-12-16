// Top navigation. The links depend on the logged-in user's role.
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'

function NavBar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="nav">
      <Link to="/" className="brand">ClinicEase</Link>
      <nav className="nav-links">
        <NavLink to="/" end>Doctors</NavLink>
        {user?.role === 'PATIENT' && <NavLink to="/my-appointments">My appointments</NavLink>}
        {user?.role === 'DOCTOR' && <NavLink to="/schedule">My schedule</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/admin/doctors">Manage doctors</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/admin/services">Services</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/admin/working-hours">Working hours</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/admin/appointments">Appointments</NavLink>}
        {user?.role === 'ADMIN' && <NavLink to="/admin/report">Report</NavLink>}
      </nav>
      <div className="nav-user">
        {user ? (
          <>
            <span className="muted">{user.fullName}</span>
            <button type="button" className="button-secondary" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register">Register</NavLink>
          </>
        )}
      </div>
    </header>
  )
}

export default NavBar
