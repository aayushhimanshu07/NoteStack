import { useState } from 'react'
import { useNavigate, useLocation, Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../context/ToastContext'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Auth() {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const initialMode = params.get('mode') === 'signup' ? 'signup' : 'login'
  const [mode, setMode] = useState(initialMode)
  const [loading, setLoading] = useState(false)
  const { signIn, signUp, isAuthenticated, loading: authLoading } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const from = location.state?.from || '/home'

  const [form, setForm] = useState({
    username: '',
    password: '',
    fullName: '',
    college: '',
    branch: '',
  })

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />
  }

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (mode === 'login') {
        await signIn({ username: form.username, password: form.password })
        showToast('Welcome back!', 'success')
      } else {
        if (!form.fullName.trim() || !form.college.trim() || !form.branch) {
          throw new Error('Please fill in all required fields')
        }
        await signUp({
          username: form.username,
          password: form.password,
          fullName: form.fullName,
          college: form.college,
          branch: form.branch,
        })
        showToast('Account created! Welcome to NoteStack.', 'success')
      }
      navigate(from, { replace: true })
    } catch (err) {
      showToast(err.message || 'Authentication failed', 'error')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full px-3 py-2.5 rounded-lg border border-border bg-bg text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary'

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-10 bg-surface">
      <div className="w-full max-w-md bg-bg border border-border rounded-2xl shadow-card p-6 sm:p-8 animate-fade-in">
        <div className="text-center mb-6">
          <Link to="/" className="font-display font-extrabold text-2xl text-primary">
            NoteStack
          </Link>
          <p className="text-text-secondary text-sm mt-2">
            {mode === 'login' ? 'Sign in to download and upload notes' : 'Create your student account'}
          </p>
        </div>

        <div className="flex rounded-lg bg-surface p-1 mb-6">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
              mode === 'login' ? 'bg-bg text-text-primary shadow-sm' : 'text-text-secondary'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            className={`flex-1 py-2 rounded-md text-sm font-medium transition-colors ${
              mode === 'signup' ? 'bg-bg text-text-primary shadow-sm' : 'text-text-secondary'
            }`}
          >
            Signup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">Username</label>
            <input
              type="text"
              required
              autoComplete="username"
              value={form.username}
              onChange={(e) => update('username', e.target.value)}
              className={inputClass}
              placeholder="your_username"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-text-primary mb-1.5">Password</label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              className={inputClass}
              placeholder="••••••••"
            />
          </div>

          {mode === 'signup' && (
            <>
              <div className="rounded-lg bg-warning/10 border border-warning/30 px-3 py-2.5 text-sm text-text-primary">
                Remember your username — no recovery option exists
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">Full name</label>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                  className={inputClass}
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">College</label>
                <input
                  type="text"
                  required
                  value={form.college}
                  onChange={(e) => update('college', e.target.value)}
                  className={inputClass}
                  placeholder="Your college name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text-primary mb-1.5">Stream / Field</label>
                <input
                  type="text"
                  required
                  value={form.branch}
                  onChange={(e) => update('branch', e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Science, BCom, CSE, Commerce"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-full bg-primary text-white font-semibold text-sm hover:bg-primary-hover transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <LoadingSpinner size="sm" />}
            {mode === 'login' ? 'Login' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  )
}
