import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import FollowButton from '../components/FollowButton'
import NoteCard from '../components/NoteCard'
import Modal from '../components/Modal'
import LoadingSpinner from '../components/LoadingSpinner'
import { usernameGradient } from '../lib/categories'

export default function PublicProfile() {
  const { username } = useParams()
  const { profile: myProfile } = useAuth()
  const {
    getByUsername,
    getFollowerCount,
    getFollowingCount,
    getFollowers,
    getFollowing,
    getProfileStats,
    getUserApprovedNotes,
  } = useProfile()
  const { showToast } = useToast()

  const [profile, setProfile] = useState(null)
  const [followers, setFollowers] = useState(0)
  const [following, setFollowing] = useState(0)
  const [stats, setStats] = useState({ notesUploaded: 0, downloadsReceived: 0 })
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [listModal, setListModal] = useState(null)
  const [listItems, setListItems] = useState([])
  const [listLoading, setListLoading] = useState(false)

  const isOwn = myProfile?.username === username?.toLowerCase()
  const cover = useMemo(() => usernameGradient(profile?.username || username), [profile?.username, username])
  const maxDownloads = useMemo(
    () => notes.reduce((m, n) => Math.max(m, n.downloads || 0), 0),
    [notes]
  )

  const load = useCallback(async () => {
    setLoading(true)
    setNotFound(false)
    try {
      const p = await getByUsername(username)
      setProfile(p)
      const [fc, fgc, st, n] = await Promise.all([
        getFollowerCount(p.id),
        getFollowingCount(p.id),
        getProfileStats(p.id),
        getUserApprovedNotes(p.id),
      ])
      setFollowers(fc)
      setFollowing(fgc)
      setStats(st)
      setNotes(n)
    } catch {
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [username])

  useEffect(() => {
    load()
  }, [load])

  const openList = async (type) => {
    if (!profile) return
    setListModal(type)
    setListLoading(true)
    try {
      const items =
        type === 'followers' ? await getFollowers(profile.id) : await getFollowing(profile.id)
      setListItems(items)
    } catch (err) {
      showToast(err.message, 'error')
      setListModal(null)
    } finally {
      setListLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (notFound || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display font-bold text-2xl">User not found</h1>
        <p className="text-text-secondary mt-2">@{username} doesn&apos;t exist on NoteStack.</p>
        <Link to="/browse" className="text-primary text-sm mt-4 inline-block hover:underline">
          ← Browse notes
        </Link>
      </div>
    )
  }

  return (
    <div className="page-enter pb-24 md:pb-10">
      <div className="h-36 sm:h-44 w-full relative" style={{ background: cover }} />

      <div className="max-w-3xl mx-auto px-4">
        <div className="relative -mt-12 sm:-mt-14 mb-6 flex flex-col sm:flex-row gap-4 items-start">
          <div className="ring-4 ring-bg rounded-full">
            <Avatar username={profile.username} size="xl" />
          </div>
          <div className="flex-1 min-w-0 w-full pt-2 sm:pt-14 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display font-extrabold text-[28px] m-0">@{profile.username}</h1>
              <p className="text-text-primary mt-1 font-medium">{profile.full_name}</p>
              <p className="text-sm text-text-secondary mt-0.5">
                {[profile.college, profile.branch].filter(Boolean).join(' • ')}
              </p>
              {profile.bio && (
                <p className="text-sm text-text-secondary mt-3 whitespace-pre-wrap">{profile.bio}</p>
              )}
            </div>
            {isOwn ? (
              <Link
                to="/profile"
                className="ns-btn-press px-4 py-2 rounded-lg border border-border text-sm font-semibold hover:bg-surface"
              >
                Edit profile
              </Link>
            ) : (
              <FollowButton targetUserId={profile.id} username={profile.username} />
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          {[
            { label: 'Notes', value: stats.notesUploaded },
            { label: 'Downloads', value: stats.downloadsReceived },
            { label: 'Followers', value: followers, onClick: () => openList('followers') },
            { label: 'Following', value: following, onClick: () => openList('following') },
          ].map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={s.onClick}
              className={`rounded-xl border border-border bg-bg p-4 text-left shadow-card ${
                s.onClick ? 'hover:border-primary/40 cursor-pointer' : 'cursor-default'
              }`}
            >
              <p className="font-display font-extrabold text-xl m-0 tabular-nums">{s.value}</p>
              <p className="text-xs text-text-secondary m-0 mt-0.5">{s.label}</p>
            </button>
          ))}
        </div>

        <section>
          <h2 className="text-xl font-display font-bold mb-4">Notes by @{profile.username}</h2>
          {notes.length === 0 ? (
            <p className="text-text-secondary text-sm">No approved notes yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {notes.map((n) => (
                <NoteCard key={n.id} note={n} maxDownloads={maxDownloads} />
              ))}
            </div>
          )}
        </section>
      </div>

      <Modal
        open={!!listModal}
        onClose={() => setListModal(null)}
        title={listModal === 'followers' ? 'Followers' : 'Following'}
      >
        {listLoading ? (
          <LoadingSpinner />
        ) : listItems.length === 0 ? (
          <p className="text-sm text-text-secondary text-center py-4">No one here yet</p>
        ) : (
          <ul className="space-y-2 max-h-80 overflow-y-auto">
            {listItems.map((p) => (
              <li key={p.id}>
                <Link
                  to={`/profile/${p.username}`}
                  onClick={() => setListModal(null)}
                  className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface"
                >
                  <Avatar username={p.username} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium m-0">@{p.username}</p>
                    <p className="text-xs text-text-secondary truncate m-0">
                      {[p.full_name, p.college].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  )
}
