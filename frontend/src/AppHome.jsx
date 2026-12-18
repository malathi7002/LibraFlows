
import './App.css'

function AppHome() {
  return (
    <div className="website">

      <nav className="navbar">
        <div className="logo">Libra<span>Flows</span></div>

        <div className="nav-links">
          <a href="/">Home</a>
          <a href="#categories">Categories</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-buttons">
          <a href="/login">
            <button className="login-btn">Login</button>
          </a>
          <a href="/login">
            <button className="register-btn">Get Started</button>
          </a>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-content">
          <p className="tagline">YOUR DIGITAL LIBRARY EXPERIENCE</p>

          <h1>
            Discover Books.<br />
            <span>Explore Knowledge.</span>
          </h1>

          <p className="hero-description">
            Find your favourite books, reserve your next read
            and experience a smarter way to access your library.
          </p>

          <div className="search-box">
            <input type="text" placeholder="Search books, authors or categories..." />
            <button>Search</button>
          </div>

          <button className="explore-btn">Explore Books →</button>
        </div>

        <div className="hero-image">
          <img
            src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?w=900"
            alt="Library"
          />
        </div>
      </section>

      <section className="categories" id="categories">
        <p className="section-label">EXPLORE OUR COLLECTION</p>
        <h2>Discover Your Next Favourite Book</h2>

        <div className="category-container">
          <div className="category-card">📚 Fiction</div>
          <div className="category-card">💻 Technology</div>
          <div className="category-card">🔬 Science</div>
          <div className="category-card">📖 Literature</div>
        </div>
      </section>

      <section className="about" id="about">
        <h2>A Smarter Way to Use Your Library</h2>
        <p>
          Search for books, reserve available copies, join waiting
          lists and track your borrowed books in one place.
        </p>
      </section>

      <footer>
        <h3>LibraFlows</h3>
        <p>Making library experiences smarter and simpler.</p>
      </footer>

    </div>
  )
}

export default AppHome
