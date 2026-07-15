import { useCallback } from 'react'
import { supabase } from '../supabaseClient'

export function useProfile() {
  const getByUsername = useCallback(async (username) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('username', username.toLowerCase())
      .single()
    if (error) throw error
    return data
  }, [])

  const getById = useCallback(async (id) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single()
    if (error) throw error
    return data
  }, [])

  const updateProfile = useCallback(async (userId, updates) => {
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId)
      .select()
      .single()
    if (error) throw error
    return data
  }, [])

  const getFollowerCount = useCallback(async (userId) => {
    const { count, error } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('following_id', userId)
    if (error) throw error
    return count || 0
  }, [])

  const getFollowingCount = useCallback(async (userId) => {
    const { count, error } = await supabase
      .from('follows')
      .select('*', { count: 'exact', head: true })
      .eq('follower_id', userId)
    if (error) throw error
    return count || 0
  }, [])

  const getFollowers = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('follows')
      .select('id, created_at, profiles!follows_follower_id_fkey ( id, username, full_name, college, branch )')
      .eq('following_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((f) => f.profiles).filter(Boolean)
  }, [])

  const getFollowing = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('follows')
      .select('id, created_at, profiles!follows_following_id_fkey ( id, username, full_name, college, branch )')
      .eq('follower_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data || []).map((f) => f.profiles).filter(Boolean)
  }, [])

  const isFollowing = useCallback(async (followerId, followingId) => {
    if (!followerId || !followingId) return false
    const { data, error } = await supabase
      .from('follows')
      .select('id')
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
      .maybeSingle()
    if (error) throw error
    return !!data
  }, [])

  const follow = useCallback(async (followerId, followingId) => {
    if (followerId === followingId) throw new Error('Cannot follow yourself')
    const { error } = await supabase.from('follows').insert({
      follower_id: followerId,
      following_id: followingId,
    })
    if (error) throw error
  }, [])

  const unfollow = useCallback(async (followerId, followingId) => {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId)
    if (error) throw error
  }, [])

  const getFollowingIds = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId)
    if (error) throw error
    return (data || []).map((r) => r.following_id)
  }, [])

  const getProfileStats = useCallback(async (userId) => {
    const [{ count: notesCount }, { data: notesData }] = await Promise.all([
      supabase
        .from('notes')
        .select('*', { count: 'exact', head: true })
        .eq('seller_id', userId)
        .eq('status', 'approved'),
      supabase
        .from('notes')
        .select('downloads')
        .eq('seller_id', userId),
    ])

    const totalDownloads = (notesData || []).reduce((sum, n) => sum + (n.downloads || 0), 0)
    return {
      notesUploaded: notesCount || 0,
      downloadsReceived: totalDownloads,
    }
  }, [])

  const getUserApprovedNotes = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('notes')
      .select(`
        id, title, subject, chapter, branch, semester, college, downloads, created_at, seller_id,
        profiles!notes_seller_id_fkey ( id, username )
      `)
      .eq('seller_id', userId)
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  }, [])

  const getMyNotes = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('seller_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  }, [])

  const getMyDownloads = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('downloads')
      .select(`
        id, created_at, note_id,
        notes (
          id, title, subject, chapter, branch, semester, college, file_url, downloads, status, seller_id,
          profiles!notes_seller_id_fkey ( id, username )
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data || []
  }, [])

  return {
    getByUsername,
    getById,
    updateProfile,
    getFollowerCount,
    getFollowingCount,
    getFollowers,
    getFollowing,
    isFollowing,
    follow,
    unfollow,
    getFollowingIds,
    getProfileStats,
    getUserApprovedNotes,
    getMyNotes,
    getMyDownloads,
  }
}
