
import { useState, useEffect } from 'react'
import LibrarianNavbar from '../components/LibrarianNavbar'
import './ManageFines.css'
import { API_BASE } from '../config'

const API_URL = API_BASE

function ManageFines() {
  const [fines, setFines] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [loading, setLoading] = useState(true)

  const loadFines = async () => {
    try {
      const response = await fetch(`${API_URL}/fines`)

      if (!response.ok) {
        throw new Error('Unable to load fine records.')
      }

      const data = await response.json()
      setFines(data)
    } catch (error) {
      console.error('Fine loading error:', error)
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadFines()
  }, [])

  const handleMarkPaid = async (fine) => {
    const confirmed = window.confirm(
      `Confirm payment of ₹${fine.fine_amount} for ${fine.student_name}?`
    )

    if (!confirmed) return

    try {
      const response = await fetch(
        `${API_URL}/fines/${fine.fine_id}/pay`,
        { method: 'PUT' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to update payment.')
      }

      await loadFines()
      alert(data.message || 'Fine marked as paid!')
    } catch (error) {
      alert(error.message)
    }
  }

  const totalFines = fines.reduce(
    (total, fine) => total + Number(fine.fine_amount || 0), 0
  )

  const pendingFines = fines.filter(
    fine => fine.payment_status === 'PENDING'
  )

  const paidFines = fines.filter(
    fine => fine.payment_status === 'PAID'
  )

  const pendingAmount = pendingFines.reduce(
    (total, fine) => total + Number(fine.fine_amount || 0), 0
  )

  const displayedFines = fines.filter(fine => {
    const matchesSearch =
      `${fine.student_name} ${fine.register_no} ${fine.book_title}`
        .toLowerCase()
        .includes(search.toLowerCase())

    const matchesFilter =
      filter === 'All' || fine.payment_status === filter

    return matchesSearch && matchesFilter
  })

  const formattedToday = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })

  return (
    <div className="fines-page">

      <LibrarianNavbar />

      <main className="fines-container">

        <section className="fines-heading">
          <div>
            <p className="fines-eyebrow">LIBRARY FINANCIAL RECORDS</p>
            <h1>Fine Management</h1>
            <p>Track overdue fines and manage student payments.</p>
          </div>

          <div className="fines-date">
            <span>Today's Date</span>
            <strong>{formattedToday}</strong>
          </div>
        </section>

        <section className="fines-stats">

          <div className="fine-stat-card">
            <span>Total Fine Records</span>
            <h2>{fines.length}</h2>
            <p>All recorded fines</p>
          </div>

          <div className="fine-stat-card">
            <span>Total Fine Amount</span>
            <h2>₹{totalFines.toFixed(2)}</h2>
            <p>Total fines generated</p>
          </div>

          <div className="fine-stat-card">
            <span>Pending Payments</span>
            <h2 className="pending-number">{pendingFines.length}</h2>
            <p>Awaiting payment</p>
          </div>

          <div className="fine-stat-card">
            <span>Pending Amount</span>
            <h2 className="pending-number">₹{pendingAmount.toFixed(2)}</h2>
            <p>Amount yet to be collected</p>
          </div>

        </section>

        <section className="fines-list-section">

          <div className="fines-list-heading">
            <div>
              <p className="fines-eyebrow">PAYMENT OVERVIEW</p>
              <h2>Student Fine Records</h2>
              <p>View fine details and update payment status.</p>
            </div>
          </div>

          <div className="fines-toolbar">

            <input
              type="text"
              placeholder="Search student, register number or book..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Payments</option>
              <option value="PENDING">Pending</option>
              <option value="PAID">Paid</option>
            </select>

          </div>

          <div className="fines-table-wrapper">

            <table className="fines-table">

              <thead>
                <tr>
                  <th>Student</th>
                  <th>Book</th>
                  <th>Fine Amount</th>
                  <th>Created Date</th>
                  <th>Payment Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {loading ? (
                  <tr>
                    <td colSpan="6" className="empty-fines">
                      Loading fine records...
                    </td>
                  </tr>
                ) : displayedFines.length > 0 ? (
                  displayedFines.map(fine => (
                    <tr key={fine.fine_id}>

                      <td>
                        <strong>{fine.student_name}</strong>
                        <small>{fine.register_no}</small>
                      </td>

                      <td>{fine.book_title}</td>

                      <td>
                        <strong>₹{Number(fine.fine_amount).toFixed(2)}</strong>
                      </td>

                      <td>
                        {fine.created_at
                          ? new Date(fine.created_at).toLocaleDateString('en-IN')
                          : '-'}
                      </td>

                      <td>
                        <span className={
                          fine.payment_status === 'PAID'
                            ? 'fine-status paid'
                            : 'fine-status pending'
                        }>
                          {fine.payment_status}
                        </span>
                      </td>

                      <td>
                        {fine.payment_status === 'PENDING' ? (
                          <button
                            className="pay-fine-btn"
                            onClick={() => handleMarkPaid(fine)}
                          >
                            Mark as Paid
                          </button>
                        ) : (
                          <span className="paid-label">
                            Payment Completed
                          </span>
                        )}
                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-fines">
                      No fine records found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

      </main>

      <footer className="fines-footer">
        © 2026 LibraFlows. Smart Library Management System.
      </footer>

    </div>
  )
}

export default ManageFines
