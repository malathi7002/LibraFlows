
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import StudentNavbar from '../components/StudentNavbar'
import './StudentDashboard.css'
import { API_BASE } from '../config'
const API_URL = `${API_BASE}/student-dashboard`

function StudentDashboard() {
  const [stats, setStats] = useState({
    borrowed_books: 0,
    reservations: 0,
    waiting_list: 0,
    unread_notifications: 0
  })

  const [activity, setActivity] = useState([])
  const [studentName, setStudentName] = useState('Student')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem('user'))

        if (!storedUser || !storedUser.user_id) {
          setError('Please log in to view your dashboard.')
          setLoading(false)
          return
        }

        setStudentName(
          storedUser.full_name || storedUser.name || 'Student'
        )

        const response = await fetch(
          `${API_URL}/${storedUser.user_id}`
        )

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Unable to load dashboard.')
        }

        setStats(data.stats)
        setActivity(data.activity || [])
      } catch (error) {
        setError(error.message)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  return (
    <div className="student-dashboard">

      <StudentNavbar />

      <main className="student-content">

        {/* Welcome Section */}
        <section className="student-welcome">

          <div className="welcome-text">
            <p className="student-eyebrow">STUDENT PORTAL</p>

            <h1>
              Welcome back, <span>{studentName}.</span>
            </h1>

            <p>
              Your next great read is waiting.
              Explore books, manage reservations and continue learning.
            </p>

            <Link to="/books" className="welcome-button">
              Explore Library
            </Link>
          </div>

          <div className="welcome-decoration">
            <div className="book-decoration">
              <div className="book book-one"></div>
              <div className="book book-two"></div>
              <div className="book book-three"></div>
            </div>
            <p>A world of knowledge awaits you.</p>
          </div>

        </section>

        {/* Dashboard Statistics */}
        <section className="student-statistics">

          <div className="student-stat-card">
            <p className="stat-heading">BORROWED BOOKS</p>
            <h2>{loading ? '...' : stats.borrowed_books}</h2>
            <span>Currently with you</span>
          </div>

          <div className="student-stat-card">
            <p className="stat-heading">RESERVATIONS</p>
            <h2>{loading ? '...' : stats.reservations}</h2>
            <span>Active reservations</span>
          </div>

          <div className="student-stat-card">
            <p className="stat-heading">WAITING LIST</p>
            <h2>{loading ? '...' : stats.waiting_list}</h2>
            <span>Books in queue</span>
          </div>

          <div className="student-stat-card">
            <p className="stat-heading">NOTIFICATIONS</p>
            <h2>{loading ? '...' : stats.unread_notifications}</h2>
            <span>Unread updates</span>
          </div>

        </section>

        {/* Main Dashboard Sections */}
        <div className="student-dashboard-grid">

          {/* Quick Access */}
          <section className="student-section quick-access">

            <div className="student-section-heading">
              <div>
                <p className="student-eyebrow">YOUR LIBRARY</p>
                <h2>Quick Access</h2>
              </div>
            </div>

            <div className="quick-access-grid">

              <Link to="/books" className="quick-access-card">
                <span className="quick-number">01</span>
                <h3>Browse Books</h3>
                <p>Discover books across different categories.</p>
                <span className="card-link">Explore Collection →</span>
              </Link>

              <Link to="/my-books" className="quick-access-card">
                <span className="quick-number">02</span>
                <h3>My Books</h3>
                <p>Keep track of your borrowed books and due dates.</p>
                <span className="card-link">View My Books →</span>
              </Link>

              <Link to="/reservations" className="quick-access-card">
                <span className="quick-number">03</span>
                <h3>Reservations</h3>
                <p>Check your reservations and waiting-list status.</p>
                <span className="card-link">Track Reservations →</span>
              </Link>

            </div>

          </section>

          {/* Recent Activity */}
          <section className="student-section activity-section">

            <div className="student-section-heading">
              <div>
                <p className="student-eyebrow">LATEST UPDATES</p>
                <h2>Recent Activity</h2>
              </div>
            </div>

            {loading ? (
              <p>Loading recent activity...</p>
            ) : activity.length > 0 ? (
              activity.map((item, index) => (
                <div className="student-activity" key={index}>
                  <div className="activity-indicator"></div>

                  <div className="activity-details">
                    <h4>{item.message}</h4>
                    <p>{item.detail}</p>
                    <span>{item.date}</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No recent activity yet.</p>
            )}

            <Link to="/notifications" className="activity-more">
              View all updates →
            </Link>

          </section>

        </div>

        {/* AI Assistant Section */}
        <section className="ai-assistant-banner">

          <div>
            <p className="student-eyebrow">LIBRAFLOWS AI</p>
            <h2>Need help finding a book?</h2>
            <p>
              Ask our AI Library Assistant about books, library services
              and reservations.
            </p>
          </div>

          <Link to="/assistant" className="ai-assistant-button">
            Ask Library Assistant →
          </Link>

        </section>

        {error && (
          <p style={{ color: 'red', marginTop: '15px' }}>
            {error}
          </p>
        )}

      </main>

      <footer className="student-footer">
        <p>© 2026 LibraFlows. Your gateway to knowledge.</p>
      </footer>

    </div>
  )
}

export default StudentDashboard
