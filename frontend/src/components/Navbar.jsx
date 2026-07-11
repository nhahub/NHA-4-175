import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import styles from './Navbar.module.css'

export default function Navbar() {
  const { user, logout, theme, toggleTheme } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <nav className={styles.nav}>
      <Link to="/" className={styles.logo}>
        <span className={styles.logoMark}>⬡</span>
        <span className={styles.logoText}>CareerAI</span>
      </Link>

      <div className={styles.right}>
        <button className={styles.themeBtn} onClick={toggleTheme} title="Toggle theme">
          {theme === 'light' ? '◐' : '◑'}
        </button>

        {user ? (
          <>
            <Link to="/history" className={styles.navLink}>History</Link>
            <Link to="/upload" className={styles.navLink}>New Session</Link>
            <div className={styles.userChip}>
              <span className={styles.avatar}>{user.full_name[0].toUpperCase()}</span>
              <span className={styles.userName}>{user.full_name}</span>
            </div>
            <button className={styles.logoutBtn} onClick={handleLogout}>Sign out</button>
          </>
        ) : (
          <>
            <Link to="/login" className={styles.navLink}>Sign in</Link>
            <Link to="/register" className={styles.navLinkAccent}>Get started</Link>
          </>
        )}
      </div>
    </nav>
  )
}