import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import { useProfile } from '../hooks/useProfile'
import { useToast } from '../context/ToastContext'
import Modal from '../components/Modal'
import LoadingSpinner from '../components/LoadingSpinner'
import { formatDate, extractStoragePath } from '../utils/helpers'

const statusStyles = {
  pending: 'bg-warning/15 text-warning',
  approved: 'bg-success/15 text-success',
  rejected: 'bg-error/15 text-error',
}

export default function MyNotes() {
  const { user } = useAuth()
  const { getMyNotes } = useProfile()
  const { deleteNote, removeStorageFiles } = useNotes()
  const { showToast } = useToast()
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const load = () => {
    if (!user) return
    setLoading(true)
    getMyNotes(user.id)
      .then(setNotes)
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [user])

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const paths = [
        extractStoragePath(deleteTarget.file_url),
        extractStoragePath(deleteTarget.preview_url),
      ].filter(Boolean)
      await removeStorageFiles(paths)
      await deleteNote(deleteTarget.id)
      setNotes((prev) => prev.filter((n) => n.id !== deleteTarget.id))
      showToast('Note deleted', 'success')
      setDeleteTarget(null)
    } catch (err) {
      showToast(err.message || 'Delete failed', 'error')
    } finally {
      setDeleting(false)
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
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="font-display font-bold text-[28px] m-0">My Uploaded Notes</h1>
        <Link
          to="/upload"
          className="shrink-0 px-4 py-2 rounded-full bg-primary text-white text-sm font-medium hover:bg-primary-hover"
        >
          Upload New Notes
        </Link>
      </div>

      {notes.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-border bg-surface">
          <p className="text-text-secondary max-w-sm mx-auto">
            You haven&apos;t uploaded any notes yet. Share your knowledge with fellow students!
          </p>
          <Link
            to="/upload"
            className="inline-block mt-4 text-primary font-medium text-sm hover:underline"
          >
            Upload your first notes →
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {notes.map((note) => (
            <li
              key={note.id}
              className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-xl border border-border bg-bg shadow-card"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-2 flex-wrap">
                  <p className="font-semibold text-text-primary line-clamp-1 m-0">{note.title}</p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wide ${
                      statusStyles[note.status] || statusStyles.pending
                    }`}
                  >
                    {note.status}
                  </span>
                </div>
                <p className="text-sm text-text-secondary mt-0.5">{note.subject}</p>
                <p className="text-xs text-text-secondary mt-1">
                  {note.downloads || 0} downloads · {formatDate(note.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(note)}
                className="shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium text-error border border-error/30 hover:bg-error/10"
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!deleteTarget}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Delete note?"
      >
        <p className="text-sm text-text-secondary mb-5">
          Are you sure you want to delete &ldquo;{deleteTarget?.title}&rdquo;? This also removes the
          PDF files and cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            disabled={deleting}
            onClick={() => setDeleteTarget(null)}
            className="px-4 py-2 rounded-lg text-sm font-medium hover:bg-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={confirmDelete}
            className="px-4 py-2 rounded-full bg-error text-white text-sm font-medium disabled:opacity-60"
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </Modal>
    </div>
  )
}
