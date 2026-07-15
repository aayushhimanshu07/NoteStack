import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import { useProfile } from '../hooks/useProfile'
import FilterBar from '../components/FilterBar'
import NoteCard from '../components/NoteCard'
import Modal from '../components/Modal'
import { NoteCardSkeletonGrid } from '../components/NoteSkeleton'
import { emptyFilters } from '../lib/categories'

export default function Browse() {
  const { isAuthenticated, user } = useAuth()
  const { notes, loading, hasMore, fetchNotes } = useNotes()
  const { getFollowingIds } = useProfile()
  const navigate = useNavigate()

  const [tab, setTab] = useState('all')
  const [page, setPage] = useState(0)
  const [loginModal, setLoginModal] = useState(false)
  const [followingIds, setFollowingIds] = useState(null)
  const [filters, setFilters] = useState(emptyFilters())
  const [initialLoad, setInitialLoad] = useState(true)
  const [isFilterLoading, setIsFilterLoading] = useState(false)
  const pageRef = useRef(0)
  const loadingMoreRef = useRef(false)
  const sentinelRef = useRef(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (!isAuthenticated || !user) {
      setFollowingIds(null)
      if (tab === 'following') setTab('all')
      return
    }
    getFollowingIds(user.id).then(setFollowingIds).catch(() => setFollowingIds([]))
  }, [isAuthenticated, user, getFollowingIds])

  const load = useCallback(
    async (pageNum, append) => {
      if (tab === 'following' && followingIds === null && isAuthenticated) return

      const reqId = ++requestIdRef.current
      loadingMoreRef.current = append
      if (!append) setIsFilterLoading(true)

      await fetchNotes({
        ...filters,
        page: pageNum,
        append,
        pageSize: 20,
        followingIds: tab === 'following' ? followingIds || [] : null,
      })

      if (reqId !== requestIdRef.current) return

      pageRef.current = pageNum
      setPage(pageNum)
      setInitialLoad(false)
      setIsFilterLoading(false)
      loadingMoreRef.current = false
    },
    [fetchNotes, filters, tab, followingIds, isAuthenticated]
  )

  useEffect(() => {
    if (tab === 'following' && followingIds === null && isAuthenticated) return
    pageRef.current = 0
    setPage(0)
    load(0, false)
  }, [filters, tab, followingIds, isAuthenticated, load])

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
          !initialLoad &&
          !isFilterLoading
        ) {
          load(pageRef.current + 1, true)
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasMore, loading, load, initialLoad, isFilterLoading])

  const maxDownloads = useMemo(
    () => notes.reduce((m, n) => Math.max(m, n.downloads || 0), 0),
    [notes]
  )

  const showSkeleton = initialLoad || isFilterLoading
  const emptyFollowing = tab === 'following' && followingIds?.length === 0

  return (
    <div className="page-enter pb-24 md:pb-10">
      <div className="sticky top-14 z-30 ns-glass border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <h1 className="font-display font-extrabold text-2xl m-0 mb-4">Browse Notes</h1>
          <FilterBar filters={filters} onChange={setFilters} />

          <div className="flex gap-1 mt-4 border-b border-border">
            <button
              type="button"
              onClick={() => setTab('all')}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                tab === 'all'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-text-secondary hover:text-text-primary'
              }`}
            >
              All Notes
            </button>
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => setTab('following')}
                className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                  tab === 'following'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                Following
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {emptyFollowing ? (
          <div className="text-center py-16 text-text-secondary">
            <p className="text-base m-0">Follow some uploaders to see their notes here</p>
            <button
              type="button"
              onClick={() => setTab('all')}
              className="text-primary text-sm mt-2 hover:underline"
            >
              Browse all notes →
            </button>
          </div>
        ) : showSkeleton ? (
          <NoteCardSkeletonGrid />
        ) : notes.length === 0 ? (
          <div className="text-center py-16 text-text-secondary">
            <p className="m-0">No notes found. Try adjusting your filters.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  maxDownloads={maxDownloads}
                  onLoginRequired={isAuthenticated ? null : () => setLoginModal(true)}
                />
              ))}
            </div>
            <div ref={sentinelRef} className="h-10 mt-4">
              {loading && notes.length > 0 && (
                <div className="pt-2">
                  <NoteCardSkeletonGrid count={3} />
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Modal open={loginModal} onClose={() => setLoginModal(false)} title="Login required">
        <p className="text-text-secondary text-sm mb-5">
          Log in to download notes and unlock the full NoteStack experience.
        </p>
        <div className="flex gap-3 justify-end">
          <button
            type="button"
            onClick={() => setLoginModal(false)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-text-secondary hover:bg-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => navigate('/auth', { state: { from: '/browse' } })}
            className="ns-btn-press px-5 py-2 rounded-full text-white text-sm font-semibold ns-gradient-bg"
          >
            Log in to download
          </button>
        </div>
      </Modal>
    </div>
  )
}
