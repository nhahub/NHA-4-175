import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { evaluateSession } from '../api/sessions'
import { Button, Spinner, Alert, ProgressBar } from '../components/UI'
import styles from './Results.module.css'

function ScoreRing({ value }) {
  const r   = 54
  const circ = 2 * Math.PI * r
  const dash = circ * (1 - value / 100)
  const color = value >= 70 ? 'var(--success)' : value >= 45 ? 'var(--accent)' : 'var(--error)'
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--bg3)" strokeWidth="10" />
      <circle
        cx="70" cy="70" r={r} fill="none"
        stroke={color} strokeWidth="10"
        strokeDasharray={circ} strokeDashoffset={dash}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
        style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)' }}
      />
      <text x="70" y="67" textAnchor="middle" fontSize="26" fontWeight="700" fill={color}>{Math.round(value)}</text>
      <text x="70" y="86" textAnchor="middle" fontSize="11" fill="var(--text3)">out of 100</text>
    </svg>
  )
}

export default function Results() {
  const { id }   = useParams()
  const navigate = useNavigate()

  const [result, setResult]     = useState(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')
  const [expanded, setExpanded] = useState({})
  const calledRef = useRef(false)

  useEffect(() => {
    if (calledRef.current) return   // امنع الاستدعاء التاني (StrictMode)
    calledRef.current = true

    evaluateSession(id)
      .then(r => setResult(r.data))
      .catch(e => setError(e.response?.data?.detail || 'Evaluation failed'))
      .finally(() => setLoading(false))
  }, [id])

  const toggle = qid => setExpanded(e => ({ ...e, [qid]: !e[qid] }))

  if (loading) return (
    <div className={styles.center}>
      <Spinner size={40} />
      <p className={styles.loadingText}>Evaluating your answers…</p>
      <p className={styles.loadingHint}>Assessing correctness, depth & clarity — this takes 30–60 seconds</p>
    </div>
  )

  if (error) return <div className={styles.center}><Alert type="error">{error}</Alert></div>

  const { total_score, mcq_score, essay_score, feedback } = result
  const perQ = feedback?.per_question || []

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <p className={styles.stepBadge}>Step 4 of 5</p>
        <h1 className={styles.title}>Your Results</h1>
      </div>

      {/* Score summary */}
      <div className={styles.scoreCard}>
        <div className={styles.ringWrap}>
          <ScoreRing value={total_score} />
          <p className={styles.ringLabel}>Overall Score</p>
        </div>
        <div className={styles.subScores}>
          <div className={styles.subScore}>
            <span className={styles.subLabel}>Multiple Choice</span>
            <span className={styles.subNum}>{mcq_score.toFixed(1)}</span>
            <ProgressBar value={mcq_score} color={mcq_score >= 70 ? 'success' : 'accent'} />
          </div>
          <div className={styles.subScore}>
            <span className={styles.subLabel}>Essay Questions</span>
            <span className={styles.subNum}>{essay_score.toFixed(1)}</span>
            <ProgressBar value={essay_score} color={essay_score >= 70 ? 'success' : 'accent'} />
          </div>
        </div>
      </div>

      {/* Per-question breakdown */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Question Breakdown</h2>
        <div className={styles.qList}>
          {perQ.map((q, i) => (
            <div key={q.question_id} className={styles.qRow}>
              <button className={styles.qRowHeader} onClick={() => toggle(q.question_id)}>
                <div className={styles.qRowLeft}>
                  <span className={styles.qIdx}>Q{i + 1}</span>
                  <span className={[styles.qTypeBadge, q.type === 'mcq' ? styles.mcqBadge : styles.essayBadge].join(' ')}>
                    {q.type === 'mcq' ? 'MCQ' : 'Essay'}
                  </span>
                  <span className={styles.qSkill}>{q.skill}</span>
                </div>
                <div className={styles.qRowRight}>
                  <span className={[styles.qScore, q.score >= 7 ? styles.good : q.score >= 4 ? styles.mid : styles.bad].join(' ')}>
                    {q.score}/10
                  </span>
                  <span className={styles.chevron}>{expanded[q.question_id] ? '▲' : '▼'}</span>
                </div>
              </button>

              {expanded[q.question_id] && (
                <div className={styles.qDetail}>
                  {q.type === 'mcq' ? (
                    <div className={styles.feedback}>
                      <span className={q.is_correct ? styles.correct : styles.wrong}>
                        {q.is_correct ? '✓ Correct' : '✗ Incorrect'}
                      </span>
                      <p className={styles.feedbackText}>{q.feedback}</p>
                    </div>
                  ) : (
                    <div className={styles.essayFeedback}>
                      {[
                        { label: 'Correctness', score: q.correctness_score, text: q.correctness_feedback },
                        { label: 'Depth', score: q.depth_score, text: q.depth_feedback },
                        { label: 'Clarity', score: q.clarity_score, text: q.clarity_feedback },
                      ].map(d => (
                        <div key={d.label} className={styles.dimension}>
                          <div className={styles.dimHeader}>
                            <span className={styles.dimLabel}>{d.label}</span>
                            <span className={[styles.dimScore, d.score >= 7 ? styles.good : d.score >= 4 ? styles.mid : styles.bad].join(' ')}>
                              {d.score}/10
                            </span>
                          </div>
                          <p className={styles.feedbackText}>{d.text}</p>
                        </div>
                      ))}
                      {q.overall_feedback && (
                        <div className={styles.overallFeedback}>
                          <span className={styles.dimLabel}>Overall</span>
                          <p className={styles.feedbackText}>{q.overall_feedback}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className={styles.actions}>
        <Button size="lg" onClick={() => navigate(`/recommend/${id}`)}>
          View course recommendations →
        </Button>
        <Button variant="secondary" size="lg" onClick={() => navigate('/upload')}>
          Start new session
        </Button>
      </div>
    </div>
  )
}