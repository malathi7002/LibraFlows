
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './LibrarianDashboard.css'
import { API_BASE } from '../config'


function parseActivityDate(value) {
  if (!value) return 0

  const timestamp = new Date(value).getTime()

  return Number.isNaN(timestamp) ? 0 : timestamp
}

function isOverdue(dueDate) {
  if (!dueDate) return false

  const date = new Date(dueDate)

  if (Number.isNaN(date.getTime())) return false

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  date.setHours(0, 0, 0, 0)

  return date < today
}

function LibrarianDashboard() {
  const [dashboardData, setDashboardData] = useState({
    books: [],
    students: [],
    reservations: [],
    issues: []
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadDashboardData()
  }, [])

  async function loadDashboardData() {
    try {
      setLoading(true)
      setError('')

      const endpoints = [
        `${API_BASE}/books`,
        `${API_BASE}/students`,
        `${API_BASE}/manage-reservations`,
        `${API_BASE}/manage-issues`
      ]

      const responses = await Promise.all(
        endpoints.map((url) => fetch(url))
      )

      for (const response of responses) {
        if (!response.ok) {
          throw new Error('Unable to load dashboard information.')
        }
      }

      const [books, students, reservations, issues] =
        await Promise.all(
          responses.map((response) => response.json())
        )

      setDashboardData({
        books,
        students,
        reservations,
        issues
      })

    } catch (err) {
      setError(
        err.message || 'Something went wrong while loading dashboard.'
      )
    } finally {
      setLoading(false)
    }
  }

  // BOOK STATISTICS

  const totalBooks = dashboardData.books.reduce(
    (sum, book) => sum + Number(book.total_copies || 0),
    0
  )

  const availableBooks = dashboardData.books.reduce(
    (sum, book) => sum + Number(book.available_copies || 0),
    0
  )

  const borrowedBooks = Math.max(0, totalBooks - availableBooks)

  // STUDENT STATISTICS

  const registeredStudents = dashboardData.students.length

  const activeStudents = dashboardData.students.filter(
    (student) => student.status === 'ACTIVE'
  ).length

  // RESERVATION STATISTICS

  const pendingReservations = dashboardData.reservations.filter(
    (reservation) => reservation.status === 'PENDING'
  ).length

  const approvedReservations = dashboardData.reservations.filter(
    (reservation) => reservation.status === 'APPROVED'
  ).length

  // OVERDUE STATISTICS

  const overdueBooks = dashboardData.issues.filter(
    (issue) => isOverdue(issue.dueDate)
  ).length

  // RECENT ACTIVITY

  const recentActivities = [
    ...dashboardData.reservations.map((reservation) => ({
      id: `reservation-${reservation.id}`,
      title: 'Reservation request',
      description: `${reservation.student} requested ${reservation.book}. Status: ${reservation.status}.`,
      date: reservation.requestDate,
      timestamp: parseActivityDate(reservation.requestDate)
    })),

    ...dashboardData.issues.map((issue) => ({
      id: `issue-${issue.id}`,
      title: 'Book issued',
      description: `${issue.book} was issued to ${issue.student}.`,
      date: issue.issueDate,
      timestamp: parseActivityDate(issue.issueDate)
    }))
  ]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 3)

  return (
    <div className="librarian-page">

      {/* NAVBAR */}
      <nav className="librarian-navbar">
        <Link to="/" className="librarian-logo">
          LibraFlows<span>.</span>
        </Link>

        <div className="librarian-nav-links">
          <Link to="/librarian-dashboard" className="active">
            Dashboard
          </Link>

          <Link to="/manage-books">
            Manage Books
          </Link>

          <Link to="/manage-reservations">
            Reservations
          </Link>

          <Link to="/manage-students">
            Students
          </Link>

          <Link to="/manage-issues">
            Issue & Return
          </Link>

          <Link to="/manage-fines">
            Fine Management
          </Link>
        </div>

        <div className="librarian-account">
          <div className="librarian-avatar">L</div>
          <span>Librarian</span>
          <Link to="/login">Logout</Link>
        </div>
      </nav>

      <main className="librarian-main">

        {/* WELCOME SECTION */}
        <section className="librarian-welcome">
          <div>
            <p className="librarian-eyebrow">
              LIBRARY ADMINISTRATION
            </p>
            <h1>Welcome Back, Librarian!</h1>
            <p>
              Manage your library, monitor book availability and
              keep track of student activities.
            </p>
          </div>

          <div className="librarian-date">
            <span>LIBRARY OVERVIEW</span>
            <strong>Admin Dashboard</strong>
          </div>
        </section>

        {error && (
          <div role="alert">
            <p>{error}</p>
            <button onClick={loadDashboardData}>
              Try Again
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <section className="librarian-stats">

          <div className="librarian-stat-card">
            <div className="librarian-stat-top">
              <span>Total Books</span>
              <span className="librarian-stat-icon">▤</span>
            </div>
            <h2>{loading ? '...' : totalBooks}</h2>
            <p>Books in the catalogue</p>
          </div>

          <div className="librarian-stat-card">
            <div className="librarian-stat-top">
              <span>Available Books</span>
              <span className="librarian-stat-icon">✓</span>
            </div>
            <h2>{loading ? '...' : availableBooks}</h2>
            <p>Ready for borrowing</p>
          </div>

          <div className="librarian-stat-card">
            <div className="librarian-stat-top">
              <span>Borrowed Books</span>
              <span className="librarian-stat-icon">▣</span>
            </div>
            <h2>{loading ? '...' : borrowedBooks}</h2>
            <p>Currently with students</p>
          </div>

          <div className="librarian-stat-card">
            <div className="librarian-stat-top">
              <span>Registered Students</span>
              <span className="librarian-stat-icon">♙</span>
            </div>
            <h2>{loading ? '...' : registeredStudents}</h2>
            <p>{activeStudents} active student accounts</p>
          </div>

        </section>

        {/* SECONDARY OVERVIEW */}
        <section className="librarian-overview">

          <div className="librarian-overview-card">
            <div>
              <span className="overview-label">
                Pending Reservations
              </span>
              <h2>{loading ? '...' : pendingReservations}</h2>
              <p>Requests waiting for approval</p>
            </div>
            <span className="overview-icon">◷</span>
          </div>

          <div className="librarian-overview-card">
            <div>
              <span className="overview-label">
                Approved Reservations
              </span>
              <h2>{loading ? '...' : approvedReservations}</h2>
              <p>Reservations approved by librarian</p>
            </div>
            <span className="overview-icon">≋</span>
          </div>

          <div className="librarian-overview-card">
            <div>
              <span className="overview-label">
                Overdue Books
              </span>
              <h2>{loading ? '...' : overdueBooks}</h2>
              <p>Books past their return date</p>
            </div>
            <span className="overview-icon">!</span>
          </div>

        </section>

        {/* QUICK ACTIONS */}
        <section className="librarian-actions-section">
          <div className="librarian-section-heading">
            <div>
              <p className="librarian-eyebrow">
                MANAGEMENT TOOLS
              </p>
              <h2>Quick Actions</h2>
            </div>
            <p>Manage your library operations</p>
          </div>

          <div className="librarian-action-grid">

            <Link to="/manage-books" className="librarian-action-card">
              <span className="action-icon">▤</span>
              <h3>Manage Books</h3>
              <p>Add new books, edit book details and update availability.</p>
              <span className="action-link">Open Management →</span>
            </Link>

            <Link to="/manage-reservations" className="librarian-action-card">
              <span className="action-icon">◷</span>
              <h3>Reservations</h3>
              <p>Review student reservations and manage waitlists.</p>
              <span className="action-link">View Requests →</span>
            </Link>

            <Link to="/manage-students" className="librarian-action-card">
              <span className="action-icon">♙</span>
              <h3>Manage Students</h3>
              <p>View registered students and their library records.</p>
              <span className="action-link">View Students →</span>
            </Link>

            <Link to="/manage-issues" className="librarian-action-card">
              <span className="action-icon">↔</span>
              <h3>Issue & Return</h3>
              <p>Record book issues, returns and due dates.</p>
              <span className="action-link">Manage Transactions →</span>
            </Link>

            <Link to="/manage-fines" className="librarian-action-card">
              <span className="action-icon">₹</span>
              <h3>Fine Management</h3>
              <p>Track overdue fines and update student payment records.</p>
              <span className="action-link">Manage Payments →</span>
            </Link>

          </div>
        </section>

        {/* RECENT ACTIVITY */}
        <section className="librarian-activity-section">
          <div className="librarian-section-heading">
            <div>
              <p className="librarian-eyebrow">LIBRARY UPDATES</p>
              <h2>Recent Activity</h2>
            </div>
          </div>

          <div className="librarian-activity-list">

            {loading && (
              <p>Loading recent activities...</p>
            )}

            {!loading && !error && recentActivities.length === 0 && (
              <p>No recent library activities found.</p>
            )}

            {!loading && recentActivities.map((activity) => (

              <div className="librarian-activity-item" key={activity.id}>
                <span className="activity-dot"></span>

                <div>
                  <h4>{activity.title}</h4>
                  <p>{activity.description}</p>
                </div>

                <small>{activity.date || 'Date unavailable'}</small>
              </div>

            ))}

          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="librarian-footer">
        <h3>LibraFlows<span>.</span></h3>
        <p>Smart Library Management System</p>
        <small>© 2026 LibraFlows. All rights reserved.</small>
      </footer>

    </div>
  )
}

export default LibrarianDashboard
