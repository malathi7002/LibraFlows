
import { useState, useEffect } from 'react'
import LibrarianNavbar from '../components/LibrarianNavbar'
import './ManageReservations.css'
import { API_BASE } from '../config'

const API_URL = `${API_BASE}/manage-reservations`
const STATUS_API = `${API_BASE}/reservations`
const WAITLIST_API = `${API_BASE}/waitlist`

function ManageReservations() {
  const [reservations, setReservations] = useState([])
  const [waitlist, setWaitlist] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  const [waitlistLoading, setWaitlistLoading] = useState(true)
  const [waitlistError, setWaitlistError] = useState('')
  const [waitlistUpdatingId, setWaitlistUpdatingId] = useState(null)

  // Format database status for display
  function formatStatus(status) {
    const statuses = {
      PENDING: 'Pending',
      APPROVED: 'Confirmed',
      REJECTED: 'Rejected',
      CANCELLED: 'Cancelled'
    }

    return statuses[status?.toUpperCase()] || status || 'Pending'
  }

  // Format request date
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

  // Load reservations from MySQL
  async function loadReservations() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load reservation requests.')
      }

      const formattedData = data.map((item) => ({
        id: item.id || item.reservation_id,
        student: item.student || item.full_name || 'Unknown Student',
        registerNo: item.registerNo || item.register_number || 'Not available',
        book: item.book || item.title || 'Unknown Book',
        author: item.author || 'Unknown Author',
        requestDate: formatDate(
          item.requestDate || item.reservation_date || item.date
        ),
        status: formatStatus(item.status)
      }))

      setReservations(formattedData)

    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  // Load waitlist from MySQL
  async function loadWaitlist() {
    try {
      setWaitlistLoading(true)
      setWaitlistError('')

      const response = await fetch(WAITLIST_API)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load waitlist.')
      }

      const formattedData = data.map((item) => ({
        id: item.id || item.waitlist_id,
        student: item.student || 'Unknown Student',
        registerNo: item.registerNo || 'Not available',
        book: item.book || 'Unknown Book',
        position: item.position,
        joined: formatDate(item.joined),
        status: item.status || 'WAITING'
      }))

      setWaitlist(formattedData)

    } catch (error) {
      setWaitlistError(error.message)
    } finally {
      setWaitlistLoading(false)
    }
  }

  useEffect(() => {
    loadReservations()
    loadWaitlist()
  }, [])

  // Approve or reject a reservation in MySQL
  async function updateReservation(id, newStatus) {
    const action = newStatus === 'APPROVED' ? 'approve' : 'reject'

    const confirmAction = window.confirm(
      `Are you sure you want to ${action} this reservation?`
    )

    if (!confirmAction) return

    try {
      setUpdatingId(id)

      const response = await fetch(`${STATUS_API}/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: newStatus
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update reservation.')
      }

      alert(data.message || `Reservation ${action}d successfully.`)

      await loadReservations()

    } catch (error) {
      alert(error.message)
    } finally {
      setUpdatingId(null)
    }
  }

  // Notify student through the waitlist API
  async function notifyStudent(item) {
    if (item.status === 'NOTIFIED') {
      alert('This student has already been marked as notified.')
      return
    }

    const confirmNotify = window.confirm(
      `Mark ${item.student} as notified for "${item.book}"?`
    )

    if (!confirmNotify) return

    try {
      setWaitlistUpdatingId(item.id)

      const response = await fetch(
        `${WAITLIST_API}/${item.id}/notify`,
        {
          method: 'PUT'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update notification status.')
      }

      alert(data.message || 'Student marked as notified.')

      await loadWaitlist()

    } catch (error) {
      alert(error.message)
    } finally {
      setWaitlistUpdatingId(null)
    }
  }

  // Remove student from waitlist in MySQL
  async function removeFromWaitlist(id) {
    const confirmRemove = window.confirm(
      'Are you sure you want to remove this student from the waitlist?'
    )

    if (!confirmRemove) return

    try {
      setWaitlistUpdatingId(id)

      const response = await fetch(`${WAITLIST_API}/${id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to remove student.')
      }

      alert(data.message || 'Student removed from waitlist.')

      await loadWaitlist()

    } catch (error) {
      alert(error.message)
    } finally {
      setWaitlistUpdatingId(null)
    }
  }

  const pendingCount = reservations.filter(
    (item) => item.status === 'Pending'
  ).length

  const confirmedCount = reservations.filter(
    (item) => item.status === 'Confirmed'
  ).length

  const rejectedCount = reservations.filter(
    (item) => item.status === 'Rejected'
  ).length

  const filteredReservations = reservations.filter((item) => {
    const matchesSearch =
      item.student.toLowerCase().includes(search.toLowerCase()) ||
      item.registerNo.toLowerCase().includes(search.toLowerCase()) ||
      item.book.toLowerCase().includes(search.toLowerCase())

    const matchesFilter = filter === 'All' || item.status === filter

    return matchesSearch && matchesFilter
  })

  return (
    <div className="manage-reservations-page">

      <LibrarianNavbar />

      <main className="manage-reservations-content">

        <section className="manage-reservations-heading">
          <div>
            <p className="manage-reservations-eyebrow">
              LIBRARY ADMINISTRATION
            </p>
            <h1>Reservations & Waitlist</h1>
            <p>
              Review student requests, manage reservations and track book waitlists.
            </p>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="manage-reservations-stats">

          <div className="manage-reservation-stat">
            <span>Total Requests</span>
            <h2>{reservations.length}</h2>
            <p>All reservation requests</p>
          </div>

          <div className="manage-reservation-stat">
            <span>Pending Requests</span>
            <h2>{pendingCount}</h2>
            <p>Waiting for approval</p>
          </div>

          <div className="manage-reservation-stat">
            <span>Confirmed</span>
            <h2>{confirmedCount}</h2>
            <p>Approved reservations</p>
          </div>

          <div className="manage-reservation-stat">
            <span>Waitlist Students</span>
            <h2>{waitlist.length}</h2>
            <p>Waiting for book availability</p>
          </div>

        </section>

        {/* RESERVATION REQUESTS */}
        <section className="manage-reservation-section">

          <div className="manage-reservation-section-heading">
            <div>
              <p className="manage-reservations-eyebrow">
                REQUEST MANAGEMENT
              </p>
              <h2>Reservation Requests</h2>
            </div>

            <span>{filteredReservations.length} requests</span>
          </div>

          <div className="manage-reservation-filters">

            <div className="manage-reservation-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search student, register number or book..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="All">All Requests</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
            </select>

          </div>

          <div className="manage-reservation-table-wrapper">

            <table className="manage-reservation-table">

              <thead>
                <tr>
                  <th>Student Details</th>
                  <th>Requested Book</th>
                  <th>Request Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {loading ? (
                  <tr>
                    <td colSpan="5" className="manage-reservation-empty">
                      Loading reservation requests...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="5" className="manage-reservation-empty">
                      {error}
                      <br />
                      <button onClick={loadReservations}>
                        Try Again
                      </button>
                    </td>
                  </tr>
                ) : (
                  <>
                    {filteredReservations.map((item) => (

                      <tr key={item.id}>

                        <td>
                          <div className="reservation-student-details">
                            <div className="reservation-student-avatar">
                              {item.student.charAt(0)}
                            </div>

                            <div>
                              <strong>{item.student}</strong>
                              <span>{item.registerNo}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="reservation-book-details">
                            <strong>{item.book}</strong>
                            <span>{item.author}</span>
                          </div>
                        </td>

                        <td>{item.requestDate}</td>

                        <td>
                          <span className={`reservation-status ${item.status.toLowerCase()}`}>
                            {item.status}
                          </span>
                        </td>

                        <td>
                          <div className="reservation-action-buttons">

                            {item.status === 'Pending' && (
                              <>
                                <button
                                  className="approve-reservation-button"
                                  disabled={updatingId === item.id}
                                  onClick={() => updateReservation(item.id, 'APPROVED')}
                                >
                                  {updatingId === item.id ? 'Updating...' : 'Approve'}
                                </button>

                                <button
                                  className="reject-reservation-button"
                                  disabled={updatingId === item.id}
                                  onClick={() => updateReservation(item.id, 'REJECTED')}
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {item.status !== 'Pending' && (
                              <span>-</span>
                            )}

                          </div>
                        </td>

                      </tr>

                    ))}

                    {filteredReservations.length === 0 && (
                      <tr>
                        <td colSpan="5" className="manage-reservation-empty">
                          No reservation requests found.
                        </td>
                      </tr>
                    )}
                  </>
                )}

              </tbody>

            </table>

          </div>

          <p className="manage-reservation-rejected-note">
            Rejected requests: {rejectedCount}
          </p>

        </section>

        {/* WAITLIST */}
        <section className="manage-reservation-section waitlist-section">

          <div className="manage-reservation-section-heading">
            <div>
              <p className="manage-reservations-eyebrow">
                AVAILABILITY TRACKING
              </p>
              <h2>Student Waitlist</h2>
            </div>

            <span>{waitlist.length} students waiting</span>
          </div>

          <p className="waitlist-description">
            Students are placed in a queue when all copies of a book are borrowed.
          </p>

          <div className="manage-waitlist-table-wrapper">

            <table className="manage-waitlist-table">

              <thead>
                <tr>
                  <th>Queue</th>
                  <th>Student</th>
                  <th>Book</th>
                  <th>Date Joined</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {waitlistLoading ? (
                  <tr>
                    <td colSpan="6" className="manage-reservation-empty">
                      Loading waitlist...
                    </td>
                  </tr>
                ) : waitlistError ? (
                  <tr>
                    <td colSpan="6" className="manage-reservation-empty">
                      {waitlistError}
                      <br />
                      <button onClick={loadWaitlist}>
                        Try Again
                      </button>
                    </td>
                  </tr>
                ) : (
                  <>
                    {waitlist.map((item) => (

                      <tr key={item.id}>

                        <td>
                          <span className="waitlist-position">
                            #{item.position}
                          </span>
                        </td>

                        <td>
                          <div className="reservation-book-details">
                            <strong>{item.student}</strong>
                            <span>{item.registerNo}</span>
                          </div>
                        </td>

                        <td>{item.book}</td>

                        <td>{item.joined}</td>

                        <td>
                          <span className={`reservation-status ${item.status.toLowerCase()}`}>
                            {item.status === 'NOTIFIED' ? 'Notified' : 'Waiting'}
                          </span>
                        </td>

                        <td>
                          <div className="waitlist-actions">

                            <button
                              className="notify-waitlist-button"
                              onClick={() => notifyStudent(item)}
                              disabled={
                                waitlistUpdatingId === item.id ||
                                item.status === 'NOTIFIED'
                              }
                            >
                              {waitlistUpdatingId === item.id
                                ? 'Updating...'
                                : item.status === 'NOTIFIED'
                                  ? 'Notified'
                                  : 'Notify'}
                            </button>

                            <button
                              className="remove-waitlist-button"
                              onClick={() => removeFromWaitlist(item.id)}
                              disabled={waitlistUpdatingId === item.id}
                            >
                              Remove
                            </button>

                          </div>
                        </td>

                      </tr>

                    ))}

                    {waitlist.length === 0 && (
                      <tr>
                        <td colSpan="6" className="manage-reservation-empty">
                          No students are currently on the waitlist.
                        </td>
                      </tr>
                    )}
                  </>
                )}

              </tbody>

            </table>

          </div>

        </section>

        {/* INFORMATION */}
        <section className="reservation-information">
          <div className="reservation-information-icon">i</div>
          <div>
            <h3>Reservation Management</h3>
            <p>
              Approving or rejecting a request updates its status in the database.
              Actual borrowing is handled separately through Manage Issues.
              Waitlist notifications currently update the database status only;
              email notifications are not connected yet.
            </p>
          </div>
        </section>

      </main>

      <footer className="manage-reservations-footer">
        <p>© 2026 LibraFlows. Smart Library Management System.</p>
      </footer>

    </div>
  )
}

export default ManageReservations
