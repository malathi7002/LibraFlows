
import { Link, useLocation } from 'react-router-dom'
import './StudentNavbar.css'

function StudentNavbar() {
  const location = useLocation()

  const links = [
    { name: 'Dashboard', path: '/student-dashboard' },
    { name: 'Browse Books', path: '/books' },
    { name: 'My Books', path: '/my-books' },
    { name: 'Reservations', path: '/reservations' },
    { name: 'AI Assistant', path: '/assistant' },
    { name: 'Notifications', path: '/notifications' }
  ]

  return (
    <nav className="common-student-navbar">

      <Link to="/" className="common-student-brand">
        Libra<span>Flows</span>
      </Link>

      <div className="common-student-links">
        {links.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            className={
              location.pathname === link.path ? 'active' : ''
            }
          >
            {link.name}
          </Link>
        ))}
      </div>

      <Link to="/login" className="common-student-logout">
        Logout
      </Link>

    </nav>
  )
}

export default StudentNavbar
