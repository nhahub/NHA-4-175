import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getSessionDetail } from '../api/sessions'
import { Button, Spinner, Alert, Badge, ProgressBar } from '../components/UI'
import styles from './SessionDetail.module.css'

export default function SessionDetail() {
  const { id }   = useParams()
  const navigate = useNavigate()

  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')
  const [tab, setTab]         = useState('overview')

  useEffect(() => {
    getSessionDetail(id)
      .then(r => setSession(r.data))
      .catch(e => setError(e.response?.data?.detail || 'Session not found'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className={styles.center}><Spinner size={36} /></div>
  if (error)   return <div className={styles.center}><Alert type="error">{error}</Alert></div>

  const { extracted_info: ei, result } = session
  const skills = ei ? [
    ...(ei.skills || []),
    ...(ei.programming_languages || []),
    ...(ei.frameworks_and_tools || []),
  ] : []

  return (
    <div className={styles.page}>
      <button className={styles.back} onClick={() => navigate('/history')}>← Back to history</button>

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <span className={styles.docIcon}>{session.doc_type === 'cv' ? '📄' : '💼'}</span>
          <div>
            <h1 className={styles.title}>{session.chosen_title || 'Session Detail'}</h1>
            <p className={styles.meta}>
              {session.file_name} · {new Date(session.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
        </div>
        {result && (
          <div className={styles.scoreBox}>
            <span className={styles.scoreBig}>{result.total_score.toFixed(1)}</span>
            <span className={styles.scoreLabel}>/ 100</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {['overview', 'exam', 'recommendations'].map(t => (
          <button
            key={t} className={[styles.tab, tab === t ? styles.tabActive : ''].join(' ')}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === 'overview' && (
        <div className={styles.tabContent}>
          {result && (
            <div className={styles.scoreCards}>
              {[['Total', result.total_score], ['MCQ', result.mcq_score], ['Essay', result.essay_score]].map(([label, val]) => (
                <div key={label} className={styles.miniCard}>
                  <span className={styles.miniLabel}>{label}</span>
                  <span className={styles.miniScore}>{val.toFixed(1)}</span>
                  <ProgressBar value={val} color={val >= 70 ? 'success' : 'accent'} />
                </div>
              ))}
            </div>
          )}

          {skills.length > 0 && (
            <div className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Skills Detected</h3>
              <div className={styles.skillTags}>
                {skills.map(s => <span key={s} className={styles.skill}>{s}</span>)}
              </div>
            </div>
          )}

          {ei?.summary && (
            <div className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Profile Summary</h3>
              <p className={styles.summaryText}>{ei.summary}</p>
            </div>
          )}
        </div>
      )}

      {/* Exam tab */}
      {tab === 'exam' && (
        <div className={styles.tabContent}>
          {!result ? (
            <Alert type="info">This session doesn't have completed exam results yet.</Alert>
          ) : (
            <div className={styles.qList}>
              {(result.feedback?.per_question || []).map((q, i) => (
                <div key={q.question_id} className={styles.qRow}>
                  <div className={styles.qRowHead}>
                    <span className={styles.qNum}>Q{i + 1}</span>
                    <Badge color={q.type === 'mcq' ? 'accent' : 'default'}>{q.type.toUpperCase()}</Badge>
                    <span className={styles.qSkill}>{q.skill}</span>
                    <span className={[styles.qScore, q.score >= 7 ? styles.good : q.score >= 4 ? styles.mid : styles.bad].join(' ')}>
                      {q.score}/10
                    </span>
                  </div>
                  {q.type === 'mcq' ? (
                    <p className={styles.feedbackText}>{q.feedback}</p>
                  ) : (
                    <p className={styles.feedbackText}>{q.overall_feedback}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Recommendations tab */}
      {tab === 'recommendations' && (
        <div className={styles.tabContent}>
          {!result?.recommendations?.length ? (
            <Alert type="info">No recommendations saved for this session.</Alert>
          ) : (
            <div className={styles.recList}>
              {result.recommendations.map((r, i) => (
                <div key={i} className={styles.recCard}>
                  <div className={styles.recTop}>
                    <h3 className={styles.recTopic}>{r.topic}</h3>
                    <Badge color={r.priority}>{r.priority}</Badge>
                  </div>
                  <p className={styles.recReason}>{r.reason}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className={styles.actions}>
        <Button variant="secondary" onClick={() => navigate('/upload')}>New Session</Button>
      </div>
    </div>
  )
}