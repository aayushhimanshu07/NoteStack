import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import Avatar from './Avatar'

function SunIcon() {
  return (
    <svg className="w-5 h-5 transition-transform duration-500 rotate-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg className="w-5 h-5 transition-transform duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  )
}

export default function Navbar({ dark, toggleDark }) {
  const { isAuthenticated, profile, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  const handleLogout = async () => {
    setMenuOpen(false)
    setDrawerOpen(false)
    await signOut()
    navigate('/')
  }

  const logoTo = isAuthenticated ? '/home' : '/browse'

  const authLinks = [
    { to: '/home', label: 'Home' },
    { to: '/browse', label: 'Browse' },
    { to: '/upload', label: 'Upload' },
    { to: '/downloads', label: 'Downloads' },
    { to: '/my-notes', label: 'My Notes' },
  ]

  const guestLinks = [{ to: '/browse', label: 'Browse Notes' }]

  const links = isAuthenticated ? authLinks : guestLinks

  return (
    <>
      <header className="sticky top-0 z-40 ns-glass border-b border-primary/20">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <Link
            to={logoTo}
            className="font-display font-extrabold text-xl ns-gradient-text shrink-0 tracking-tight"
          >
            NoteStack
          </Link>

          <nav className="hidden md:flex items-center gap-1 h-full">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) =>
                  `nav-link-underline px-3 py-2 text-sm font-medium transition-colors ${
                    isActive ? 'active text-primary' : 'text-text-primary hover:text-primary'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleDark}
              className="ns-btn-press w-9 h-9 rounded-lg flex items-center justify-center text-text-secondary hover:bg-surface transition-colors"
              aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>

            {!isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  to="/auth"
                  state={{ from: location.pathname }}
                  className="ns-btn-press px-4 py-1.5 rounded-full text-sm font-semibold text-white ns-gradient-bg hover:opacity-95"
                >
                  Log In
                </Link>
                <Link
                  to="/auth?mode=signup"
                  state={{ from: location.pathname }}
                  className="ns-btn-press px-4 py-1.5 rounded-full text-sm font-semibold"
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
            ) : (
              <div className="relative hidden sm:block" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="ns-btn-press flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-surface transition-colors"
                >
                  <Avatar username={profile?.username} size="sm" />
                  <span className="hidden md:inline text-sm font-medium text-text-primary max-w-[100px] truncate">
                    {profile?.username}
                  </span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-xl border border-border bg-bg shadow-card py-1 animate-fade-in">
                    <Link to="/my-notes" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-surface">
                      My Notes
                    </Link>
                    <Link to="/downloads" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-surface">
                      Downloads
                    </Link>
                    <Link to="/profile" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm hover:bg-surface">
                      Profile
                    </Link>
                    <hr className="my-1 border-border" />
                    <button type="button" onClick={handleLogout} className="w-full text-left px-4 py-2.5 text-sm text-error hover:bg-surface">
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              className="md:hidden ns-btn-press w-9 h-9 rounded-lg flex items-center justify-center text-text-primary hover:bg-surface"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 md:hidden transition-opacity duration-300 ${
          drawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} />
        <aside
          className={`absolute top-0 right-0 h-full w-[min(100%,20rem)] bg-bg border-l border-border shadow-xl flex flex-col transition-transform duration-300 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between px-4 h-14 border-b border-border">
            <span className="font-display font-extrabold ns-gradient-text">Menu</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface"
              aria-label="Close menu"
            >
              ✕
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto p-3 space-y-1">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `block px-4 py-3 rounded-lg text-sm font-semibold transition-colors ${
                    isActive ? 'bg-primary-50 text-primary dark:bg-primary/20' : 'hover:bg-surface'
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/profile"
                  onClick={() => setDrawerOpen(false)}
                  className="block px-4 py-3 rounded-lg text-sm font-semibold hover:bg-surface"
                >
                  Profile
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 rounded-lg text-sm font-semibold text-error hover:bg-surface"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/auth"
                  onClick={() => setDrawerOpen(false)}
                  className="block px-4 py-3 rounded-lg text-sm font-semibold ns-gradient-bg text-white text-center mt-2"
                >
                  Log In
                </Link>
                <Link
                  to="/auth?mode=signup"
                  onClick={() => setDrawerOpen(false)}
                  className="block px-4 py-3 rounded-lg text-sm font-semibold text-primary border border-primary text-center"
                >
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </aside>
      </div>
    </>
  )
}
