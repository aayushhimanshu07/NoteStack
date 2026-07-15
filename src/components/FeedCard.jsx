import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Avatar from './Avatar'
import FollowButton from './FollowButton'
import { formatTimeAgo } from '../utils/helpers'
import { decodeBranch, LEVEL_SHORT } from '../lib/categories'
import { useAuth } from '../hooks/useAuth'

function DownloadIcon({ className = '' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
    </svg>
  )
}

export default function FeedCard({ note }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const seller = note.profiles
  const isOwn = user?.id === note.seller_id
  const meta = decodeBranch(note.branch)
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  const [bouncing, setBouncing] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { threshold: 0.12 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const levelLabel = meta.level ? LEVEL_SHORT[meta.level] || meta.level : null

  return (
    <article
      ref={ref}
      className={`relative py-5 border-b border-border pl-4 ${
        visible ? 'feed-slide-in' : 'opacity-0'
      }`}
    >
      <div
        className="absolute left-0 top-5 bottom-5 w-1 rounded-full"
        style={{ background: 'var(--gradient-primary)' }}
      />

      {note.subject && (
        <span className="absolute top-5 right-0 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-primary-50 text-primary-700 dark:bg-primary/20 dark:text-primary">
          {note.subject}
        </span>
      )}

      <div className="pr-20 mb-3">
        <h3 className="font-display font-bold text-lg m-0 leading-snug text-text-primary">
          {note.title}
        </h3>
        {levelLabel && (
          <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface border border-border text-text-secondary">
            {levelLabel}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-text-secondary mb-4">
        {note.subject && <span>📚 {note.subject}</span>}
        {note.chapter && <span>📖 {note.chapter}</span>}
        {(seller?.college || note.college) && (
          <span>🏛 {seller?.college || note.college}</span>
        )}
        {meta.classYear && <span>• {meta.classYear}</span>}
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to={seller ? `/profile/${seller.username}` : '#'}>
            <Avatar username={seller?.username} size="sm" />
          </Link>
          <div className="min-w-0">
            <Link
              to={seller ? `/profile/${seller.username}` : '#'}
              className="font-semibold text-sm text-text-primary hover:text-primary truncate block"
            >
              {seller?.username || 'unknown'}
            </Link>
            <p className="text-xs text-text-secondary m-0">{formatTimeAgo(note.created_at)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-text-secondary mr-1">
            <DownloadIcon className="w-3.5 h-3.5" />
            {note.downloads || 0}
          </span>
          {seller && !isOwn && (
            <FollowButton
              targetUserId={seller.id}
              username={seller.username}
              size="sm"
              variant="outline"
            />
          )}
          <button
            type="button"
            onClick={() => {
              setBouncing(true)
              setTimeout(() => setBouncing(false), 400)
              navigate(`/notes/${note.id}`)
            }}
            className={`ns-btn-press px-4 py-1.5 rounded-full text-sm font-semibold text-white ns-gradient-bg hover:opacity-90 ${
              bouncing ? 'animate-bounce-brief' : ''
            }`}
          >
            Download
          </button>
        </div>
      </div>
    </article>
  )
}
