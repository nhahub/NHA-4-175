import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { register as registerApi } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { Input, Button, Alert } from '../components/UI'
import styles from './Auth.module.css'

export default function Register() {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [form, setForm]       = useState({ full_name: '', email: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    if (form.password.length < 4) { setError('Password must be at least 4 characters'); return }
    setLoading(true)
    try {
      const { data } = await registerApi(form)
      login(data.access_token, { email: form.email, full_name: form.full_name })
      navigate('/upload')
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.logoMark}>⬡</span>
          <h1 className={styles.title}>Create account</h1>
          <p className={styles.subtitle}>Start your AI career assessment</p>
        </div>

        {error && <Alert type="error">{error}</Alert>}

        <form className={styles.form} onSubmit={handleSubmit}>
          <Input
            label="Full name"
            type="text"
            placeholder="Ahmed Mohamed"
            value={form.full_name}
            onChange={set('full_name')}
            required
          />
          <Input
            label="Email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={set('email')}
            required
          />
          <Input
            label="Password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={set('password')}
            required
          />
          <Button type="submit" loading={loading} fullWidth size="lg">
            Create account
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" className={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  )
}
