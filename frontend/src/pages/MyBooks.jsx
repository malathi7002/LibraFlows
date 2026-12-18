
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import StudentNavbar from '../components/StudentNavbar'
import './MyBooks.css'
import { API_ROOT_URL } from '../config'

const API_URL = API_ROOT_URL

function MyBooks() {
  const user = JSON.parse(localStorage.getItem('user') || 'null')
  const studentId = user?.user_id

  const [books, setBooks] = useState([])
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadMyBooks() {
    if (!studentId) {
      setError('Please log in as a student to view your borrowed books.')
      setLoading(false)
      return
    }

    try {
      setError('')

      const response = await fetch(
        `${API_URL}/api/my-books/${studentId}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load your books.')
      }

      setBooks(data.books || [])
      setActivity(data.activity || [])

    } catch (error) {
      setError(error.message || 'Cannot connect to the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMyBooks()
  }, [studentId])

  async function renewBook(issueId) {
    const confirmed = window.confirm(
      'Do you want to renew this book for another 14 days?'
    )

    if (!confirmed) return

    try {
      setMessage('')
      setError('')

      const response = await fetch(
        `${API_URL}/api/issues/${issueId}/renew`,
        {
          method: 'POST'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Book renewal failed.')
      }

      setMessage(data.message)
      await loadMyBooks()

    } catch (error) {
      setError(error.message)
    }
  }

  async function returnBook(issueId, title) {
    const confirmed = window.confirm(
      `Are you sure you want to return "${title}"?`
    )

    if (!confirmed) return

    try {
      setMessage('')
      setError('')

      const response = await fetch(
        `${API_URL}/api/issues/${issueId}/return`,
        {
          method: 'POST'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Book return failed.')
      }

      setMessage(data.message)
      await loadMyBooks()

    } catch (error) {
      setError(error.message)
    }
  }

  const dueSoonCount = books.filter(
    book => book.status === 'Due Soon'
  ).length

  const overdueCount = books.filter(
    book => book.status === 'Overdue'
  ).length

  return (
    <div className="mybooks-page">

      <StudentNavbar />

      <main className="mybooks-content">

        {/* WELCOME BANNER */}
        <section className="mybooks-welcome">
          <div className="mybooks-welcome-text">
            <p className="mybooks-eyebrow">STUDENT LIBRARY PORTAL</p>
            <h1>Your Reading Space</h1>
            <p>
              Keep track of your borrowed books, manage return dates
              and continue exploring knowledge.
            </p>

            <Link to="/books" className="mybooks-browse-btn">
              Explore More Books
            </Link>
          </div>

          <div className="mybooks-welcome-icon">
            <span>▤</span>
            <p>READ. LEARN. GROW.</p>
          </div>
        </section>

        {/* SUMMARY CARDS */}
        <section className="mybooks-stats">

          <div className="mybooks-stat-card">
            <div className="mybooks-stat-top">
              <span className="mybooks-stat-icon">▤</span>
              <span className="mybooks-stat-label">TOTAL BOOKS</span>
            </div>
            <h2>{books.length.toString().padStart(2, '0')}</h2>
            <p>Currently in your account</p>
          </div>

          <div className="mybooks-stat-card">
            <div className="mybooks-stat-top">
              <span className="mybooks-stat-icon">◷</span>
              <span className="mybooks-stat-label">DUE SOON</span>
            </div>
            <h2>{dueSoonCount.toString().padStart(2, '0')}</h2>
            <p>Books approaching due date</p>
          </div>

          <div className="mybooks-stat-card">
            <div className="mybooks-stat-top">
              <span className="mybooks-stat-icon">✓</span>
              <span className="mybooks-stat-label">OVERDUE</span>
            </div>
            <h2>{overdueCount.toString().padStart(2, '0')}</h2>
            <p>Books past their due date</p>
          </div>

          <div className="mybooks-stat-card">
            <div className="mybooks-stat-top">
              <span className="mybooks-stat-icon">★</span>
              <span className="mybooks-stat-label">READING STATUS</span>
            </div>
            <h2>{books.length > 0 ? 'Active' : 'Clear'}</h2>
            <p>Your borrowing account</p>
          </div>

        </section>

        {/* BORROWED BOOKS */}
        <section className="mybooks-list-section">

          <div className="mybooks-section-heading">
            <div>
              <p className="mybooks-section-eyebrow">YOUR COLLECTION</p>
              <h2>Currently Borrowed</h2>
              <p>Manage your books and keep an eye on due dates.</p>
            </div>

            <Link to="/books" className="mybooks-view-all">
              Browse Books →
            </Link>
          </div>

          {message && <p>{message}</p>}
          {error && <p>{error}</p>}

          <div className="mybooks-list">

            {loading ? (
              <p>Loading your borrowed books...</p>
            ) : books.length > 0 ? (

              books.map(book => (
                <article className="mybooks-card" key={book.issue_id}>

                  <div className="mybooks-cover">
                    {book.cover_image ? (
                      <img
                        src={book.cover_image}
                        alt={book.title}
                      />
                    ) : (
                      <span>▤</span>
                    )}
                  </div>

                  <div className="mybooks-details">

                    <div className="mybooks-book-top">
                      <span className="mybooks-category">
                        {book.category}
                      </span>

                      <span className={`mybooks-status ${
                        book.status === 'Due Soon' ? 'due-soon' : ''
                      }`}>
                        {book.status}
                      </span>
                    </div>

                    <h3>{book.title}</h3>

                    <p className="mybooks-author">
                      By {book.author}
                    </p>

                    <div className="mybooks-dates">
                      <div>
                        <span>ISSUE DATE</span>
                        <strong>{book.issueDate}</strong>
                      </div>

                      <div>
                        <span>RETURN BY</span>
                        <strong>{book.dueDate}</strong>
                      </div>
                    </div>

                    <div className="mybooks-progress-area">
                      <div className="mybooks-progress-label">
                        <span>Borrowing period</span>
                        <span>{book.progress}%</span>
                      </div>

                      <div className="mybooks-progress-track">
                        <div
                          className={`mybooks-progress-fill ${
                            book.status === 'Due Soon' ? 'progress-warning' : ''
                          }`}
                          style={{ width: `${book.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="mybooks-actions">
                      <button
                        className="mybooks-renew-btn"
                        onClick={() => renewBook(book.issue_id)}
                      >
                        Renew Book
                      </button>

                      <button
                        className="mybooks-return-btn"
                        onClick={() => returnBook(
                          book.issue_id,
                          book.title
                        )}
                      >
                        Return Book
                      </button>
                    </div>

                  </div>

                </article>
              ))

            ) : (
              <div className="mybooks-empty">
                <span>▤</span>
                <h3>No borrowed books</h3>
                <p>
                  You have returned all your books.
                  Explore the catalogue to borrow more.
                </p>
                <Link to="/books">Browse Books</Link>
              </div>
            )}

          </div>
        </section>

        {/* RECENT ACTIVITY */}
        <section className="mybooks-activity-section">

          <div className="mybooks-section-heading">
            <div>
              <p className="mybooks-section-eyebrow">YOUR RECORD</p>
              <h2>Recent Activity</h2>
              <p>Updates about your library account.</p>
            </div>
          </div>

          <div className="mybooks-activity-list">

            {activity.length > 0 ? (
              activity.map(item => (
                <div className="mybooks-activity-item" key={item.id}>
                  <span className="mybooks-activity-icon">✓</span>

                  <div>
                    <p>{item.message}</p>
                    <span>{item.date}</span>
                  </div>
                </div>
              ))
            ) : (
              <p>No recent activity.</p>
            )}

          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="mybooks-footer">
        <div>
          <h3>Libra<span>Flows</span></h3>
          <p>Your smarter way to explore and manage library resources.</p>
        </div>

        <p>© 2026 LibraFlows. Smart Library Management System.</p>
      </footer>

    </div>
  )
}

export default MyBooks
