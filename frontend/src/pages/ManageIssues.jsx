
import { useState, useEffect } from 'react'
import LibrarianNavbar from '../components/LibrarianNavbar'
import './ManageIssues.css'
import { API_BASE } from '../config'
const API_URL = API_BASE

function getLocalDate() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getDueDate() {
  const date = new Date()
  date.setDate(date.getDate() + 14)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function ManageIssues() {
  const today = getLocalDate()

  const [books, setBooks] = useState([])
  const [students, setStudents] = useState([])
  const [issuedBooks, setIssuedBooks] = useState([])

  const [studentSearch, setStudentSearch] = useState('')
  const [selectedStudent, setSelectedStudent] = useState('')
  const [selectedBook, setSelectedBook] = useState('')
  const [issueDate, setIssueDate] = useState(getLocalDate())
  const [dueDate, setDueDate] = useState(getDueDate())

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')

  // Fetch all data from Flask and MySQL
  const loadData = async () => {
    try {
      const [booksResponse, studentsResponse, issuesResponse] =
        await Promise.all([
          fetch(`${API_URL}/books`),
          fetch(`${API_URL}/students`),
          fetch(`${API_URL}/manage-issues`)
        ])

      if (!booksResponse.ok || !studentsResponse.ok || !issuesResponse.ok) {
        throw new Error('Unable to fetch library data.')
      }

      const booksData = await booksResponse.json()
      const studentsData = await studentsResponse.json()
      const issuesData = await issuesResponse.json()

      setBooks(booksData.map(book => ({
        id: book.book_id ?? book.id,
        title: book.title,
        author: book.author,
        available: Number(book.available_copies ?? book.available ?? 0)
      })))

      // Support both API naming formats
      setStudents(studentsData.map(student => ({
        id: student.id ?? student.user_id,
        name: student.name ?? student.full_name,
        register: student.registerNo ?? student.register_number ?? ''
      })))

      setIssuedBooks(issuesData)
    } catch (error) {
      console.error('Error loading issue data:', error)
      alert('Unable to load data. Please check your backend server.')
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredStudents = students.filter(student =>
    `${student.name} ${student.register}`
      .toLowerCase()
      .includes(studentSearch.toLowerCase())
  )

  const overdueCount = issuedBooks.filter(
    book => book.dueDate < today
  ).length

  // Issue a book
  const handleIssue = async (e) => {
    e.preventDefault()

    if (!selectedStudent || !selectedBook || !issueDate || !dueDate) {
      alert('Please complete all the fields.')
      return
    }

    if (dueDate <= issueDate) {
      alert('Due date must be after the issue date.')
      return
    }

    const book = books.find(
      item => item.id === Number(selectedBook)
    )

    if (!book || book.available <= 0) {
      alert('This book is currently unavailable.')
      return
    }

    try {
      const response = await fetch(`${API_URL}/issues`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          student_id: Number(selectedStudent),
          book_id: Number(selectedBook),
          issue_date: issueDate,
          due_date: dueDate
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to issue book.')
      }

      await loadData()

      setSelectedStudent('')
      setSelectedBook('')
      setStudentSearch('')
      setIssueDate(getLocalDate())
      setDueDate(getDueDate())

      alert(data.message || 'Book issued successfully!')
    } catch (error) {
      console.error('Issue error:', error)
      alert(error.message)
    }
  }

  // Return a book
  const handleReturn = async (issue) => {
    const confirmReturn = window.confirm(
      `Confirm return of "${issue.book}" from ${issue.student}?`
    )

    if (!confirmReturn) return

    try {
      const response = await fetch(
        `${API_URL}/issues/${issue.id}/return`,
        {
          method: 'POST'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Unable to return book.')
      }

      await loadData()

      alert(data.message || 'Book returned successfully!')
    } catch (error) {
      console.error('Return error:', error)
      alert(error.message)
    }
  }

  const displayedIssues = issuedBooks.filter(issue => {
    const matchesSearch =
      `${issue.student} ${issue.register} ${issue.book}`
        .toLowerCase()
        .includes(search.toLowerCase())

    const status = issue.dueDate < today ? 'Overdue' : 'Issued'
    const matchesFilter = filter === 'All' || status === filter

    return matchesSearch && matchesFilter
  })

  const formattedToday = new Date(
    `${today}T00:00:00`
  ).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  })

  return (
    <div className="issues-page">

      <LibrarianNavbar />

      <main className="issues-container">

        <section className="issues-heading">
          <div>
            <p className="issues-eyebrow">LIBRARY OPERATIONS</p>
            <h1>Issue & Return Books</h1>
            <p>Manage book lending, returns and overdue records.</p>
          </div>

          <div className="issues-date">
            <span>Today's Date</span>
            <strong>{formattedToday}</strong>
          </div>
        </section>

        <section className="issues-stats">

          <div className="issue-stat-card">
            <span>Currently Issued</span>
            <h2>{issuedBooks.length}</h2>
            <p>Active lending records</p>
          </div>

          <div className="issue-stat-card">
            <span>Overdue Books</span>
            <h2 className="overdue-number">{overdueCount}</h2>
            <p>Past their due date</p>
          </div>

          <div className="issue-stat-card">
            <span>Available Titles</span>
            <h2>{books.filter(book => book.available > 0).length}</h2>
            <p>Titles ready for issue</p>
          </div>

          <div className="issue-stat-card">
            <span>Total Available Copies</span>
            <h2>{books.reduce((total, book) => total + book.available, 0)}</h2>
            <p>Copies in the library</p>
          </div>

        </section>

        <section className="issue-form-section">

          <div className="issue-section-heading">
            <div>
              <p className="issues-eyebrow">NEW TRANSACTION</p>
              <h2>Issue a Book</h2>
              <p>Enter student and book details to create an issue record.</p>
            </div>
          </div>

          <form className="issue-form" onSubmit={handleIssue}>

            <div className="issue-field">
              <label>Search Student</label>

              <input
                type="text"
                placeholder="Enter student name or register number"
                value={studentSearch}
                onChange={(e) => {
                  setStudentSearch(e.target.value)
                  setSelectedStudent('')
                }}
              />

              {studentSearch && (
                <div className="student-suggestions">
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map(student => (
                      <button
                        type="button"
                        key={student.id}
                        onClick={() => {
                          setSelectedStudent(student.id)
                          setStudentSearch(
                            `${student.name} (${student.register})`
                          )
                        }}
                      >
                        <strong>{student.name}</strong>
                        <span>{student.register}</span>
                      </button>
                    ))
                  ) : (
                    <p>No matching students found.</p>
                  )}
                </div>
              )}

              {selectedStudent && (
                <small className="field-success">
                  Student selected successfully
                </small>
              )}
            </div>

            <div className="issue-field">
              <label>Select Book</label>

              <select
                value={selectedBook}
                onChange={(e) => setSelectedBook(e.target.value)}
                required
              >
                <option value="">Choose a book</option>

                {books.map(book => (
                  <option
                    key={book.id}
                    value={book.id}
                    disabled={book.available === 0}
                  >
                    {book.title} — {book.available} available
                  </option>
                ))}
              </select>
            </div>

            <div className="issue-field">
              <label>Issue Date</label>

              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                required
              />
            </div>

            <div className="issue-field">
              <label>Due Date</label>

              <input
                type="date"
                value={dueDate}
                min={issueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>

            <div className="issue-form-bottom">
              <p>
                Make sure the student and book details are correct before issuing.
              </p>

              <button type="submit" className="issue-submit-btn">
                + Issue Book
              </button>
            </div>

          </form>

        </section>

        <section className="issued-list-section">

          <div className="issued-list-heading">
            <div>
              <p className="issues-eyebrow">LENDING RECORDS</p>
              <h2>Currently Issued Books</h2>
              <p>View active lending records and process returns.</p>
            </div>
          </div>

          <div className="issued-toolbar">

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
              <option value="All">All Records</option>
              <option value="Issued">Issued</option>
              <option value="Overdue">Overdue</option>
            </select>

          </div>

          <div className="issued-table-wrapper">

            <table className="issued-table">

              <thead>
                <tr>
                  <th>Student</th>
                  <th>Book</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>

                {displayedIssues.length > 0 ? (
                  displayedIssues.map(issue => {
                    const isOverdue = issue.dueDate < today

                    return (
                      <tr key={issue.id}>

                        <td>
                          <strong>{issue.student}</strong>
                          <small>{issue.register}</small>
                        </td>

                        <td>{issue.book}</td>
                        <td>{issue.issueDate}</td>
                        <td>{issue.dueDate}</td>

                        <td>
                          <span className={
                            isOverdue
                              ? 'issue-status overdue'
                              : 'issue-status active'
                          }>
                            {isOverdue ? 'Overdue' : 'Issued'}
                          </span>
                        </td>

                        <td>
                          <button
                            className="return-book-btn"
                            onClick={() => handleReturn(issue)}
                          >
                            Return Book
                          </button>
                        </td>

                      </tr>
                    )
                  })
                ) : (
                  <tr>
                    <td colSpan="6" className="empty-issues">
                      No issue records found.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        <section className="available-copies-section">

          <div>
            <p className="issues-eyebrow">INVENTORY OVERVIEW</p>
            <h2>Book Availability</h2>
            <p>Check the number of copies currently available for lending.</p>
          </div>

          <div className="available-books-grid">

            {books.map(book => (
              <div className="available-book-card" key={book.id}>

                <div>
                  <h3>{book.title}</h3>
                  <p>{book.author}</p>
                </div>

                <strong className={book.available === 0 ? 'no-copies' : ''}>
                  {book.available} copies
                </strong>

              </div>
            ))}

          </div>

        </section>

      </main>

      <footer className="issues-footer">
        © 2026 LibraFlows. Smart Library Management System.
      </footer>

    </div>
  )
}

export default ManageIssues