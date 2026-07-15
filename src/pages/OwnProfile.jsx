import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import NoteCard from '../components/NoteCard'
import Modal from '../components/Modal'
import LoadingSpinner from '../components/LoadingSpinner'
import { usernameGradient } from '../lib/categories'

const inputClass = 'ns-input'

export default function OwnProfile() {
  const { user, profile, refreshProfile, signOut } = useAuth()
  const {
    updateProfile,
    getFollowerCount,
    getFollowingCount,
    getFollowers,
    getFollowing,
    getProfileStats,
    getUserApprovedNotes,
  } = useProfile()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ full_name: '', college: '', branch: '', bio: '' })
  const [saving, setSaving] = useState(false)
  const [followers, setFollowers] = useState(0)
  const [following, setFollowing] = useState(0)
  const [stats, setStats] = useState({ notesUploaded: 0, downloadsReceived: 0 })
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [listModal, setListModal] = useState(null)
  const [listItems, setListItems] = useState([])
  const [listLoading, setListLoading] = useState(false)

  const cover = useMemo(() => usernameGradient(profile?.username), [profile?.username])
  const maxDownloads = useMemo(
    () => notes.reduce((m, n) => Math.max(m, n.downloads || 0), 0),
    [notes]
  )

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const [fc, fgc, st, n] = await Promise.all([
        getFollowerCount(user.id),
        getFollowingCount(user.id),
        getProfileStats(user.id),
        getUserApprovedNotes(user.id),
      ])
      setFollowers(fc)
      setFollowing(fgc)
      setStats(st)
      setNotes(n)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || '',
        college: profile.college || '',
        branch: profile.branch || '',
        bio: profile.bio || '',
      })
    }
  }, [profile])

  const openList = async (type) => {
    setListModal(type)
    setListLoading(true)
    try {
      const items = type === 'followers' ? await getFollowers(user.id) : await getFollowing(user.id)
      setListItems(items)
    } catch (err) {
      showToast(err.message, 'error')
      setListModal(null)
    } finally {
      setListLoading(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if ((form.bio || '').length > 160) {
      showToast('Bio must be 160 characters or less', 'error')
      return
    }
    setSaving(true)
    try {
      await updateProfile(user.id, {
        full_name: form.full_name.trim(),
        college: form.college.trim(),
        branch: form.branch.trim(),
        bio: form.bio.trim() || null,
      })
      await refreshProfile()
      setEditing(false)
      showToast('Profile updated', 'success')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/')
  }

  if (loading || !profile) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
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
          <div className="flex-1 min-w-0 w-full pt-2 sm:pt-14">
            <h1 className="font-display font-extrabold text-[28px] m-0">@{profile.username}</h1>
            {!editing ? (
              <>
                <p className="text-text-primary mt-1 font-medium">{profile.full_name}</p>
                <p className="text-sm text-text-secondary mt-0.5">
                  {[profile.college, profile.branch].filter(Boolean).join(' • ')}
                </p>
                {profile.bio && (
                  <p className="text-sm text-text-secondary mt-3 whitespace-pre-wrap">{profile.bio}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-5">
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="ns-btn-press px-4 py-2 rounded-lg border border-border text-sm font-semibold hover:bg-surface"
                  >
                    Edit profile
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="ns-btn-press px-4 py-2 rounded-lg text-sm font-semibold text-error border border-error/30 hover:bg-error/10"
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSave} className="mt-4 space-y-3">
                <div>
                  <label className="block text-sm font-semibold mb-1">Full name</label>
                  <input
                    className={inputClass}
                    value={form.full_name}
                    onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">College / School</label>
                  <input
                    className={inputClass}
                    value={form.college}
                    onChange={(e) => setForm((f) => ({ ...f, college: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">Stream / Field</label>
                  <input
                    className={inputClass}
                    value={form.branch}
                    onChange={(e) => setForm((f) => ({ ...f, branch: e.target.value }))}
                    placeholder="e.g. Science, BCom, CSE"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1">
                    Bio <span className="text-text-secondary font-normal">({form.bio.length}/160)</span>
                  </label>
                  <textarea
                    className={inputClass}
                    maxLength={160}
                    rows={3}
                    value={form.bio}
                    onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="ns-btn-press px-4 py-2 rounded-full text-white text-sm font-semibold ns-gradient-bg disabled:opacity-60"
                  >
                    {saving ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-surface"
                  >
                    Cancel
                  </button>
                </div>
              </form>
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
          <h2 className="text-xl font-display font-bold mb-4">Your notes</h2>
          {notes.length === 0 ? (
            <p className="text-text-secondary text-sm">
              No approved notes yet.{' '}
              <Link to="/upload" className="text-primary hover:underline">
                Upload notes
              </Link>
            </p>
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
