import { useState, useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { AuthProvider } from './hooks/useAuth'
import { ToastProvider } from './context/ToastContext'
import Navbar from './components/Navbar'
import BottomNav from './components/BottomNav'
import ProtectedRoute from './components/ProtectedRoute'
import Landing from './pages/Landing'
import Home from './pages/Home'
import Browse from './pages/Browse'
import Auth from './pages/Auth'
import NoteDetail from './pages/NoteDetail'
import Upload from './pages/Upload'
import MyDownloads from './pages/MyDownloads'
import MyNotes from './pages/MyNotes'
import OwnProfile from './pages/OwnProfile'
import PublicProfile from './pages/PublicProfile'

function useDarkMode() {
  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') return false
    const stored = localStorage.getItem('notestack-theme')
    if (stored) return stored === 'dark'
    return false
  })

  useEffect(() => {
    const root = document.documentElement
    if (dark) {
      root.classList.add('dark')
      localStorage.setItem('notestack-theme', 'dark')
    } else {
      root.classList.remove('dark')
      localStorage.setItem('notestack-theme', 'light')
    }
  }, [dark])

  return [dark, () => setDark((d) => !d)]
}

function AppShell({ dark, toggleDark }) {
  const location = useLocation()
  const isLanding = location.pathname === '/'

  return (
    <div className="min-h-screen bg-bg text-text-primary flex flex-col">
      {!isLanding && <Navbar dark={dark} toggleDark={toggleDark} />}
      <main className="flex-1" key={location.pathname}>
        <div className="page-enter h-full">
          <Routes>
            <Route path="/" element={<Landing dark={dark} toggleDark={toggleDark} />} />
            <Route path="/browse" element={<Browse />} />
            <Route
              path="/home"
              element={
                <ProtectedRoute>
                  <Home />
                </ProtectedRoute>
              }
            />
            <Route path="/auth" element={<Auth />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <OwnProfile />
                </ProtectedRoute>
              }
            />
            <Route path="/profile/:username" element={<PublicProfile />} />
            <Route
              path="/notes/:id"
              element={
                <ProtectedRoute>
                  <NoteDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/upload"
              element={
                <ProtectedRoute>
                  <Upload />
                </ProtectedRoute>
              }
            />
            <Route
              path="/downloads"
              element={
                <ProtectedRoute>
                  <MyDownloads />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-notes"
              element={
                <ProtectedRoute>
                  <MyNotes />
                </ProtectedRoute>
              }
            />
            <Route
              path="/me"
              element={
                <ProtectedRoute>
                  <OwnProfile />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Landing dark={dark} toggleDark={toggleDark} />} />
          </Routes>
        </div>
      </main>
      {!isLanding && <BottomNav />}
    </div>
  )
}

export default function App() {
  const [dark, toggleDark] = useDarkMode()

  return (
    <AuthProvider>
      <ToastProvider>
        <AppShell dark={dark} toggleDark={toggleDark} />
      </ToastProvider>
    </AuthProvider>
  )
}
