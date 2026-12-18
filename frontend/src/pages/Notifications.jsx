
import { useState, useEffect } from 'react'
import StudentNavbar from '../components/StudentNavbar'
import './Notifications.css'
import { API_BASE } from '../config'

const API_URL = `${API_BASE}/notifications`

function Notifications() {
  const [notifications, setNotifications] = useState([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const storedUser = localStorage.getItem('user')
  const user = storedUser ? JSON.parse(storedUser) : null
  const userId = user?.user_id

  // Identify notification category from its message
  function getNotificationType(message) {
    const text = message.toLowerCase()

    if (text.includes('reservation')) return 'Reservation'
    if (text.includes('due') || text.includes('return')) return 'Due Date'
    if (text.includes('available')) return 'Availability'
    if (text.includes('waitlist') || text.includes('wait list')) return 'Waitlist'

    return 'General'
  }

  // Choose an icon for each notification category
  function getNotificationIcon(type) {
    const icons = {
      Reservation: '✓',
      'Due Date': '◷',
      Availability: '▣',
      Waitlist: '↗',
      General: '✉'
    }

    return icons[type] || '✉'
  }

  // Format notification date
  function formatDate(date) {
    if (!date) return 'Date unavailable'

    const formattedDate = new Date(date.replace(' ', 'T'))

    if (isNaN(formattedDate.getTime())) return date

    return formattedDate.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Load notifications from MySQL
  async function loadNotifications() {
    try {
      setLoading(true)
      setError('')

      if (!userId) {
        throw new Error('Please log in again to view notifications.')
      }

      const response = await fetch(`${API_URL}/${userId}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to load notifications.')
      }

      if (!Array.isArray(data)) {
        throw new Error('Invalid notification data received.')
      }

      const formattedNotifications = data.map(item => {
        const type = getNotificationType(item.message || '')

        return {
          id: item.id,
          type,
          icon: getNotificationIcon(type),
          title: type === 'General'
            ? 'Library Update'
            : `${type} Update`,
          message: item.message,
          date: formatDate(item.created_at),
          unread: !item.is_read
        }
      })

      setNotifications(formattedNotifications)

    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const unreadCount = notifications.filter(item => item.unread).length

  const filteredNotifications = notifications.filter(item => {
    if (activeFilter === 'All') return true
    if (activeFilter === 'Unread') return item.unread
    return item.type === activeFilter
  })

  // Mark one notification as read
  async function markAsRead(id) {
    try {
      const response = await fetch(`${API_URL}/${id}/read`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to mark notification as read.')
      }

      setNotifications(previous =>
        previous.map(item =>
          item.id === id ? { ...item, unread: false } : item
        )
      )

    } catch (error) {
      alert(error.message)
    }
  }

  // Mark all notifications as read
  async function markAllAsRead() {
    try {
      const response = await fetch(`${API_URL}/${userId}/read-all`, {
        method: 'PUT'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to update notifications.')
      }

      setNotifications(previous =>
        previous.map(item => ({ ...item, unread: false }))
      )

    } catch (error) {
      alert(error.message)
    }
  }

  // Delete a notification
  async function deleteNotification(id) {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this notification?'
    )

    if (!confirmDelete) return

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          user_id: userId
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to delete notification.')
      }

      setNotifications(previous =>
        previous.filter(item => item.id !== id)
      )

    } catch (error) {
      alert(error.message)
    }
  }

  return (
    <div className="notifications-page">

      <StudentNavbar />

      <main className="notifications-main">

        {/* PAGE INTRO */}
        <section className="notifications-intro">
          <div>
            <p className="notifications-eyebrow">YOUR LIBRARY UPDATES</p>
            <h1>Notifications</h1>
            <p>
              Stay informed about your reservations, borrowed books
              and library activities.
            </p>
          </div>

          <div className="notification-count-box">
            <span>{unreadCount}</span>
            <p>Unread Notifications</p>
          </div>
        </section>

        {/* SUMMARY */}
        <section className="notification-summary">

          <div className="notification-summary-card">
            <span className="notification-summary-icon">✉</span>
            <div>
              <p>Total Notifications</p>
              <h2>{notifications.length}</h2>
            </div>
          </div>

          <div className="notification-summary-card">
            <span className="notification-summary-icon">●</span>
            <div>
              <p>Unread Messages</p>
              <h2>{unreadCount}</h2>
            </div>
          </div>

          <div className="notification-summary-card">
            <span className="notification-summary-icon">✓</span>
            <div>
              <p>Read Messages</p>
              <h2>{notifications.length - unreadCount}</h2>
            </div>
          </div>

        </section>

        {/* NOTIFICATION LIST */}
        <section className="notification-content">

          <div className="notification-heading">
            <div>
              <p className="notifications-eyebrow">RECENT ACTIVITY</p>
              <h2>Your Updates</h2>
            </div>

            <button
              className="mark-all-btn"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
            >
              Mark All as Read
            </button>
          </div>

          {/* FILTERS */}
          <div className="notification-filters">
            {[
              'All',
              'Unread',
              'Reservation',
              'Availability',
              'Due Date',
              'Waitlist'
            ].map(filter => (
              <button
                key={filter}
                className={activeFilter === filter ? 'filter-active' : ''}
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* NOTIFICATION CARDS */}
          <div className="notification-list">

            {loading ? (
              <div className="notification-empty">
                <h3>Loading notifications...</h3>
              </div>
            ) : error ? (
              <div className="notification-empty">
                <h3>Unable to load notifications</h3>
                <p>{error}</p>
                <button onClick={loadNotifications}>
                  Try Again
                </button>
              </div>
            ) : filteredNotifications.length > 0 ? (
              filteredNotifications.map(item => (
                <article
                  className={`notification-card ${item.unread ? 'notification-unread' : ''}`}
                  key={item.id}
                >
                  <div className="notification-icon">
                    {item.icon}
                  </div>

                  <div className="notification-details">
                    <div className="notification-title-row">
                      <h3>{item.title}</h3>

                      {item.unread && (
                        <span className="unread-label">NEW</span>
                      )}
                    </div>

                    <p>{item.message}</p>
                    <small>{item.date}</small>
                  </div>

                  <div className="notification-actions">

                    {item.unread && (
                      <button
                        className="read-btn"
                        onClick={() => markAsRead(item.id)}
                      >
                        Mark Read
                      </button>
                    )}

                    <button
                      className="delete-notification-btn"
                      onClick={() => deleteNotification(item.id)}
                      aria-label="Delete notification"
                      title="Delete notification"
                    >
                      ×
                    </button>

                  </div>
                </article>
              ))
            ) : (
              <div className="notification-empty">
                <div>✉</div>
                <h3>No notifications found</h3>
                <p>There are no notifications in this category.</p>
              </div>
            )}

          </div>
        </section>

        {/* INFORMATION BANNER */}
        <section className="notification-info-banner">
          <div className="notification-info-icon">i</div>
          <div>
            <h3>Never miss a library update</h3>
            <p>
              Check your notifications regularly to stay updated
              about book availability, reservations and return dates.
            </p>
          </div>
        </section>

      </main>

      {/* FOOTER */}
      <footer className="notifications-footer">
        <h3>LibraFlows<span>.</span></h3>
        <p>Making every book accessible to every reader.</p>
        <small>© 2026 LibraFlows. All rights reserved.</small>
      </footer>

    </div>
  )
}

export default Notifications
