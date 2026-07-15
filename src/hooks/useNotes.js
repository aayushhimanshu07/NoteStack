import { useState, useCallback } from 'react'
import { supabase } from '../supabaseClient'

const DEFAULT_PAGE_SIZE = 20

function escapeIlike(s) {
  return s.replace(/%/g, '\\%').replace(/_/g, '\\_')
}

export function useNotes() {
  const [notes, setNotes] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState(null)

  const fetchNotes = useCallback(async ({
    search = '',
    educationLevel = '',
    stream = '',
    classYear = '',
    subject = '',
    chapter = '',
    university = '',
    college = '',
    // legacy aliases
    branch = '',
    semester = '',
    sort = 'latest',
    page = 0,
    followingIds = null,
    append = false,
    pageSize = DEFAULT_PAGE_SIZE,
  } = {}) => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('notes')
        .select(`
          id, title, description, subject, chapter, branch, semester,
          college, university, preview_url, price, downloads, status, created_at, seller_id,
          profiles!notes_seller_id_fkey ( id, username, full_name, college, branch )
        `)
        .eq('status', 'approved')

      if (followingIds !== null) {
        if (followingIds.length === 0) {
          setNotes([])
          setHasMore(false)
          setLoading(false)
          return { data: [], hasMore: false }
        }
        query = query.in('seller_id', followingIds)
      }

      if (search.trim()) {
        const s = escapeIlike(search.trim())
        query = query.ilike('title', `%${s}%`)
      }
      if (subject.trim()) {
        query = query.ilike('subject', `%${escapeIlike(subject.trim())}%`)
      }
      if (chapter.trim()) {
        query = query.ilike('chapter', `%${escapeIlike(chapter.trim())}%`)
      }
      if (university.trim()) {
        query = query.ilike('university', `%${escapeIlike(university.trim())}%`)
      }
      if (college.trim()) {
        query = query.ilike('college', `%${escapeIlike(college.trim())}%`)
      }

      // Taxonomy stored as Level::Stream::ClassYear in branch
      if (educationLevel && stream && classYear) {
        query = query.eq('branch', `${educationLevel}::${stream}::${classYear}`)
      } else if (educationLevel && stream) {
        query = query.ilike('branch', `${escapeIlike(educationLevel)}::${escapeIlike(stream)}%`)
      } else if (educationLevel && classYear) {
        query = query.ilike('branch', `${escapeIlike(educationLevel)}::%::${escapeIlike(classYear)}`)
      } else if (educationLevel) {
        query = query.ilike('branch', `${escapeIlike(educationLevel)}::%`)
      } else if (stream) {
        // Match encoded stream or legacy plain branch
        const s = escapeIlike(stream)
        query = query.or(`branch.ilike.%::${s}::%,branch.ilike.%::${s},branch.eq.${stream}`)
      } else if (classYear) {
        query = query.ilike('branch', `%::${escapeIlike(classYear)}`)
      }

      // Legacy semester filter support
      if (semester) query = query.eq('semester', Number(semester))
      if (branch && !educationLevel && !stream) query = query.eq('branch', branch)

      if (sort === 'downloads') {
        query = query.order('downloads', { ascending: false })
      } else if (sort === 'oldest') {
        query = query.order('created_at', { ascending: true })
      } else {
        query = query.order('created_at', { ascending: false })
      }

      const from = page * pageSize
      const to = from + pageSize - 1
      query = query.range(from, to)

      const { data, error: qError } = await query
      if (qError) throw qError

      const list = data || []
      const more = list.length === pageSize
      setHasMore(more)
      setNotes((prev) => (append ? [...prev, ...list] : list))
      return { data: list, hasMore: more }
    } catch (err) {
      setError(err.message)
      if (!append) setNotes([])
      return { data: [], hasMore: false }
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchPlatformStats = useCallback(async () => {
    const [notesRes, profilesRes, downloadsRes] = await Promise.all([
      supabase.from('notes').select('*', { count: 'exact', head: true }).eq('status', 'approved'),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('notes').select('downloads').eq('status', 'approved'),
    ])
    const totalDownloads = (downloadsRes.data || []).reduce((s, n) => s + (n.downloads || 0), 0)
    return {
      notes: notesRes.count || 0,
      students: profilesRes.count || 0,
      downloads: totalDownloads,
    }
  }, [])

  const fetchNoteById = useCallback(async (id) => {
    const { data, error } = await supabase
      .from('notes')
      .select(`
        *,
        profiles!notes_seller_id_fkey ( id, username, full_name, college, branch, bio, avatar_url )
      `)
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  }, [])

  const fetchSellerNotes = useCallback(async (sellerId, excludeId = null) => {
    let query = supabase
      .from('notes')
      .select(`
        id, title, subject, chapter, branch, semester, college, downloads, created_at, seller_id,
        profiles!notes_seller_id_fkey ( id, username )
      `)
      .eq('seller_id', sellerId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(8)

    if (excludeId) query = query.neq('id', excludeId)

    const { data, error } = await query
    if (error) throw error
    return data || []
  }, [])

  const createNote = useCallback(async (noteData) => {
    const { data, error } = await supabase
      .from('notes')
      .insert(noteData)
      .select()
      .single()
    if (error) throw error
    return data
  }, [])

  const deleteNote = useCallback(async (noteId) => {
    const { error } = await supabase.from('notes').delete().eq('id', noteId)
    if (error) throw error
  }, [])

  const incrementDownloads = useCallback(async (noteId) => {
    const { error } = await supabase.rpc('increment_note_downloads', {
      note_uuid: noteId,
    })
    if (error) throw error
  }, [])

  const recordDownload = useCallback(async (noteId, userId) => {
    const { error } = await supabase.from('downloads').insert({
      note_id: noteId,
      user_id: userId,
    })
    if (error) throw error
  }, [])

  const uploadFile = useCallback(async (userId, file, onProgress) => {
    const ext = file.name.split('.').pop()
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

    if (onProgress) onProgress(10)

    const { data, error } = await supabase.storage
      .from('notes-files')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'application/pdf',
      })

    if (onProgress) onProgress(90)
    if (error) throw error
    if (onProgress) onProgress(100)

    return data.path
  }, [])

  const getSignedUrl = useCallback(async (path, expiresIn = 60) => {
    const { data, error } = await supabase.storage
      .from('notes-files')
      .createSignedUrl(path, expiresIn)
    if (error) throw error
    return data.signedUrl
  }, [])

  const removeStorageFiles = useCallback(async (paths) => {
    const filtered = paths.filter(Boolean)
    if (!filtered.length) return
    const { error } = await supabase.storage.from('notes-files').remove(filtered)
    if (error) console.error('storage remove', error)
  }, [])

  return {
    notes,
    loading,
    hasMore,
    error,
    pageSize: DEFAULT_PAGE_SIZE,
    fetchNotes,
    fetchPlatformStats,
    fetchNoteById,
    fetchSellerNotes,
    createNote,
    deleteNote,
    incrementDownloads,
    recordDownload,
    uploadFile,
    getSignedUrl,
    removeStorageFiles,
    setNotes,
  }
}
