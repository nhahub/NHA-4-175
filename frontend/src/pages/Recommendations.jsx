import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getRecommend } from '../api/sessions'
import { Button, Spinner, Alert, Badge } from '../components/UI'
import styles from './Recommendations.module.css'

const PLATFORMS = [
  { name: 'YouTube',  icon: '▶',  base: 'https://www.youtube.com/results?search_query=' },
  { name: 'Coursera', icon: '🎓', base: 'https://www.coursera.org/search?query=' },
  { name: 'Udemy',    icon: '📘', base: 'https://www.udemy.com/courses/search/?q=' },
  { name: 'Google',   icon: '🔍', base: 'https://www.google.com/search?q=' },
]

function buildUrl(platform, topic) {
  return platform.base + encodeURIComponent(topic)
}

export default function Recommendations() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [recs, setRecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const calledRef = useRef(false)

  useEffect(() => {
    if (calledRef.current) return
    calledRef.current = true

    getRecommend(id)
      .then(r => setRecs(r.data.recommendations))
      .catch(e => setError(e.response?.data?.detail || 'Failed to load recommendations'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) {
    return (
      <div className={styles.center}>
        <Spinner size={40} />
        <p className={styles.loadingText}>Building your learning roadmap…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.center}>
        <Alert type="error">{error}</Alert>
      </div>
    )
  }

  const high = recs.filter(r => r.priority === 'high')
  const medium = recs.filter(r => r.priority === 'medium')
  const low = recs.filter(r => r.priority === 'low')

  const groups = [
    { label: 'High Priority', items: high, prio: 'high' },
    { label: 'Medium Priority', items: medium, prio: 'medium' },
    { label: 'Nice to Have', items: low, prio: 'low' },
  ]

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <p className={styles.stepBadge}>Step 5 of 5 ✓</p>
        <h1 className={styles.title}>Your Learning Roadmap</h1>
        <p className={styles.subtitle}>
          Based on your exam performance, here are the topics to focus on next.
          Search any platform to find courses.
        </p>
      </div>

      {groups.map(group => {
        if (group.items.length === 0) return null
        return (
          <section key={group.prio} className={styles.group}>
            <div className={styles.groupHeader}>
              <Badge color={group.prio}>{group.label}</Badge>
              <span className={styles.groupCount}>
                {group.items.length} topic{group.items.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className={styles.cards}>
              {group.items.map((rec, i) => (
                <div key={i} className={styles.card}>
                  <div className={styles.cardTop}>
                    <h3 className={styles.topic}>{rec.topic}</h3>
                    <Badge color={group.prio}>{rec.priority}</Badge>
                  </div>
                  <p className={styles.reason}>{rec.reason}</p>

                  {rec.keywords && rec.keywords.length > 0 && (
                    <div className={styles.keywords}>
                      {rec.keywords.map(kw => (
                        <span key={kw} className={styles.keyword}>{kw}</span>
                      ))}
                    </div>
                  )}

                  <div className={styles.platforms}>
                    <span className={styles.platformsLabel}>Search on:</span>
                    {PLATFORMS.map(p => (
                      <a
                        key={p.name}
                        href={buildUrl(p, rec.topic)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.platformBtn}
                      >
                        <span>{p.icon}</span>
                        {p.name}
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )
      })}

      <div className={styles.actions}>
        <Button size="lg" onClick={() => navigate('/history')}>
          View session history
        </Button>
        <Button variant="secondary" size="lg" onClick={() => navigate('/upload')}>
          Start new session
        </Button>
      </div>
    </div>
  )
}