import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './context/useAuth'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Register from './pages/Register'
import Upload from './pages/Upload'
import TitlePicker from './pages/TitlePicker'
import Exam from './pages/Exam'
import Results from './pages/Results'
import Recommendations from './pages/Recommendations'
import History from './pages/History'
import SessionDetail from './pages/SessionDetail'
import { Spinner } from './components/UI'
import styles from './App.module.css'
import TracePanel from './components/DevTools/TracePanel'

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className={styles.loadingScreen}>
      <Spinner size={36} />
    </div>
  )
  return user ? children : <Navigate to="/login" replace />
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return null
  return user ? <Navigate to="/upload" replace /> : children
}

function Layout({ children }) {
  return (
    <>
      <Navbar />
      <main className={styles.main}>{children}</main>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Navigate to="/upload" replace />} />
            <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
            <Route path="/upload"          element={<ProtectedRoute><Upload /></ProtectedRoute>} />
            <Route path="/predict/:id"     element={<ProtectedRoute><TitlePicker /></ProtectedRoute>} />
            <Route path="/exam/:id"        element={<ProtectedRoute><Exam /></ProtectedRoute>} />
            <Route path="/results/:id"     element={<ProtectedRoute><Results /></ProtectedRoute>} />
            <Route path="/recommend/:id"   element={<ProtectedRoute><Recommendations /></ProtectedRoute>} />
            <Route path="/history"         element={<ProtectedRoute><History /></ProtectedRoute>} />
            <Route path="/history/:id"     element={<ProtectedRoute><SessionDetail /></ProtectedRoute>} />
          </Routes>
        </Layout>
      </BrowserRouter>
      {import.meta.env.DEV && <TracePanel apiBase="http://localhost:7000" />}
    </AuthProvider>
  )
}