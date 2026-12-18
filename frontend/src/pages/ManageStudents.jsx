
import { useEffect, useState } from 'react'
import LibrarianNavbar from '../components/LibrarianNavbar'
import './ManageStudents.css'
import { API_BASE } from '../config'
const API_URL = `${API_BASE}/students`

function formatYear(year) {
  if (!year) return 'Not specified'

  const suffixes = ['th', 'st', 'nd', 'rd']
  const value = Number(year)
  const lastTwoDigits = value % 100

  const suffix =
    lastTwoDigits >= 11 && lastTwoDigits <= 13
      ? 'th'
      : suffixes[value % 10] || 'th'

  return `${value}${suffix} Year`
}

function formatStudent(student) {
  return {
    id: student.id,
    name: student.name || 'Unknown',
    registerNo: student.registerNo || 'Not provided',
    email: student.email || 'Not provided',
    department: student.department || 'Not specified',
    year: formatYear(student.yearOfStudy),
    borrowed: Number(student.borrowed) || 0,
    reservations: Number(student.reservations) || 0,
    status: student.status === 'ACTIVE' ? 'Active' : 'Inactive'
  }
}

function ManageStudents() {
  const [students, setStudents] = useState([])
  const [search, setSearch] = useState('')
  const [department, setDepartment] = useState('All Departments')
  const [year, setYear] = useState('All Years')
  const [selectedStudent, setSelectedStudent] = useState(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [updatingStudentId, setUpdatingStudentId] = useState(null)

  useEffect(() => {
    fetchStudents()
  }, [])

  async function fetchStudents() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error('Unable to load student records.')
      }

      const data = await response.json()

      setStudents(data.map(formatStudent))
    } catch (err) {
      setError(err.message || 'Something went wrong while loading students.')
    } finally {
      setLoading(false)
    }
  }

  const activeStudents = students.filter(
    (student) => student.status === 'Active'
  ).length

  const totalBorrowed = students.reduce(
    (sum, student) => sum + student.borrowed, 0
  )

  const totalReservations = students.reduce(
    (sum, student) => sum + student.reservations, 0
  )

  const departments = [
    'All Departments',
    ...new Set(students.map((student) => student.department))
  ]

  const years = [
    'All Years',
    ...new Set(students.map((student) => student.year))
  ]

  const filteredStudents = students.filter((student) => {
    const searchValue = search.toLowerCase()

    const matchesSearch =
      student.name.toLowerCase().includes(searchValue) ||
      student.registerNo.toLowerCase().includes(searchValue) ||
      student.email.toLowerCase().includes(searchValue)

    const matchesDepartment =
      department === 'All Departments' ||
      student.department === department

    const matchesYear =
      year === 'All Years' || student.year === year

    return matchesSearch && matchesDepartment && matchesYear
  })

  async function toggleStudentStatus(id) {
    const student = students.find((item) => item.id === id)

    if (!student) return

    const newStatus =
      student.status === 'Active' ? 'INACTIVE' : 'ACTIVE'

    try {
      setUpdatingStudentId(id)
      setActionError('')

      const response = await fetch(`${API_URL}/${id}/status`, {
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
        throw new Error(data.error || 'Unable to update student status.')
      }

      const updatedStatus = newStatus === 'ACTIVE' ? 'Active' : 'Inactive'

      setStudents((previousStudents) =>
        previousStudents.map((item) =>
          item.id === id
            ? { ...item, status: updatedStatus }
            : item
        )
      )

      setSelectedStudent((previousStudent) =>
        previousStudent && previousStudent.id === id
          ? { ...previousStudent, status: updatedStatus }
          : previousStudent
      )
    } catch (err) {
      setActionError(err.message || 'Unable to update student status.')
    } finally {
      setUpdatingStudentId(null)
    }
  }

  return (
    <div className="manage-students-page">

      <LibrarianNavbar />

      <main className="manage-students-content">

        <section className="manage-students-heading">
          <div>
            <p className="manage-students-eyebrow">
              LIBRARY ADMINISTRATION
            </p>
            <h1>Manage Students</h1>
            <p>
              View student records and monitor their library activities.
            </p>
          </div>
        </section>

        <section className="manage-students-stats">

          <div className="manage-student-stat">
            <span>Registered Students</span>
            <h2>{students.length}</h2>
            <p>Total student accounts</p>
          </div>

          <div className="manage-student-stat">
            <span>Active Students</span>
            <h2>{activeStudents}</h2>
            <p>Currently active accounts</p>
          </div>

          <div className="manage-student-stat">
            <span>Books Borrowed</span>
            <h2>{totalBorrowed}</h2>
            <p>Currently with students</p>
          </div>

          <div className="manage-student-stat">
            <span>Reservations</span>
            <h2>{totalReservations}</h2>
            <p>Student reservation requests</p>
          </div>

        </section>

        <section className="manage-student-directory">

          <div className="manage-student-directory-heading">
            <div>
              <p className="manage-students-eyebrow">
                STUDENT RECORDS
              </p>
              <h2>Student Directory</h2>
            </div>

            <span>{filteredStudents.length} students found</span>
          </div>

          <div className="manage-student-filters">

            <div className="manage-student-search">
              <span>⌕</span>
              <input
                type="text"
                placeholder="Search by name, register number or email..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
            >
              {departments.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <select
              value={year}
              onChange={(event) => setYear(event.target.value)}
            >
              {years.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

          </div>

          {actionError && (
            <p role="alert">{actionError}</p>
          )}

          <div className="manage-student-table-wrapper">

            <table className="manage-student-table">

              <thead>
                <tr>
                  <th>Student</th>
                  <th>Department</th>
                  <th>Year</th>
                  <th>Borrowed</th>
                  <th>Reservations</th>
                  <th>Account Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {loading && (
                  <tr>
                    <td colSpan="7" className="manage-student-empty">
                      Loading student records...
                    </td>
                  </tr>
                )}

                {!loading && error && (
                  <tr>
                    <td colSpan="7" className="manage-student-empty">
                      {error}
                    </td>
                  </tr>
                )}

                {!loading && !error && filteredStudents.map((student) => (

                  <tr key={student.id}>

                    <td>
                      <div className="manage-student-details">
                        <div className="manage-student-avatar">
                          {student.name.charAt(0)}
                        </div>

                        <div>
                          <strong>{student.name}</strong>
                          <span>{student.registerNo}</span>
                          <small>{student.email}</small>
                        </div>
                      </div>
                    </td>

                    <td>{student.department}</td>

                    <td>{student.year}</td>

                    <td>
                      <span className="student-count">
                        {student.borrowed}
                      </span>
                    </td>

                    <td>
                      <span className="student-count">
                        {student.reservations}
                      </span>
                    </td>

                    <td>
                      <span className={`student-account-status ${student.status.toLowerCase()}`}>
                        {student.status}
                      </span>
                    </td>

                    <td>
                      <div className="manage-student-actions">

                        <button
                          className="view-student-button"
                          onClick={() => setSelectedStudent(student)}
                        >
                          View
                        </button>

                        <button
                          className={
                            student.status === 'Active'
                              ? 'deactivate-student-button'
                              : 'activate-student-button'
                          }
                          onClick={() => toggleStudentStatus(student.id)}
                          disabled={updatingStudentId === student.id}
                        >
                          {updatingStudentId === student.id
                            ? 'Updating...'
                            : student.status === 'Active'
                              ? 'Deactivate'
                              : 'Activate'}
                        </button>

                      </div>
                    </td>

                  </tr>

                ))}

                {!loading && !error && filteredStudents.length === 0 && (
                  <tr>
                    <td colSpan="7" className="manage-student-empty">
                      No students found. Try changing your search or filters.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        {selectedStudent && (
          <div
            className="student-modal-overlay"
            onClick={() => setSelectedStudent(null)}
          >
            <div
              className="student-details-modal"
              onClick={(event) => event.stopPropagation()}
            >

              <div className="student-modal-heading">
                <div>
                  <p className="manage-students-eyebrow">
                    STUDENT PROFILE
                  </p>
                  <h2>Student Details</h2>
                </div>

                <button
                  className="student-modal-close"
                  onClick={() => setSelectedStudent(null)}
                >
                  ×
                </button>
              </div>

              <div className="student-modal-profile">
                <div className="student-modal-avatar">
                  {selectedStudent.name.charAt(0)}
                </div>

                <div>
                  <h3>{selectedStudent.name}</h3>
                  <p>{selectedStudent.registerNo}</p>
                </div>
              </div>

              <div className="student-modal-information">
                <div>
                  <span>Email Address</span>
                  <strong>{selectedStudent.email}</strong>
                </div>

                <div>
                  <span>Department</span>
                  <strong>{selectedStudent.department}</strong>
                </div>

                <div>
                  <span>Academic Year</span>
                  <strong>{selectedStudent.year}</strong>
                </div>

                <div>
                  <span>Account Status</span>
                  <strong>{selectedStudent.status}</strong>
                </div>

                <div>
                  <span>Books Borrowed</span>
                  <strong>{selectedStudent.borrowed}</strong>
                </div>

                <div>
                  <span>Reservations</span>
                  <strong>{selectedStudent.reservations}</strong>
                </div>
              </div>

              <button
                className="student-modal-done"
                onClick={() => setSelectedStudent(null)}
              >
                Close Details
              </button>

            </div>
          </div>
        )}

      </main>

      <footer className="manage-students-footer">
        <p>© 2026 LibraFlows. Smart Library Management System.</p>
      </footer>

    </div>
  )
}

export default ManageStudents
