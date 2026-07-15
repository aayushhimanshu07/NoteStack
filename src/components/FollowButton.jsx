import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useProfile } from '../hooks/useProfile'
import { useToast } from '../context/ToastContext'

export default function FollowButton({ targetUserId, username, size = 'md', variant = 'solid' }) {
  const { user, isAuthenticated } = useAuth()
  const { isFollowing, follow, unfollow } = useProfile()
  const { showToast } = useToast()
  const [following, setFollowing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [pop, setPop] = useState(false)

  const isSelf = user?.id === targetUserId

  useEffect(() => {
    let mounted = true
    if (!isAuthenticated || isSelf || !targetUserId) {
      setLoading(false)
      return
    }
    isFollowing(user.id, targetUserId)
      .then((v) => {
        if (mounted) setFollowing(v)
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [user, targetUserId, isAuthenticated, isSelf, isFollowing])

  if (isSelf) return null

  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  }

  const radius = variant === 'outline' ? 'rounded-lg' : 'rounded-full'

  if (!isAuthenticated) {
    return (
      <Link
        to="/auth"
        className={`ns-btn-press ${sizes[size]} ${radius} border border-primary text-primary font-medium hover:bg-primary hover:text-white transition-colors inline-flex items-center`}
      >
        Log in to follow
      </Link>
    )
  }

  if (loading) {
    return (
      <button type="button" disabled className={`${sizes[size]} ${radius} bg-surface text-text-secondary font-medium opacity-60`}>
        …
      </button>
    )
  }

  const handleClick = async () => {
    if (busy) return
    setBusy(true)
    try {
      if (following) {
        await unfollow(user.id, targetUserId)
        setFollowing(false)
        showToast(`Unfollowed @${username}`, 'info')
      } else {
        await follow(user.id, targetUserId)
        setFollowing(true)
        setPop(true)
        setTimeout(() => setPop(false), 350)
        showToast(`Following @${username}`, 'success')
      }
    } catch (err) {
      showToast(err.message || 'Something went wrong', 'error')
    } finally {
      setBusy(false)
    }
  }

  const followClass =
    variant === 'outline'
      ? following
        ? 'border border-border text-text-primary hover:border-error hover:text-error bg-transparent'
        : 'border border-primary text-primary hover:bg-primary/5 bg-transparent'
      : following
        ? 'bg-surface border border-border text-text-primary hover:border-error hover:text-error'
        : 'text-white border-transparent ns-gradient-bg'

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={`ns-btn-press ${sizes[size]} ${radius} font-semibold transition-colors disabled:opacity-60 inline-flex items-center gap-1.5 ${followClass} ${
        pop ? 'animate-heart' : ''
      }`}
    >
      {!following && variant !== 'outline' ? null : null}
      <span className={pop ? 'animate-heart' : ''}>{following ? '♥' : '♡'}</span>
      {busy ? '…' : following ? 'Following' : 'Follow'}
    </button>
  )
}
