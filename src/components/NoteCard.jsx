import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { formatTimeAgo } from '../utils/helpers'
import { decodeBranch, LEVEL_SHORT } from '../lib/categories'
import { getAvatarColor } from '../utils/helpers'

function DownloadIcon({ className = '' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
    </svg>
  )
}

function DocThumb({ subject, className = '' }) {
  const initial = (subject || 'N').charAt(0).toUpperCase()
  const color = getAvatarColor(subject || 'notes')
  return (
    <div
      className={`shrink-0 w-14 h-16 sm:w-16 sm:h-[4.5rem] rounded-lg flex flex-col items-center justify-center text-white shadow-sm ${className}`}
      style={{ background: `linear-gradient(145deg, ${color}, ${color}cc)` }}
    >
      <span className="font-display font-extrabold text-xl leading-none">{initial}</span>
      <span className="text-[10px] font-bold tracking-wider mt-1 opacity-90">PDF</span>
    </div>
  )
}

export default function NoteCard({
  note,
  onLoginRequired,
  compact = false,
  maxDownloads = 0,
}) {
  const navigate = useNavigate()
  const seller = note.profiles
  const meta = decodeBranch(note.branch)
  const [bouncing, setBouncing] = useState(false)

  const handleDownload = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setBouncing(true)
    setTimeout(() => setBouncing(false), 400)
    if (onLoginRequired) {
      onLoginRequired()
      return
    }
    navigate(`/notes/${note.id}`)
  }

  const popularity =
    maxDownloads > 0 ? Math.min(100, Math.round(((note.downloads || 0) / maxDownloads) * 100)) : 0

  const levelLabel = meta.level ? LEVEL_SHORT[meta.level] || meta.level : null

  if (compact) {
    return (
      <Link
        to={`/notes/${note.id}`}
        className="ns-card block p-4 hover:bg-surface/30"
      >
        <p className="font-semibold text-text-primary text-sm line-clamp-2 mb-1 relative z-[1]">
          {note.title}
        </p>
        <p className="text-xs text-text-secondary relative z-[1]">
          {note.subject}
          {note.chapter ? ` • ${note.chapter}` : ''}
        </p>
        <p className="text-xs text-text-secondary mt-2 flex items-center gap-1 relative z-[1]">
          <DownloadIcon className="w-3.5 h-3.5" />
          {note.downloads || 0}
        </p>
      </Link>
    )
  }

  return (
    <article className="ns-card flex flex-col p-4">
      <div className="flex gap-4 relative z-[1]">
        <DocThumb subject={note.subject} />

        <div className="flex-1 min-w-0 flex flex-col">
          <div className="flex flex-wrap gap-1.5 mb-2">
            {note.subject && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-50 text-primary-700 dark:bg-primary/20 dark:text-primary">
                {note.subject}
              </span>
            )}
            {levelLabel && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface text-text-secondary border border-border">
                {levelLabel}
              </span>
            )}
          </div>

          <h3 className="font-display font-bold text-text-primary text-base leading-snug line-clamp-2 m-0">
            {note.title}
          </h3>

          {(meta.stream || meta.classYear || note.chapter) && (
            <p className="text-xs text-text-secondary mt-1 truncate">
              {[meta.stream, meta.classYear, note.chapter].filter(Boolean).join(' • ')}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-xs text-text-secondary">
            {seller && (
              <Link
                to={`/profile/${seller.username}`}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1.5 text-text-primary font-medium hover:text-primary"
              >
                <span
                  className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white font-bold"
                  style={{ backgroundColor: getAvatarColor(seller.username) }}
                >
                  {seller.username.charAt(0).toUpperCase()}
                </span>
                {seller.username}
              </Link>
            )}
            {(seller?.college || note.college) && (
              <>
                <span>•</span>
                <span className="truncate max-w-[120px]">{seller?.college || note.college}</span>
              </>
            )}
            <span>•</span>
            <span>{formatTimeAgo(note.created_at)}</span>
          </div>

          <div className="mt-auto pt-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-xs text-text-secondary font-medium">
              <DownloadIcon className="w-3.5 h-3.5" />
              <span className="tabular-nums">{note.downloads || 0}</span>
            </span>
            <button
              type="button"
              onClick={handleDownload}
              className={`ns-btn-press group/btn px-4 py-1.5 rounded-full text-sm font-semibold border border-primary text-primary hover:text-white transition-all ${
                bouncing ? 'animate-bounce-brief' : ''
              }`}
              style={{ backgroundImage: 'none' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundImage = 'var(--gradient-primary)'
                e.currentTarget.style.borderColor = 'transparent'
                e.currentTarget.style.color = '#fff'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundImage = 'none'
                e.currentTarget.style.borderColor = ''
                e.currentTarget.style.color = ''
              }}
            >
              Download
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 h-1 rounded-full bg-surface overflow-hidden relative z-[1]">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${popularity}%`,
            background: 'var(--gradient-primary)',
          }}
        />
      </div>
    </article>
  )
}
