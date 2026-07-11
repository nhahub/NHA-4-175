import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { uploadDocument } from '../api/sessions'
import { Button, Alert } from '../components/UI'
import styles from './Upload.module.css'

const DOC_TYPES = [
  {
    id: 'cv',
    label: 'Resume / CV',
    icon: '📄',
    desc: 'Upload your CV to get a knowledge quiz based on your skills and experience.',
    tags: ['Knowledge Quiz', 'Skill Gap Analysis', 'Career Match'],
  },
  {
    id: 'jd',
    label: 'Job Description',
    icon: '💼',
    desc: 'Upload a job description to get a technical interview simulation for that role.',
    tags: ['Technical Interview', 'Role Fit', 'Skill Assessment'],
  },
]

export default function Upload() {
  const navigate = useNavigate()
  const fileRef  = useRef(null)

  const [docType, setDocType]   = useState(null)
  const [file, setFile]         = useState(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleFile = f => {
    const ext = f.name.split('.').pop().toLowerCase()
    if (!['pdf','docx','doc'].includes(ext)) {
      setError('Only PDF and DOCX files are supported.')
      return
    }
    setError('')
    setFile(f)
  }

  const onDrop = e => {
    e.preventDefault(); setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleSubmit = async () => {
    if (!docType) { setError('Please select a document type.'); return }
    if (!file)    { setError('Please upload a file.'); return }
    setError(''); setLoading(true)
    try {
      const fd = new FormData()
      fd.append('doc_type', docType)
      fd.append('file', file)
      const { data } = await uploadDocument(fd)
      navigate(`/predict/${data.session_id}`)
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <h1 className={styles.title}>Start your career assessment</h1>
        <p className={styles.subtitle}>
          Upload your CV or a job description — our AI will build a personalised exam and roadmap for you.
        </p>
      </div>

      {/* Step 1 — pick type */}
      <section className={styles.section}>
        <p className={styles.stepLabel}><span className={styles.step}>1</span>Choose document type</p>
        <div className={styles.typeGrid}>
          {DOC_TYPES.map(t => (
            <button
              key={t.id}
              className={[styles.typeCard, docType === t.id ? styles.typeCardActive : ''].join(' ')}
              onClick={() => setDocType(t.id)}
            >
              <span className={styles.typeIcon}>{t.icon}</span>
              <span className={styles.typeLabel}>{t.label}</span>
              <span className={styles.typeDesc}>{t.desc}</span>
              <div className={styles.typeTags}>
                {t.tags.map(tag => <span key={tag} className={styles.typeTag}>{tag}</span>)}
              </div>
              {docType === t.id && <span className={styles.typeCheck}>✓</span>}
            </button>
          ))}
        </div>
      </section>

      {/* Step 2 — upload */}
      <section className={styles.section}>
        <p className={styles.stepLabel}><span className={styles.step}>2</span>Upload your file</p>
        <div
          className={[styles.dropzone, dragging ? styles.dropzoneActive : '', file ? styles.dropzoneFilled : ''].join(' ')}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.doc"
            className={styles.fileInput}
            onChange={e => e.target.files[0] && handleFile(e.target.files[0])}
          />
          {file ? (
            <div className={styles.filePreview}>
              <span className={styles.fileIcon}>📎</span>
              <div>
                <p className={styles.fileName}>{file.name}</p>
                <p className={styles.fileSize}>{(file.size / 1024).toFixed(0)} KB · Click to change</p>
              </div>
            </div>
          ) : (
            <div className={styles.dropContent}>
              <span className={styles.dropIcon}>⬆</span>
              <p className={styles.dropText}>Drop your file here or <span className={styles.browse}>browse</span></p>
              <p className={styles.dropHint}>Supports PDF, DOCX · Max 10MB</p>
            </div>
          )}
        </div>
      </section>

      {error && <Alert type="error">{error}</Alert>}

      <div className={styles.actions}>
        <Button
          size="lg"
          loading={loading}
          disabled={!docType || !file}
          onClick={handleSubmit}
        >
          {loading ? 'Analysing document…' : 'Continue →'}
        </Button>
        {loading && (
          <p className={styles.loadingHint}>
            Extracting information with AI — this may take 20–30 seconds
          </p>
        )}
      </div>
    </div>
  )
}