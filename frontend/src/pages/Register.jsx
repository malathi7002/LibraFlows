
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Login.css'
import './Register.css'
import { API_BASE } from '../config'

function Register() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    full_name: '',
    register_number: '',
    email: '',
    department: '',
    year_of_study: '',
    password: ''
  })

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target

    setFormData({
      ...formData,
      [name]: value
    })
  }

  async function handleSubmit(event) {
    event.preventDefault()

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(`${API_BASE}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (response.ok) {
        setMessage('Account created successfully! Redirecting to login...')

        setTimeout(() => {
          navigate('/login')
        }, 1500)
      } else {
        setMessage(data.message || 'Registration failed. Please try again.')
      }
    } catch (error) {
      setMessage('Cannot connect to server. Please check the backend.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-decoration">
        <Link to="/" className="auth-logo">
          Libra<span>Flows</span>
        </Link>

        <div className="auth-message">
          <p className="auth-small-title">START YOUR READING JOURNEY</p>
          <h1>Make room for more stories.</h1>
          <p>
            Join LibraFlows to explore the library,
            reserve books and manage your reading journey.
          </p>
        </div>

        <p className="auth-footer">
          A smarter way to experience your library.
        </p>
      </div>

      <div className="auth-form-area">
        <Link to="/" className="back-home">← Back to Home</Link>

        <div className="auth-card register-card">
          <p className="auth-eyebrow">CREATE YOUR ACCOUNT</p>
          <h2>Join LibraFlows</h2>
          <p className="auth-subtitle">
            Register as a student to get started.
          </p>

          <form onSubmit={handleSubmit}>
            <label>Full name</label>
            <input
              type="text"
              name="full_name"
              placeholder="Enter your full name"
              value={formData.full_name}
              onChange={handleChange}
              required
            />

            <label>Register number</label>
            <input
              type="text"
              name="register_number"
              placeholder="Enter your register number"
              value={formData.register_number}
              onChange={handleChange}
              required
            />

            <label>Email address</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your college email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            <label>Department</label>
            <input
              type="text"
              name="department"
              placeholder="Enter your department"
              value={formData.department}
              onChange={handleChange}
              required
            />

            <label>Year of study</label>
            <select
              name="year_of_study"
              value={formData.year_of_study}
              onChange={handleChange}
              required
            >
              <option value="">Select your year</option>
              <option value="1">First Year</option>
              <option value="2">Second Year</option>
              <option value="3">Third Year</option>
              <option value="4">Fourth Year</option>
            </select>

            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="Create a password"
              value={formData.password}
              onChange={handleChange}
              minLength="6"
              required
            />

            {message && <p>{message}</p>}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">
            Already registered?
            <Link to="/login"> Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Register
