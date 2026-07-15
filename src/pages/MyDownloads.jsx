import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import { useProfile } from '../hooks/useProfile'
import { useToast } from '../context/ToastContext'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatDate, extractStoragePath } from '../utils/helpers'

export default function MyDownloads() {
  const { user } = useAuth()
  const { getMyDownloads } = useProfile()
  const { getSignedUrl, recordDownload, incrementDownloads } = useNotes()
  const { showToast } = useToast()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    if (!user) return
    getMyDownloads(user.id)
      .then(setItems)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [user])

  const handleDownloadAgain = async (item) => {
    const note = item.notes
    if (!note?.file_url) {
      showToast('File unavailable', 'error')
      return
    }
    setBusyId(item.id)
    try {
      const path = extractStoragePath(note.file_url)
      const signedUrl = await getSignedUrl(path, 60)
      await recordDownload(note.id, user.id)
      await incrementDownloads(note.id)

      const a = document.createElement('a')
      a.href = signedUrl
      a.download = `${note.title.replace(/[^a-z0-9]/gi, '_')}.pdf`
      a.target = '_blank'
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
      showToast('Download started!', 'success')
    } catch (err) {
      showToast(err.message || 'Download failed', 'error')
    } finally {
      setBusyId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 pb-24 md:pb-10 animate-fade-in">
      <h1 className="font-display font-bold text-[28px] m-0 mb-6">My Downloads</h1>

      {items.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-border bg-surface">
          <p className="text-text-secondary">
            No downloads yet. Browse notes and download something useful!{' '}
            <Link to="/" className="text-primary hover:underline">
              →
            </Link>
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const note = item.notes
            if (!note) return null
            return (
              <li
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-border bg-bg shadow-card"
              >
                <div className="flex-1 min-w-0">
                  <Link
                    to={`/notes/${note.id}`}
                    className="font-semibold text-text-primary hover:text-primary line-clamp-1"
                  >
                    {note.title}
                  </Link>
                  <p className="text-sm text-text-secondary mt-0.5">
                    {note.subject}
                    {note.profiles?.username && (
                      <>
                        {' · '}
                        <Link
                          to={`/profile/${note.profiles.username}`}
                          className="text-primary hover:underline"
                        >
                          @{note.profiles.username}
                        </Link>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-text-secondary mt-1">
                    Downloaded {formatDate(item.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownloadAgain(item)}
                  disabled={busyId === item.id}
                  className="shrink-0 px-4 py-2 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover disabled:opacity-60"
                >
                  {busyId === item.id ? '…' : 'Download Again'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
