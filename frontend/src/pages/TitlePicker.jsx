import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getPredictions, chooseTitle } from '../api/sessions'
import { Button, Spinner, Alert } from '../components/UI'
import styles from './TitlePicker.module.css'

export default function TitlePicker() {
  const { id }   = useParams()
  const navigate = useNavigate()

  const [titles, setTitles]     = useState([])
  const [chosen, setChosen]     = useState(null)
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')

  useEffect(() => {
    getPredictions(id)
      .then(r => setTitles(r.data.titles))
      .catch(e => setError(e.response?.data?.detail || 'Failed to load predictions'))
      .finally(() => setLoading(false))
  }, [id])

  const handleConfirm = async () => {
    if (!chosen) return
    setSaving(true)
    try {
      await chooseTitle(id, chosen)
      navigate(`/exam/${id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to save choice')
      setSaving(false)
    }
  }

  if (loading) return (
    <div className={styles.center}>
      <Spinner size={40} />
      <p className={styles.loadingText}>Predicting your best-fit job titles…</p>
    </div>
  )

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <p className={styles.stepBadge}>Step 2 of 5</p>
        <h1 className={styles.title}>Which role fits you best?</h1>
        <p className={styles.subtitle}>
          Our AI analysed your document and found these top matches. Pick the one you want to be assessed for.
        </p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className={styles.cards}>
        {titles.map((t, i) => (
          <button
            key={t.title}
            className={[styles.card, chosen === t.title ? styles.cardActive : ''].join(' ')}
            onClick={() => setChosen(t.title)}
          >
            <div className={styles.cardTop}>
              <span className={styles.rank}>#{i + 1}</span>
              <div className={styles.score}>
                <span className={styles.scoreNum}>{t.match_score}%</span>
                <span className={styles.scoreLabel}>match</span>
              </div>
            </div>
            <h2 className={styles.jobTitle}>{t.title}</h2>
            <p className={styles.reason}>{t.reason}</p>

            <div className={styles.meterTrack}>
              <div
                className={styles.meterBar}
                style={{ width: `${t.match_score}%` }}
              />
            </div>

            {chosen === t.title && <span className={styles.check}>✓ Selected</span>}
          </button>
        ))}
      </div>

      <div className={styles.actions}>
        <Button
          size="lg"
          disabled={!chosen}
          loading={saving}
          onClick={handleConfirm}
        >
          Generate my exam →
        </Button>
        <p className={styles.hint}>You'll get 2 MCQ + 2 essay questions per skill found in your document</p>
      </div>
    </div>
  )
}