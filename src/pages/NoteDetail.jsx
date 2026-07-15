import { useState, useEffect } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import { useProfile } from '../hooks/useProfile'
import { useToast } from '../context/ToastContext'
import Avatar from '../components/Avatar'
import FollowButton from '../components/FollowButton'
import NoteCard from '../components/NoteCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatDate, extractStoragePath } from '../utils/helpers'
import { decodeBranch, LEVEL_SHORT } from '../lib/categories'

export default function NoteDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const {
    fetchNoteById,
    fetchSellerNotes,
    incrementDownloads,
    recordDownload,
    getSignedUrl,
  } = useNotes()
  const { getFollowerCount } = useProfile()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [note, setNote] = useState(null)
  const [moreNotes, setMoreNotes] = useState([])
  const [followerCount, setFollowerCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [previewSigned, setPreviewSigned] = useState(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    ;(async () => {
      try {
        const data = await fetchNoteById(id)
        if (!mounted) return
        if (data.status !== 'approved' && data.seller_id !== user?.id) {
          showToast('This note is not available', 'error')
          navigate('/')
          return
        }
        setNote(data)

        const [more, count] = await Promise.all([
          fetchSellerNotes(data.seller_id, data.id),
          getFollowerCount(data.seller_id),
        ])
        if (!mounted) return
        setMoreNotes(more)
        setFollowerCount(count)

        if (data.preview_url) {
          const path = extractStoragePath(data.preview_url)
          if (path) {
            try {
              const url = await getSignedUrl(path, 3600)
              if (mounted) setPreviewSigned(url)
            } catch {
              if (mounted) setPreviewSigned(null)
            }
          }
        }
      } catch (err) {
        showToast(err.message || 'Note not found', 'error')
        navigate('/')
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [id])

  const handleDownload = async () => {
    if (!note || !user) return
    setDownloading(true)
    try {
      const path = extractStoragePath(note.file_url)
      if (!path) throw new Error('File not found')

      const signedUrl = await getSignedUrl(path, 60)

      await recordDownload(note.id, user.id)
      await incrementDownloads(note.id)
      setNote((n) => ({ ...n, downloads: (n.downloads || 0) + 1 }))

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
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!note) return null

  const seller = note.profiles
  const meta = decodeBranch(note.branch)
  const levelLabel = meta.level ? LEVEL_SHORT[meta.level] || meta.level : null

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 pb-24 md:pb-10 animate-fade-in">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="text-sm text-text-secondary hover:text-text-primary mb-6 inline-flex items-center gap-1"
      >
        ← Back
      </button>

      <div className="grid md:grid-cols-5 gap-8">
        <div className="md:col-span-3 space-y-6">
          <div>
            <div className="flex flex-wrap gap-2 mb-2">
              {note.subject && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary-50 text-primary-700 dark:bg-primary/20 dark:text-primary">
                  {note.subject}
                </span>
              )}
              {levelLabel && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface border border-border text-text-secondary">
                  {levelLabel}
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-[28px] font-display font-extrabold m-0 leading-tight">
              {note.title}
            </h1>
            <p className="text-text-secondary mt-2">
              {note.subject}
              {note.chapter ? ` • ${note.chapter}` : ''}
            </p>
            <p className="text-sm text-text-secondary mt-1">
              {[meta.stream, meta.classYear, note.college, note.university]
                .filter(Boolean)
                .join(' • ')}
            </p>
            <p className="text-xs text-text-secondary mt-2">
              Published {formatDate(note.created_at)} · {note.downloads || 0} downloads
            </p>
          </div>

          {note.description && (
            <div>
              <h3 className="text-base font-semibold mb-2">Description</h3>
              <p className="text-sm text-text-secondary whitespace-pre-wrap">{note.description}</p>
            </div>
          )}

          <div>
            <h3 className="text-base font-semibold mb-3">Preview</h3>
            {previewSigned ? (
              <div className="rounded-xl border border-border overflow-hidden bg-surface aspect-[3/4] sm:aspect-[4/3]">
                <iframe
                  title="PDF preview"
                  src={`${previewSigned}#toolbar=0`}
                  className="w-full h-full"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-surface p-10 text-center text-text-secondary text-sm">
                No preview available
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2 space-y-4">
          <div className="rounded-xl border border-border bg-bg p-5 shadow-card">
            <div className="flex items-start gap-3">
              <Link to={`/profile/${seller?.username}`}>
                <Avatar username={seller?.username} size="lg" />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  to={`/profile/${seller?.username}`}
                  className="font-semibold text-text-primary hover:text-primary"
                >
                  @{seller?.username}
                </Link>
                <p className="text-xs text-text-secondary mt-0.5 truncate">
                  {[seller?.college, seller?.branch].filter(Boolean).join(' • ')}
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {followerCount} follower{followerCount !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            {seller && (
              <div className="mt-4">
                <FollowButton targetUserId={seller.id} username={seller.username} size="md" />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="w-full py-3.5 rounded-full bg-primary text-white font-semibold hover:bg-primary-hover transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {downloading && <LoadingSpinner size="sm" />}
            Download Full Notes
          </button>
        </div>
      </div>

      {moreNotes.length > 0 && seller && (
        <section className="mt-12">
          <h2 className="text-xl font-display font-bold mb-4">
            More notes by @{seller.username}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {moreNotes.map((n) => (
              <NoteCard key={n.id} note={n} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
