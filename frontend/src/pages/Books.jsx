
import { useState, useEffect } from 'react'
import StudentNavbar from '../components/StudentNavbar'
import './Books.css'
import { API_BASE } from '../config'

const API_URL = `${API_BASE}/books`
const RESERVATION_API = `${API_BASE}/reservations`
const WAITLIST_API = `${API_BASE}/waitlist`
function Books() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [availability, setAvailability] = useState('All')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reservingBookId, setReservingBookId] = useState(null)
  const [joiningWaitlistBookId, setJoiningWaitlistBookId] = useState(null)

  // Load books from MySQL through Flask
  async function loadBooks() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(API_URL)

      if (!response.ok) {
        throw new Error('Unable to load books.')
      }

      const data = await response.json()

      const formattedBooks = data.map((book) => ({
        id: book.book_id,
        title: book.title,
        author: book.author,
        category: book.category || 'Uncategorized',
        description: book.description || 'Explore this book from our library collection.',
        image: book.cover_image || '',
        available: Number(book.available_copies) > 0
      }))

      setBooks(formattedBooks)

    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBooks()
  }, [])

  // Get logged-in student
  function getStudent() {
    const storedUser = localStorage.getItem('user')

    if (!storedUser) {
      alert('Please log in first.')
      return null
    }

    const user = JSON.parse(storedUser)

    if (!user.user_id) {
      alert('Student information not found. Please log in again.')
      return null
    }

    return user
  }

  // Reserve an available book
  async function reserveBook(book) {
    try {
      const user = getStudent()

      if (!user) return

      setReservingBookId(book.id)

      const response = await fetch(RESERVATION_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          student_id: user.user_id,
          book_id: book.id
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to reserve this book.')
      }

      alert(data.message || `Reservation request for "${book.title}" submitted successfully!`)

    } catch (error) {
      alert(error.message || 'Something went wrong. Please try again.')
    } finally {
      setReservingBookId(null)
    }
  }

  // Join the waitlist for an unavailable book
  async function joinWaitlist(book) {
    try {
      const user = getStudent()

      if (!user) return

      setJoiningWaitlistBookId(book.id)

      const response = await fetch(WAITLIST_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          student_id: user.user_id,
          book_id: book.id
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to join the waiting list.')
      }

      alert(data.message || `You have joined the waiting list for "${book.title}".`)

    } catch (error) {
      alert(error.message || 'Something went wrong. Please try again.')
    } finally {
      setJoiningWaitlistBookId(null)
    }
  }

  // Get categories from database
  const categories = [
    ...new Set(books.map((book) => book.category))
  ]

  // Search and filters
  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(search.toLowerCase()) ||
      book.author.toLowerCase().includes(search.toLowerCase())

    const matchesCategory =
      category === 'All Categories' || book.category === category

    const matchesAvailability =
      availability === 'All' ||
      (availability === 'Available' && book.available) ||
      (availability === 'Out of Stock' && !book.available)

    return matchesSearch && matchesCategory && matchesAvailability
  })

  return (
    <div className="books-page">

      <StudentNavbar />

      <main className="books-content">

        {/* Page Heading */}
        <section className="books-heading">
          <p className="books-eyebrow">EXPLORE OUR COLLECTION</p>

          <h1>
            Discover Your Next <span>Favourite Book.</span>
          </h1>

          <p>
            Explore our library collection and find books that inspire
            your learning journey.
          </p>
        </section>

        {/* Search and Filters */}
        <section className="books-filter-section">

          <div className="books-search">
            <span>⌕</span>

            <input
              type="text"
              placeholder="Search by book title or author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="All Categories">All Categories</option>

            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          >
            <option value="All">All Availability</option>
            <option value="Available">Available</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

        </section>

        {/* Results */}
        <section className="books-results">

          <div className="books-results-heading">
            <div>
              <h2>Library Collection</h2>
              <p>
                {loading ? 'Loading books...' : `${filteredBooks.length} books found`}
              </p>
            </div>
          </div>

          {error && (
            <div className="no-books">
              <h3>Unable to load books</h3>
              <p>{error}</p>
            </div>
          )}

          <div className="books-grid">

            {!loading && !error && filteredBooks.length > 0 && (
              filteredBooks.map((book) => (

                <article className="book-card" key={book.id}>

                  <div className="book-cover">

                    {book.image ? (
                      <img
                        src={book.image}
                        alt={book.title}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="book-image-placeholder">
                        {book.title}
                      </div>
                    )}

                    <span className={
                      book.available ? 'available' : 'unavailable'
                    }>
                      {book.available ? 'Available' : 'Out of Stock'}
                    </span>

                  </div>

                  <div className="book-info">

                    <p className="book-category">
                      {book.category}
                    </p>

                    <h3>{book.title}</h3>

                    <p className="book-author">
                      By {book.author}
                    </p>

                    <p className="book-description">
                      {book.description}
                    </p>

                    {book.available ? (
                      <button
                        className="book-action"
                        onClick={() => reserveBook(book)}
                        disabled={
                          reservingBookId === book.id ||
                          joiningWaitlistBookId === book.id
                        }
                      >
                        {reservingBookId === book.id
                          ? 'Submitting...'
                          : 'Reserve Book'}
                      </button>
                    ) : (
                      <button
                        className="waitlist-action"
                        onClick={() => joinWaitlist(book)}
                        disabled={
                          joiningWaitlistBookId === book.id ||
                          reservingBookId === book.id
                        }
                      >
                        {joiningWaitlistBookId === book.id
                          ? 'Joining...'
                          : 'Join Waiting List'}
                      </button>
                    )}

                  </div>

                </article>

              ))
            )}

            {!loading && !error && filteredBooks.length === 0 && (
              <div className="no-books">
                <h3>No books found</h3>
                <p>Try another title, author or category.</p>
              </div>
            )}

          </div>

        </section>

      </main>

      <footer className="books-footer">
        <p>© 2026 LibraFlows. Your gateway to knowledge.</p>
      </footer>

    </div>
  )
}

export default Books
