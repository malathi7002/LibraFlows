
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Login.css'
import { API_BASE } from '../config'

function Login() {
  const navigate = useNavigate()

  const [showPassword, setShowPassword] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('STUDENT')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email,
          password,
          role
        })
      })

      const data = await response.json()

      if (response.ok) {
        localStorage.setItem('user', JSON.stringify(data.user))

        if (data.user.role === 'STUDENT') {
          navigate('/student-dashboard')
        } else if (data.user.role === 'LIBRARIAN') {
          navigate('/librarian-dashboard')
        }
      } else {
        setMessage(data.message || 'Invalid login details.')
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
          <p className="auth-small-title">YOUR LIBRARY, REIMAGINED</p>
          <h1>Every book opens a new world.</h1>
          <p>
            Discover books, reserve your favourites and
            make every reading journey count.
          </p>
        </div>

        <p className="auth-footer">
          A smarter way to experience your library.
        </p>
      </div>

      <div className="auth-form-area">
        <Link to="/" className="back-home">← Back to Home</Link>

        <div className="auth-card">
          <p className="auth-eyebrow">WELCOME BACK</p>
          <h2>Sign in to your account</h2>
          <p className="auth-subtitle">
            Enter your details to continue to LibraFlows.
          </p>

          <form onSubmit={handleSubmit}>
            <label>Select your role</label>
            <select
              value={role}
              onChange={(event) => setRole(event.target.value)}
              required
            >
              <option value="STUDENT">Student</option>
              <option value="LIBRARIAN">Librarian</option>
            </select>

            <label>Email address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <label>Password</label>
            <div className="password-field">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? '🙈' : '👁'}
              </button>
            </div>

            {message && <p>{message}</p>}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?
            <Link to="/register"> Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
