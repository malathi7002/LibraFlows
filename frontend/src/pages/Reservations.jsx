
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import StudentNavbar from '../components/StudentNavbar'
import './Reservations.css'
import { API_BASE } from '../config'

const API_URL = `${API_BASE}/reservations`
const WAITLIST_API = `${API_BASE}/waitlist`
const BOOKS_API = `${API_BASE}/books`
function Reservations() {
  const [reservations, setReservations] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [waitlistError, setWaitlistError] = useState('')

  function formatDate(date) {
    if (!date) return 'Date unavailable'

    const formattedDate = new Date(date)

    if (isNaN(formattedDate.getTime())) {
      return date
    }

    return formattedDate.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  function formatStatus(status) {
    const statuses = {
      PENDING: 'Processing',
      APPROVED: 'Confirmed',
      REJECTED: 'Rejected',
      CANCELLED: 'Cancelled'
    }

    return statuses[status?.toUpperCase()] || status || 'Processing'
  }

  // Load reservations and waitlist from MySQL
  async function loadReservations() {
    try {
      setLoading(true)
      setError('')
      setWaitlistError('')

      const storedUser = localStorage.getItem('user')

      if (!storedUser) {
        throw new Error('Please log in to view your reservations.')
      }

      const user = JSON.parse(storedUser)

      if (!user.user_id) {
        throw new Error('Student information not found. Please log in again.')
      }

      const [reservationResponse, waitlistResponse, booksResponse] =
        await Promise.all([
          fetch(`${API_URL}/student/${user.user_id}`),
          fetch(WAITLIST_API),
          fetch(BOOKS_API)
        ])

      const [reservationData, waitlistData, booksData] =
        await Promise.all([
          reservationResponse.json(),
          waitlistResponse.json(),
          booksResponse.json()
        ])

      if (!reservationResponse.ok) {
        throw new Error(
          reservationData.error ||
          'Unable to load reservations.'
        )
      }

      if (!Array.isArray(reservationData)) {
        throw new Error('Invalid reservation data received.')
      }

      const formattedReservations = reservationData.map(item => ({
        id: item.id || item.reservation_id,
        title: item.title || item.book_title || 'Unknown Book',
        author: item.author || 'Unknown Author',
        category: item.category || 'Library Collection',
        date: formatDate(item.date || item.reservation_date),
        status: formatStatus(item.status),
        cover: item.cover || item.cover_image || ''
      }))

      setReservations(formattedReservations)

      // Load only the logged-in student's waitlist entries
      if (!waitlistResponse.ok || !booksResponse.ok) {
        throw new Error(
          waitlistData.error ||
          booksData.error ||
          'Unable to load waitlist.'
        )
      }

      if (!Array.isArray(waitlistData) || !Array.isArray(booksData)) {
        throw new Error('Invalid waitlist data received.')
      }

      const studentWaitlist = waitlistData.filter(
        item => Number(item.student_id) === Number(user.user_id)
      )

      const formattedWaitlist = studentWaitlist.map(item => {
        const bookDetails = booksData.find(
          book => Number(book.book_id) === Number(item.book_id)
        )

        return {
          id: item.id,
          title: item.book || bookDetails?.title || 'Unknown Book',
          author: bookDetails?.author || 'Unknown Author',
          category: bookDetails?.category || 'Library Collection',
          position: item.position,
          joined: formatDate(item.joined),
          status: item.status,
          cover: bookDetails?.cover_image || ''
        }
      })

      setWaitlist(formattedWaitlist)

    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadReservations()
  }, [])

  // Cancel a pending reservation
  async function cancelReservation(id) {
    const confirmCancel = window.confirm(
      'Are you sure you want to cancel this reservation?'
    )

    if (!confirmCancel) return

    try {
      const storedUser = localStorage.getItem('user')

      if (!storedUser) {
        alert('Please log in again.')
        return
      }

      const user = JSON.parse(storedUser)

      const response = await fetch(`${API_URL}/${id}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          student_id: user.user_id
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || data.message || 'Unable to cancel reservation.'
        )
      }

      alert(data.message || 'Reservation cancelled successfully.')

      await loadReservations()

    } catch (error) {
      alert(error.message)
    }
  }

  // Leave waitlist and update MySQL
  async function leaveWaitlist(id) {
    const confirmLeave = window.confirm(
      'Are you sure you want to leave this waitlist?'
    )

    if (!confirmLeave) return

    try {
      const response = await fetch(`${WAITLIST_API}/${id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.error || 'Unable to leave waitlist.'
        )
      }

      alert(data.message || 'You have left the waitlist successfully.')

      await loadReservations()

    } catch (error) {
      alert(error.message)
    }
  }

  const activeReservations = reservations.filter(
    item => item.status === 'Processing' || item.status === 'Confirmed'
  )

  return (
    <div className="reservations-page">

      <StudentNavbar />

      <main className="reservations-main">

        {/* PAGE INTRO */}
        <section className="reservations-intro">
          <div>
            <p className="reservations-eyebrow">YOUR LIBRARY ACTIVITY</p>
            <h1>Reservations & Waitlist</h1>
            <p>
              Keep track of the books you've reserved and the books
              you're waiting to borrow.
            </p>
          </div>

          <Link to="/books" className="explore-books-btn">
            Explore Books →
          </Link>
        </section>

        {/* SUMMARY */}
        <section className="reservation-stats">

          <div className="reservation-stat-card">
            <span className="stat-icon">▣</span>
            <div>
              <p>Active Reservations</p>
              <h2>{activeReservations.length}</h2>
            </div>
          </div>

          <div className="reservation-stat-card">
            <span className="stat-icon">◷</span>
            <div>
              <p>Books in Waitlist</p>
              <h2>{waitlist.length}</h2>
            </div>
          </div>

          <div className="reservation-stat-card">
            <span className="stat-icon">✓</span>
            <div>
              <p>Confirmed</p>
              <h2>
                {reservations.filter(
                  item => item.status === 'Confirmed'
                ).length}
              </h2>
            </div>
          </div>

        </section>

        {/* RESERVATIONS */}
        <section className="reservation-section">

          <div className="reservation-section-heading">
            <div>
              <p className="reservations-eyebrow">BOOKS YOU REQUESTED</p>
              <h2>My Reservations</h2>
            </div>
            <span>{reservations.length} Books</span>
          </div>

          {loading ? (
            <div className="reservation-empty">
              <h3>Loading reservations...</h3>
            </div>
          ) : error ? (
            <div className="reservation-empty">
              <h3>Unable to load reservations</h3>
              <p>{error}</p>
              <button onClick={loadReservations}>
                Try Again
              </button>
            </div>
          ) : reservations.length > 0 ? (
            <div className="reservation-list">

              {reservations.map(book => (
                <div className="reservation-book-card" key={book.id}>

                  {book.cover ? (
                    <img src={book.cover} alt={book.title} />
                  ) : (
                    <div className="book-image-placeholder">
                      {book.title}
                    </div>
                  )}

                  <div className="reservation-book-info">
                    <span className="book-category">{book.category}</span>
                    <h3>{book.title}</h3>
                    <p>By {book.author}</p>
                    <small>Requested on: {book.date}</small>
                  </div>

                  <div className="reservation-book-actions">
                    <span className={`reservation-status ${book.status.toLowerCase()}`}>
                      {book.status}
                    </span>

                    {book.status === 'Processing' && (
                      <button
                        className="cancel-reservation-btn"
                        onClick={() => cancelReservation(book.id)}
                      >
                        Cancel Reservation
                      </button>
                    )}
                  </div>

                </div>
              ))}

            </div>
          ) : (
            <div className="reservation-empty">
              <h3>No reservations yet</h3>
              <p>Books you reserve will appear here.</p>
              <Link to="/books">Browse Books</Link>
            </div>
          )}

        </section>

        {/* WAITLIST */}
        <section className="reservation-section waitlist-section">

          <div className="reservation-section-heading">
            <div>
              <p className="reservations-eyebrow">WAITING FOR AVAILABILITY</p>
              <h2>My Waitlist</h2>
            </div>
            <span>{waitlist.length} Books</span>
          </div>

          {loading ? (
            <div className="reservation-empty">
              <h3>Loading waitlist...</h3>
            </div>
          ) : waitlistError ? (
            <div className="reservation-empty">
              <h3>Unable to load waitlist</h3>
              <p>{waitlistError}</p>
              <button onClick={loadReservations}>
                Try Again
              </button>
            </div>
          ) : waitlist.length > 0 ? (
            <div className="reservation-list">

              {waitlist.map(book => (
                <div className="reservation-book-card" key={book.id}>

                  {book.cover ? (
                    <img src={book.cover} alt={book.title} />
                  ) : (
                    <div className="book-image-placeholder">
                      {book.title}
                    </div>
                  )}

                  <div className="reservation-book-info">
                    <span className="book-category">{book.category}</span>
                    <h3>{book.title}</h3>
                    <p>By {book.author}</p>
                    <small>
                      Joined on: {book.joined}
                    </small>
                  </div>

                  <div className="waitlist-book-actions">

                    <div className="waitlist-position">
                      <span>Queue Position</span>
                      <strong>#{book.position}</strong>
                    </div>

                    <button
                      className="cancel-reservation-btn"
                      onClick={() => leaveWaitlist(book.id)}
                    >
                      Leave Waitlist
                    </button>

                  </div>

                </div>
              ))}

            </div>
          ) : (
            <div className="reservation-empty">
              <h3>Your waitlist is empty</h3>
              <p>Join a waitlist when a book is unavailable.</p>
              <Link to="/books">Browse Books</Link>
            </div>
          )}

        </section>

        {/* INFORMATION BANNER */}
        <section className="reservation-info-banner">
          <div className="reservation-info-icon">i</div>
          <div>
            <h3>Stay updated on your books</h3>
            <p>
              When a waitlisted book becomes available, you'll receive
              a notification. Make sure to check your library updates.
            </p>
          </div>
        </section>

      </main>

      <footer className="reservations-footer">
        <h3>LibraFlows<span>.</span></h3>
        <p>Making every book accessible to every reader.</p>
        <small>© 2026 LibraFlows. All rights reserved.</small>
      </footer>

    </div>
  )
}

export default Reservations
