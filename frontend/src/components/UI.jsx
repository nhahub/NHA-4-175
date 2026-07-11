import styles from './UI.module.css'

export function Button({ children, variant = 'primary', size = 'md', loading, disabled, fullWidth, ...props }) {
  return (
    <button
      className={[styles.btn, styles[variant], styles[size], fullWidth ? styles.full : ''].join(' ')}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <span className={styles.spinner} /> : children}
    </button>
  )
}

export function Input({ label, error, hint, ...props }) {
  return (
    <div className={styles.field}>
      {label && <label className={styles.label}>{label}</label>}
      <input className={[styles.input, error ? styles.inputError : ''].join(' ')} {...props} />
      {error && <span className={styles.errorMsg}>{error}</span>}
      {hint && !error && <span className={styles.hint}>{hint}</span>}
    </div>
  )
}

export function Textarea({ label, error, ...props }) {
  return (
    <div className={styles.field}>
      {label && <label className={styles.label}>{label}</label>}
      <textarea className={[styles.textarea, error ? styles.inputError : ''].join(' ')} {...props} />
      {error && <span className={styles.errorMsg}>{error}</span>}
    </div>
  )
}

export function Card({ children, className = '', ...props }) {
  return <div className={[styles.card, className].join(' ')} {...props}>{children}</div>
}

export function Spinner({ size = 24 }) {
  return <span className={styles.spinnerLg} style={{ width: size, height: size }} />
}

export function Badge({ children, color = 'default' }) {
  return <span className={[styles.badge, styles[`badge_${color}`]].join(' ')}>{children}</span>
}

export function ProgressBar({ value, max = 100, color = 'accent' }) {
  const pct = Math.round((value / max) * 100)
  return (
    <div className={styles.progressTrack}>
      <div
        className={[styles.progressBar, styles[`progress_${color}`]].join(' ')}
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function Alert({ children, type = 'info' }) {
  return <div className={[styles.alert, styles[`alert_${type}`]].join(' ')}>{children}</div>
}