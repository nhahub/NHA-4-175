import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getHistory } from '../api/sessions'
import { Button, Spinner, Alert, Badge } from '../components/UI'
import styles from './History.module.css'

function scoreColor(score) {
  if (score === null || score === undefined) return 'default'
  if (score >= 70) return 'success'
  if (score >= 45) return 'medium'
  return 'high'
}

export default function History() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')

  useEffect(() => {
    getHistory()
      .then(r => setSessions(r.data))
      .catch(e => setError(e.response?.data?.detail || 'Failed to load history'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className={styles.center}><Spinner size={36} /></div>
  )

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Session History</h1>
          <p className={styles.subtitle}>{sessions.length} past assessment{sessions.length !== 1 ? 's' : ''}</p>
        </div>
        <Button onClick={() => navigate('/upload')}>+ New Session</Button>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {sessions.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>📋</span>
          <p className={styles.emptyText}>No sessions yet</p>
          <p className={styles.emptyHint}>Upload your CV or a job description to get started</p>
          <Button onClick={() => navigate('/upload')}>Start your first assessment</Button>
        </div>
      ) : (
        <div className={styles.list}>
          {sessions.map(s => (
            <button
              key={s.session_id}
              className={styles.row}
              onClick={() => navigate(`/history/${s.session_id}`)}
            >
              <div className={styles.rowIcon}>
                {s.doc_type === 'cv' ? '📄' : '💼'}
              </div>
              <div className={styles.rowMain}>
                <p className={styles.rowTitle}>{s.chosen_title || 'Title not selected'}</p>
                <p className={styles.rowSub}>{s.file_name} · {new Date(s.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
              </div>
              <div className={styles.rowMeta}>
                <Badge color={s.doc_type === 'cv' ? 'accent' : 'default'}>
                  {s.doc_type === 'cv' ? 'CV' : 'JD'}
                </Badge>
                {s.total_score !== null ? (
                  <span className={[styles.scoreChip, styles[`score_${scoreColor(s.total_score)}`]].join(' ')}>
                    {s.total_score.toFixed(1)}%
                  </span>
                ) : (
                  <span className={styles.pending}>In progress</span>
                )}
                <span className={styles.arrow}>→</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}