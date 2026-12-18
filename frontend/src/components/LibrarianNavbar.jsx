
import { Link, useLocation } from 'react-router-dom'
import './LibrarianNavbar.css'

function LibrarianNavbar() {
  const location = useLocation()

  const links = [
    { name: 'Dashboard', path: '/librarian-dashboard' },
    { name: 'Manage Books', path: '/manage-books' },
    { name: 'Reservations', path: '/manage-reservations' },
    { name: 'Students', path: '/manage-students' },
    { name: 'Issue & Return', path: '/manage-issues' },
    { name: 'Fine Management', path: '/manage-fines' }
  ]

  return (
    <nav className="common-librarian-navbar">

      <Link to="/" className="common-librarian-brand">
        Libra<span>Flows</span>
      </Link>

      <div className="common-librarian-links">
        {links.map(link => (
          <Link
            key={link.path}
            to={link.path}
            className={location.pathname === link.path ? 'active' : ''}
          >
            {link.name}
          </Link>
        ))}
      </div>

      <div className="common-librarian-account">
        <div className="common-librarian-avatar">L</div>
        <span>Librarian</span>
        <Link to="/login" className="common-librarian-logout">
          Logout
        </Link>
      </div>

    </nav>
  )
}

export default LibrarianNavbar
