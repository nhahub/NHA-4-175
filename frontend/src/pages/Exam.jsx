import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { generateExam, submitAnswers } from '../api/sessions'
import { Button, Spinner, Alert, Textarea } from '../components/UI'
import styles from './Exam.module.css'

export default function Exam() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const topRef   = useRef(null)
  const calledRef = useRef(false)
  const examStartRef = useRef(null)

  const [questions, setQuestions] = useState([])
  const [answers, setAnswers]     = useState({})
  const [loading, setLoading]     = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]         = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  useEffect(() => {
    if (calledRef.current) return   // امنع الاستدعاء التاني (StrictMode)
    calledRef.current = true

    generateExam(id)
      .then(r => {
        setQuestions(r.data.questions)
        examStartRef.current = Date.now()   // ابدأ عد وقت الحل
      })
      .catch(e => setError(e.response?.data?.detail || 'Failed to generate exam'))
      .finally(() => setLoading(false))
  }, [id])

  const setAnswer = (qid, val) => setAnswers(a => ({ ...a, [qid]: val }))

  const answered   = Object.keys(answers).filter(k => answers[k]?.trim()).length
  const totalQ     = questions.length
  const pct        = totalQ ? Math.round((answered / totalQ) * 100) : 0
  const unanswered = questions.filter(q => !answers[q.id]?.trim())

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const userSeconds = examStartRef.current
        ? Math.round((Date.now() - examStartRef.current) / 1000)
        : 0
      await submitAnswers(id, answers, userSeconds)
      navigate(`/results/${id}`)
    } catch (e) {
      setError(e.response?.data?.detail || 'Submission failed')
      setSubmitting(false)
    }
  }

  if (loading) return (
    <div className={styles.center}>
      <Spinner size={40} />
      <p className={styles.loadingText}>Building your personalised exam…</p>
      <p className={styles.loadingHint}>Generating questions for each skill — this takes 30–60 seconds</p>
    </div>
  )

  if (error) return (
    <div className={styles.center}>
      <Alert type="error">{error}</Alert>
    </div>
  )

  return (
    <div className={styles.page} ref={topRef}>
      {/* Sticky progress bar */}
      <div className={styles.progressBar}>
        <div className={styles.progressInner}>
          <span className={styles.progressText}>{answered} / {totalQ} answered</span>
          <div className={styles.track}>
            <div className={styles.fill} style={{ width: `${pct}%` }} />
          </div>
          <span className={styles.progressPct}>{pct}%</span>
        </div>
      </div>

      <div className={styles.header}>
        <p className={styles.stepBadge}>Step 3 of 5</p>
        <h1 className={styles.title}>Your Assessment</h1>
        <p className={styles.subtitle}>Answer all questions. Your answers will be evaluated for correctness, depth, and clarity.</p>
      </div>

      <div className={styles.questions}>
        {questions.map((q, i) => (
          <div key={q.id} className={styles.questionCard}>
            <div className={styles.qHeader}>
              <span className={styles.qNum}>Q{i + 1}</span>
              <span className={[styles.qType, q.type === 'mcq' ? styles.qTypeMcq : styles.qTypeEssay].join(' ')}>
                {q.type === 'mcq' ? 'Multiple Choice' : 'Essay'}
              </span>
              <span className={styles.qSkill}>{q.skill}</span>
            </div>

            <p className={styles.qText}>{q.question}</p>

            {q.type === 'mcq' ? (
              <div className={styles.options}>
                {Object.entries(q.options).map(([key, val]) => (
                  <button
                    key={key}
                    className={[styles.option, answers[q.id] === key ? styles.optionActive : ''].join(' ')}
                    onClick={() => setAnswer(q.id, key)}
                  >
                    <span className={styles.optKey}>{key}</span>
                    <span className={styles.optVal}>{val}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className={styles.essayWrap}>
                <Textarea
                  placeholder="Write your answer here…"
                  value={answers[q.id] || ''}
                  onChange={e => setAnswer(q.id, e.target.value)}
                />
                {q.evaluation_criteria && (
                  <div className={styles.criteria}>
                    <span className={styles.criteriaLabel}>Evaluated on:</span>
                    {q.evaluation_criteria.map(c => (
                      <span key={c} className={styles.criterionTag}>{c}</span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <div className={styles.submitArea}>
        {unanswered.length > 0 && (
          <p className={styles.unansweredNote}>
            {unanswered.length} question{unanswered.length > 1 ? 's' : ''} unanswered — you can still submit
          </p>
        )}
        <Button size="lg" loading={submitting} onClick={() => setConfirmOpen(true)}>
          Submit exam →
        </Button>
      </div>

      {/* Confirm modal */}
      {confirmOpen && (
        <div className={styles.overlay} onClick={() => setConfirmOpen(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Submit your exam?</h2>
            <p className={styles.modalText}>
              You've answered <strong>{answered}</strong> of <strong>{totalQ}</strong> questions.
              {unanswered.length > 0 && ` ${unanswered.length} will be marked as unanswered.`}
            </p>
            <div className={styles.modalActions}>
              <Button variant="secondary" onClick={() => setConfirmOpen(false)}>Go back</Button>
              <Button loading={submitting} onClick={handleSubmit}>Submit now</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}