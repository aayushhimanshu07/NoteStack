import { useState, useEffect, useCallback, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import { useProfile } from '../hooks/useProfile'
import FeedCard from '../components/FeedCard'
import { FeedSkeletonList } from '../components/NoteSkeleton'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Home() {
  const { isAuthenticated, user, loading: authLoading } = useAuth()
  const { notes, loading, hasMore, fetchNotes } = useNotes()
  const { getFollowingIds } = useProfile()

  const [tab, setTab] = useState('all')
  const [followingIds, setFollowingIds] = useState(null)
  const [initialLoad, setInitialLoad] = useState(true)
  const pageRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const sentinelRef = useRef(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (!user) return
    getFollowingIds(user.id).then(setFollowingIds).catch(() => setFollowingIds([]))
  }, [user, getFollowingIds])

  const load = useCallback(
    async (pageNum, append) => {
      if (tab === 'following' && followingIds === null) return

      const reqId = ++requestIdRef.current
      loadingMoreRef.current = append

      await fetchNotes({
        page: pageNum,
        append,
        pageSize: 10,
        sort: 'latest',
        followingIds: tab === 'following' ? followingIds || [] : null,
      })

      if (reqId !== requestIdRef.current) return
      pageRef.current = pageNum
      setInitialLoad(false)
      loadingMoreRef.current = false
    },
    [fetchNotes, tab, followingIds]
  )

  useEffect(() => {
    if (tab === 'following' && followingIds === null) return
    pageRef.current = 0
    setInitialLoad(true)
    load(0, false)
  }, [tab, followingIds, load])

  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          hasMore &&
          !loading &&
          !loadingMoreRef.current &&
          !initialLoad
        ) {
          load(pageRef.current + 1, true)
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, loading, load, initialLoad])

  if (authLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />
  }

  const emptyFollowing = tab === 'following' && followingIds?.length === 0
  const showSkeleton = initialLoad || (loading && notes.length === 0)

  return (
    <div className="page-enter max-w-[600px] mx-auto px-4 pb-24 md:pb-10">
      <div className="sticky top-14 z-30 ns-glass border-b border-border -mx-4 px-4">
        <div className="flex">
          <button
            type="button"
            onClick={() => setTab('all')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'all'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            All Notes
          </button>
          <button
            type="button"
            onClick={() => setTab('following')}
            className={`flex-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
              tab === 'following'
                ? 'border-primary text-primary'
                : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            Following
          </button>
        </div>
      </div>

      {emptyFollowing ? (
        <div className="text-center py-20 text-text-secondary">
          <p className="m-0 text-base">
            Follow some uploaders to see their notes here.{' '}
            <Link to="/browse" className="text-primary hover:underline">
              Browse all notes →
            </Link>
          </p>
        </div>
      ) : showSkeleton ? (
        <FeedSkeletonList />
      ) : notes.length === 0 ? (
        <div className="text-center py-20 text-text-secondary">
          <p className="m-0">No notes yet.</p>
          <Link to="/browse" className="text-primary text-sm mt-2 inline-block hover:underline">
            Browse notes →
          </Link>
        </div>
      ) : (
        <div>
          {notes.map((note) => (
            <FeedCard key={note.id} note={note} />
          ))}
          <div ref={sentinelRef} className="h-8 py-4 flex justify-center">
            {loading && notes.length > 0 && <LoadingSpinner size="sm" />}
          </div>
        </div>
      )}
    </div>
  )
}
