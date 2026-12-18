
import { useState, useEffect } from 'react'
import LibrarianNavbar from '../components/LibrarianNavbar'
import './ManageBooks.css'
import { API_BASE } from '../config'

const API_URL = `${API_BASE}/books`

const emptyForm = {
  title: '',
  author: '',
  category: 'Programming',
  isbn: '',
  copies: 1,
  cover_image: ''
}

function ManageBooks() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Convert database book details into frontend format
  function formatBook(book) {
    return {
      id: book.book_id,
      title: book.title,
      author: book.author,
      category: book.category || 'Uncategorized',
      isbn: book.isbn || '',
      copies: book.total_copies,
      available: book.available_copies,
      image: book.cover_image || ''
    }
  }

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

      setBooks(data.map((book) => formatBook(book)))

    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBooks()
  }, [])

  // Search and category filtering
  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(search.toLowerCase()) ||
      book.author.toLowerCase().includes(search.toLowerCase()) ||
      book.isbn.toLowerCase().includes(search.toLowerCase())

    const matchesCategory =
      category === 'All Categories' ||
      book.category === category

    return matchesSearch && matchesCategory
  })

  // Statistics
  const totalCopies = books.reduce(
    (sum, book) => sum + book.copies, 0
  )

  const availableCopies = books.reduce(
    (sum, book) => sum + book.available, 0
  )

  const borrowedCopies = totalCopies - availableCopies

  // Open add form
  function openAddForm() {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
  }

  // Open edit form
  function openEditForm(book) {
    setEditingId(book.id)

    setForm({
      title: book.title,
      author: book.author,
      category: book.category,
      isbn: book.isbn,
      copies: book.copies,
      cover_image: book.image
    })

    setError('')
    setShowForm(true)
  }

  // Handle form input changes
  function handleFormChange(event) {
    const { name, value } = event.target

    setForm({
      ...form,
      [name]: value
    })
  }

  // Add or update book
  async function handleSubmit(event) {
    event.preventDefault()

    const copies = Number(form.copies)

    if (copies < 1 || !Number.isInteger(copies)) {
      alert('Please enter a valid number of copies.')
      return
    }

    const coverUrl = form.cover_image.trim()

    if (
      coverUrl &&
      !/^https?:\/\/.+/i.test(coverUrl)
    ) {
      alert('Please enter a valid image URL starting with http:// or https://')
      return
    }

    const bookData = {
      title: form.title.trim(),
      author: form.author.trim(),
      category: form.category,
      isbn: form.isbn.trim(),
      total_copies: copies,
      cover_image: coverUrl || null
    }

    try {
      setError('')

      const url = editingId !== null
        ? `${API_URL}/${editingId}`
        : API_URL

      const method = editingId !== null ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(bookData)
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.error || result.message || 'Book operation failed.'
        )
      }

      alert(result.message)

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)

      await loadBooks()

    } catch (error) {
      setError(error.message)
    }
  }

  // Delete book
  async function deleteBook(id) {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this book?'
    )

    if (!confirmDelete) return

    try {
      setError('')

      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result.message || result.error || 'Unable to delete book.'
        )
      }

      alert(result.message)

      await loadBooks()

    } catch (error) {
      setError(error.message)
    }
  }

  return (
    <div className="manage-books-page">

      <LibrarianNavbar />

      <main className="manage-books-content">

        <section className="manage-books-heading">
          <div>
            <p className="manage-books-eyebrow">
              LIBRARY ADMINISTRATION
            </p>

            <h1>Manage Books</h1>

            <p>
              Organise your library collection and keep book records up to date.
            </p>
          </div>

          <button
            className="add-book-button"
            onClick={openAddForm}
          >
            + Add New Book
          </button>
        </section>

        {error && (
          <p className="manage-books-empty">{error}</p>
        )}

        <section className="manage-books-stats">

          <div className="manage-book-stat">
            <span>Total Titles</span>
            <h2>{books.length}</h2>
            <p>Different books in catalogue</p>
          </div>

          <div className="manage-book-stat">
            <span>Total Copies</span>
            <h2>{totalCopies}</h2>
            <p>All copies in the library</p>
          </div>

          <div className="manage-book-stat">
            <span>Available Copies</span>
            <h2>{availableCopies}</h2>
            <p>Ready to be borrowed</p>
          </div>

          <div className="manage-book-stat">
            <span>Borrowed Copies</span>
            <h2>{borrowedCopies}</h2>
            <p>Currently with students</p>
          </div>

        </section>

        {showForm && (
          <section className="manage-book-form-section">

            <div className="manage-book-form-heading">
              <div>
                <p className="manage-books-eyebrow">
                  {editingId !== null
                    ? 'UPDATE CATALOGUE'
                    : 'NEW CATALOGUE ENTRY'}
                </p>

                <h2>
                  {editingId !== null
                    ? 'Edit Book Details'
                    : 'Add a New Book'}
                </h2>
              </div>

              <button
                className="close-book-form"
                onClick={() => setShowForm(false)}
                type="button"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="manage-book-form"
            >

              <div className="manage-book-form-grid">

                <label>
                  Book Title
                  <input
                    name="title"
                    value={form.title}
                    onChange={handleFormChange}
                    placeholder="Enter book title"
                    required
                  />
                </label>

                <label>
                  Author
                  <input
                    name="author"
                    value={form.author}
                    onChange={handleFormChange}
                    placeholder="Enter author name"
                    required
                  />
                </label>

                <label>
                  Category
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                  >
                    <option>Programming</option>
                    <option>Technology</option>
                    <option>Fiction</option>
                    <option>Science</option>
                    <option>Literature</option>
                    <option>Self Development</option>
                  </select>
                </label>

                <label>
                  ISBN
                  <input
                    name="isbn"
                    value={form.isbn}
                    onChange={handleFormChange}
                    placeholder="Enter ISBN"
                  />
                </label>

                <label>
                  Number of Copies
                  <input
                    type="number"
                    name="copies"
                    min="1"
                    value={form.copies}
                    onChange={handleFormChange}
                    required
                  />
                </label>

                <label>
                  Book Cover Image URL
                  <input
                    type="url"
                    name="cover_image"
                    value={form.cover_image}
                    onChange={handleFormChange}
                    placeholder="Paste book cover image URL"
                  />
                </label>

              </div>

              {form.cover_image && (
                <div style={{ marginTop: '15px' }}>
                  <p>Cover Preview</p>

                  <img
                    src={form.cover_image}
                    alt="Book cover preview"
                    style={{
                      width: '90px',
                      height: '120px',
                      objectFit: 'contain',
                      borderRadius: '5px'
                    }}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
                  />
                </div>
              )}

              <div className="manage-book-form-actions">

                <button
                  type="button"
                  className="cancel-book-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-book-button"
                >
                  {editingId !== null
                    ? 'Save Changes'
                    : 'Add Book'}
                </button>

              </div>

            </form>
          </section>
        )}

        <section className="manage-books-list-section">

          <div className="manage-books-list-heading">
            <div>
              <p className="manage-books-eyebrow">
                YOUR COLLECTION
              </p>

              <h2>Library Catalogue</h2>
            </div>

            <span>{filteredBooks.length} books found</span>
          </div>

          <div className="manage-books-filters">

            <div className="manage-books-search">
              <span>⌕</span>

              <input
                type="text"
                placeholder="Search by title, author or ISBN..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option>All Categories</option>
              <option>Programming</option>
              <option>Technology</option>
              <option>Fiction</option>
              <option>Science</option>
              <option>Literature</option>
              <option>Self Development</option>
            </select>

          </div>

          <div className="manage-books-table-wrapper">

            <table className="manage-books-table">

              <thead>
                <tr>
                  <th>Book Details</th>
                  <th>Category</th>
                  <th>Copies</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {loading ? (
                  <tr>
                    <td colSpan="5" className="manage-books-empty">
                      Loading books...
                    </td>
                  </tr>
                ) : filteredBooks.map((book) => (

                  <tr key={book.id}>

                    <td>
                      <div className="manage-book-details">

                        <div
                          style={{
                            width: '65px',
                            height: '90px',
                            flexShrink: 0,
                            position: 'relative'
                          }}
                        >

                          {book.image ? (
                            <img
                              src={book.image}
                              alt={`${book.title} cover`}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'contain',
                                borderRadius: '4px'
                              }}
                              onError={(event) => {
                                event.currentTarget.style.display = 'none'
                                event.currentTarget.nextElementSibling.style.display = 'flex'
                              }}
                            />
                          ) : null}

                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              boxSizing: 'border-box',
                              background: '#e9e2d4',
                              color: '#253943',
                              display: book.image ? 'none' : 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              textAlign: 'center',
                              padding: '5px',
                              fontSize: '10px',
                              fontWeight: 'bold',
                              borderRadius: '4px',
                              overflow: 'hidden',
                              overflowWrap: 'anywhere',
                              wordBreak: 'break-word'
                            }}
                          >
                            {book.title}
                          </div>

                        </div>

                        <div>
                          <strong>{book.title}</strong>
                          <span>{book.author}</span>
                          <small>
                            ISBN: {book.isbn || 'Not provided'}
                          </small>
                        </div>

                      </div>
                    </td>

                    <td>
                      <span className="manage-book-category">
                        {book.category}
                      </span>
                    </td>

                    <td>
                      <strong>{book.copies}</strong>
                    </td>

                    <td>
                      <span className={
                        book.available > 0
                          ? 'book-availability available'
                          : 'book-availability unavailable'
                      }>
                        {book.available > 0
                          ? `${book.available} Available`
                          : 'Out of Stock'}
                      </span>
                    </td>

                    <td>
                      <div className="manage-book-actions">

                        <button
  type="button"
  className="edit-book-action"
  onClick={() => {
    console.log('Edit clicked:', book)
    openEditForm(book)
  }}
>
  Edit
</button>

                        <button
                          className="delete-book-action"
                          onClick={() => deleteBook(book.id)}
                        >
                          Delete
                        </button>

                      </div>
                    </td>

                  </tr>

                ))}

                {!loading && filteredBooks.length === 0 && (
                  <tr>
                    <td colSpan="5" className="manage-books-empty">
                      No books found. Try another search or add a new book.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

      </main>

      <footer className="manage-books-footer">
        <p>© 2026 LibraFlows. Smart Library Management System.</p>
      </footer>

    </div>
  )
}

export default ManageBooks
