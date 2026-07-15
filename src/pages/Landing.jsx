import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import LoadingSpinner from '../components/LoadingSpinner'

const TAGLINES = [
  'Notes by students, for students.',
  'Study smarter, not harder.',
  'Your semester survival kit.',
]

function formatCount(n) {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`
  return String(n)
}

export default function Landing({ dark, toggleDark }) {
  const { isAuthenticated, loading } = useAuth()
  const { fetchPlatformStats } = useNotes()
  const [tagIndex, setTagIndex] = useState(0)
  const [displayed, setDisplayed] = useState('')
  const [stats, setStats] = useState({ notes: 0, students: 0, downloads: 0 })

  useEffect(() => {
    fetchPlatformStats()
      .then(setStats)
      .catch(() => {})
  }, [fetchPlatformStats])

  useEffect(() => {
    const full = TAGLINES[tagIndex]
    let i = 0
    setDisplayed('')
    const typeTimer = setInterval(() => {
      i += 1
      setDisplayed(full.slice(0, i))
      if (i >= full.length) clearInterval(typeTimer)
    }, 40)
    const nextTimer = setTimeout(() => {
      setTagIndex((t) => (t + 1) % TAGLINES.length)
    }, full.length * 40 + 2800)
    return () => {
      clearInterval(typeTimer)
      clearTimeout(nextTimer)
    }
  }, [tagIndex])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/home" replace />
  }

  return (
    <div className="min-h-screen animate-landing-bg flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div
        className="pointer-events-none absolute w-72 h-72 rounded-full blur-[80px] opacity-15 bg-indigo-500 -top-10 -left-10 animate-float-1"
      />
      <div
        className="pointer-events-none absolute w-96 h-96 rounded-full blur-[80px] opacity-15 bg-purple-500 top-1/3 -right-20 animate-float-2"
      />
      <div
        className="pointer-events-none absolute w-64 h-64 rounded-full blur-[80px] opacity-15 bg-indigo-400 bottom-10 left-1/4 animate-float-3"
      />
      <div
        className="pointer-events-none absolute w-80 h-80 rounded-full blur-[80px] opacity-10 bg-violet-400 bottom-1/4 right-1/4 animate-float-1"
      />

      <div className="relative w-full max-w-[360px] flex flex-col items-center text-center z-10">
        <h1 className="font-display font-extrabold text-[42px] md:text-[64px] m-0 leading-none tracking-tight ns-gradient-text stagger-1">
          NoteStack
        </h1>

        <p className="mt-5 text-[18px] font-normal m-0 text-text-secondary min-h-[28px] stagger-2">
          {displayed}
          <span className="inline-block w-0.5 h-5 ml-0.5 bg-primary align-middle animate-pulse" />
        </p>

        <div className="w-full mt-8 flex flex-col gap-3 stagger-3">
          <Link
            to="/auth"
            state={{ from: '/home' }}
            className="ns-btn-press w-full h-11 flex items-center justify-center rounded-lg text-white font-semibold text-base ns-gradient-bg hover:opacity-95 hover:-translate-y-0.5 shadow-card transition-all"
          >
            Log In
          </Link>
          <Link
            to="/auth?mode=signup"
            state={{ from: '/home' }}
            className="ns-btn-press w-full h-11 flex items-center justify-center rounded-lg font-semibold text-base bg-transparent hover:-translate-y-0.5 transition-all"
            style={{
              color: 'var(--primary)',
              border: '2px solid transparent',
              backgroundImage:
                'linear-gradient(var(--bg), var(--bg)), var(--gradient-primary)',
              backgroundOrigin: 'border-box',
              backgroundClip: 'padding-box, border-box',
            }}
          >
            Sign Up
          </Link>
        </div>

        <Link
          to="/browse"
          className="mt-6 text-sm font-semibold text-primary hover:underline stagger-4"
        >
          Browse Notes →
        </Link>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm text-text-secondary stagger-5">
          <span>📚 {formatCount(stats.notes)} Notes</span>
          <span className="opacity-40">•</span>
          <span>👥 {formatCount(stats.students)} Students</span>
          <span className="opacity-40">•</span>
          <span>⬇️ {formatCount(stats.downloads)} Downloads</span>
        </div>

        <p className="mt-4 text-xs text-text-secondary m-0 stagger-5">
          No email required. Just a username.
        </p>
      </div>

      <button
        type="button"
        onClick={toggleDark}
        className="ns-btn-press absolute top-4 right-4 w-10 h-10 rounded-xl flex items-center justify-center text-text-secondary hover:bg-bg/50 border border-border/50 transition-colors z-10"
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {dark ? (
          <svg className="w-5 h-5 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        ) : (
          <svg className="w-5 h-5 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
        )}
      </button>
    </div>
  )
}
