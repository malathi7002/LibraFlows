
import { useState } from 'react'
import StudentNavbar from '../components/StudentNavbar'
import './Assistant.css'

// Format AI response text
function formatMessage(text) {
  const parts = String(text || '').split(/(\*\*.*?\*\*)/g)

  return parts.map((part, index) => {
    if (
      part.startsWith('**') &&
      part.endsWith('**') &&
      part.length > 4
    ) {
      return (
        <strong key={index}>
          {part.slice(2, -2)}
        </strong>
      )
    }

    // Remove unwanted single asterisk symbols
    return part.replace(/\*/g, '')
  })
}

import { API_BASE } from '../config'

const API_URL = `${API_BASE}/assistant/chat`
function Assistant() {
  const [messages, setMessages] = useState([
    {
      type: 'bot',
      text: "Hello! Welcome to LibraFlows AI Library Assistant. I'm here to help you with books, borrowing, reservations and library services. How can I help you today?"
    }
  ])

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const suggestions = [
    'How can I borrow a book?',
    'How do I reserve a book?',
    'What happens if I return a book late?',
    'How can I check available books?'
  ]

  const sendMessage = async (message) => {
    const userMessage = message.trim()

    if (!userMessage || loading) return

    setMessages(previous => [
      ...previous,
      { type: 'user', text: userMessage }
    ])

    setInput('')
    setLoading(true)

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Unable to get a response.')
      }

      setMessages(previous => [
        ...previous,
        {
          type: 'bot',
          text: data.reply
        }
      ])

    } catch (error) {
      setMessages(previous => [
        ...previous,
        {
          type: 'bot',
          text: 'Sorry, I could not connect to the AI assistant. Please try again.'
        }
      ])

      console.error('Assistant Error:', error)

    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="assistant-page">

      <StudentNavbar />

      <main className="assistant-container">

        <section className="assistant-heading">
          <p className="assistant-eyebrow">
            YOUR SMART LIBRARY COMPANION
          </p>

          <h1>AI Library Assistant</h1>

          <p>
            Ask questions and get help with your library experience.
          </p>
        </section>

        <section className="assistant-chat-card">

          <div className="assistant-chat-header">
            <div className="assistant-avatar">
              AI
            </div>

            <div className="assistant-bot-info">
              <h2>LibraFlows Assistant</h2>

              <span>
                <span className="assistant-online-dot"></span>
                {loading ? 'Thinking...' : 'Online · Ready to help'}
              </span>
            </div>

            <div className="assistant-header-tag">
              LIBRARY SUPPORT
            </div>
          </div>

          <div className="assistant-messages">

            <div className="assistant-date-label">
              TODAY
            </div>

            {messages.map((message, index) => (
              <div
                className={`assistant-message-row ${message.type}`}
                key={index}
              >
                {message.type === 'bot' && (
                  <div className="message-avatar">
                    AI
                  </div>
                )}

                <div className="assistant-message">
                  {message.type === 'bot'
                    ? formatMessage(message.text)
                    : message.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="assistant-message-row bot">
                <div className="message-avatar">
                  AI
                </div>

                <div className="assistant-message">
                  Thinking...
                </div>
              </div>
            )}

          </div>

          <div className="assistant-suggestions">
            <p>Suggested questions</p>

            <div className="suggestion-list">
              {suggestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => sendMessage(question)}
                  disabled={loading}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          <form
            className="assistant-input-area"
            onSubmit={(e) => {
              e.preventDefault()
              sendMessage(input)
            }}
          >
            <input
              type="text"
              placeholder="Ask me anything about your library..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
            >
              Send <span>➤</span>
            </button>
          </form>

          <p className="assistant-disclaimer">
            AI responses are informational. Contact your librarian for official library policies.
          </p>

        </section>

      </main>

      <footer className="assistant-footer">
        © 2026 LibraFlows. Smart Library Management System.
      </footer>

    </div>
  )
}

export default Assistant
