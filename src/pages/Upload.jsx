import { useState, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useNotes } from '../hooks/useNotes'
import { useToast } from '../context/ToastContext'
import {
  EDUCATION_LEVELS,
  getStreamsForLevel,
  getClassYearsForLevel,
  shouldShowClassYear,
  encodeBranch,
  classYearToSemester,
  LEVEL_SHORT,
} from '../lib/categories'
import LoadingSpinner from '../components/LoadingSpinner'
import { getAvatarColor } from '../utils/helpers'

const inputClass = 'ns-input'

export default function Upload() {
  const { user, profile } = useAuth()
  const { createNote, uploadFile } = useNotes()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const dropRef = useRef(null)

  const [form, setForm] = useState({
    title: '',
    subject: '',
    chapter: '',
    educationLevel: '',
    stream: '',
    streamOther: '',
    classYear: '',
    classYearOther: '',
    college: profile?.college || '',
    university: '',
    description: '',
  })
  const [fullPdf, setFullPdf] = useState(null)
  const [previewPdf, setPreviewPdf] = useState(null)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const streams = getStreamsForLevel(form.educationLevel)
  const classYears = getClassYearsForLevel(form.educationLevel)
  const showClass = shouldShowClassYear(form.educationLevel)
  const streamNeedsOther =
    form.stream === 'Other' ||
    form.stream === 'Other UG' ||
    form.stream === 'Other PG' ||
    form.stream === 'Other Competitive'
  const levelNeedsOther = form.educationLevel === 'Other'

  const completion = useMemo(() => {
    const checks = [
      form.title.trim(),
      form.subject.trim(),
      form.educationLevel,
      form.stream || levelNeedsOther,
      !showClass || form.classYear,
      form.college.trim(),
      fullPdf,
    ]
    const done = checks.filter(Boolean).length
    return Math.round((done / checks.length) * 100)
  }, [form, fullPdf, showClass, levelNeedsOther])

  const validatePdf = (file, maxMb) => {
    if (!file) return 'PDF file is required'
    if (file.type !== 'application/pdf') return 'Only PDF files are allowed'
    if (file.size > maxMb * 1024 * 1024) return `File must be under ${maxMb}MB`
    return null
  }

  const setPdfFromFile = (file) => {
    if (!file) return
    const err = validatePdf(file, 50)
    if (err) {
      showToast(err, 'error')
      return
    }
    setFullPdf(file)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const streamVal = streamNeedsOther ? form.streamOther.trim() || form.stream : form.stream
    if (
      !form.title.trim() ||
      !form.subject.trim() ||
      !form.educationLevel ||
      !streamVal ||
      !form.college.trim() ||
      (showClass && !form.classYear)
    ) {
      showToast('Please fill in all required fields', 'error')
      return
    }
    const fullErr = validatePdf(fullPdf, 50)
    if (fullErr) {
      showToast(fullErr, 'error')
      return
    }
    if (previewPdf) {
      const prevErr = validatePdf(previewPdf, 5)
      if (prevErr) {
        showToast(`Preview: ${prevErr}`, 'error')
        return
      }
    }

    setUploading(true)
    setProgress(0)

    try {
      const filePath = await uploadFile(user.id, fullPdf, (p) => setProgress(Math.min(p * 0.6, 60)))
      let previewPath = null
      if (previewPdf) {
        setProgress(65)
        previewPath = await uploadFile(user.id, previewPdf, (p) =>
          setProgress(65 + Math.min(p * 0.25, 25))
        )
      }
      setProgress(95)

      const classVal =
        form.classYear === 'Other' ? form.classYearOther.trim() || form.classYear : form.classYear
      const branchEncoded = encodeBranch({
        level: form.educationLevel,
        stream: streamVal,
        classYear: classVal,
      })
      const semester = classYearToSemester(classVal)

      await createNote({
        seller_id: user.id,
        title: form.title.trim(),
        subject: form.subject.trim(),
        chapter: form.chapter.trim() || null,
        branch: branchEncoded,
        semester,
        college: form.college.trim(),
        university: form.university.trim() || null,
        description: form.description.trim() || null,
        file_url: filePath,
        preview_url: previewPath,
        status: 'pending',
      })

      setProgress(100)
      setSuccess(true)
      showToast(
        'Notes submitted! They will appear on NoteStack once reviewed and approved.',
        'success'
      )
      setTimeout(() => navigate('/my-notes'), 1400)
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error')
      setUploading(false)
    }
  }

  const previewColor = getAvatarColor(form.subject || 'N')
  const levelShort = form.educationLevel ? LEVEL_SHORT[form.educationLevel] : null

  if (success) {
    return (
      <div className="page-enter max-w-lg mx-auto px-4 py-20 text-center">
        <div className="w-20 h-20 mx-auto rounded-full ns-gradient-bg flex items-center justify-center animate-heart mb-6">
          <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="font-display font-extrabold text-2xl m-0">Submitted!</h1>
        <p className="text-text-secondary mt-2">Your notes are pending review.</p>
        <div className="ns-card mt-8 p-4 text-left">
          <p className="font-bold m-0">{form.title || 'Untitled'}</p>
          <p className="text-sm text-text-secondary mt-1 m-0">{form.subject}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page-enter max-w-6xl mx-auto px-4 py-8 pb-24 md:pb-10">
      <div className="mb-6">
        <h1 className="font-display font-extrabold text-[28px] m-0 mb-2">Upload Notes</h1>
        <p className="text-text-secondary text-sm m-0 mb-4">
          Share your notes with fellow students. Submissions are reviewed before going live.
        </p>
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full bg-surface overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${completion}%`, background: 'var(--gradient-primary)' }}
            />
          </div>
          <span className="text-xs font-semibold text-text-secondary tabular-nums w-10">
            {completion}%
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-8">
        <form onSubmit={handleSubmit} className="lg:col-span-3 space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-1.5">Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              className={inputClass}
              placeholder="e.g. Thermodynamics Unit 1–3 Notes"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Education Level *</label>
            <select
              required
              value={form.educationLevel}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  educationLevel: e.target.value,
                  stream: '',
                  streamOther: '',
                  classYear: '',
                }))
              }
              className={inputClass}
            >
              <option value="">Select level</option>
              {EDUCATION_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {form.educationLevel && (
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                {form.educationLevel === 'Competitive Exams' ? 'Exam *' : 'Stream *'}
              </label>
              <select
                required
                value={form.stream}
                onChange={(e) => update('stream', e.target.value)}
                className={inputClass}
              >
                <option value="">Select…</option>
                {streams.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
                {!streams.includes('Other') &&
                  !streams.some((s) => s.startsWith('Other')) && (
                    <option value="Other">Other</option>
                  )}
              </select>
              {streamNeedsOther && (
                <input
                  type="text"
                  required
                  value={form.streamOther}
                  onChange={(e) => update('streamOther', e.target.value)}
                  className={`${inputClass} mt-2`}
                  placeholder="Specify stream / exam"
                />
              )}
            </div>
          )}

          {showClass && (
            <div>
              <label className="block text-sm font-semibold mb-1.5">
                {form.educationLevel === 'Undergraduate' || form.educationLevel === 'Postgraduate'
                  ? 'Year *'
                  : 'Class *'}
              </label>
              <select
                required
                value={form.classYear}
                onChange={(e) => update('classYear', e.target.value)}
                className={inputClass}
              >
                <option value="">Select…</option>
                {classYears.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Other">Other</option>
              </select>
              {form.classYear === 'Other' && (
                <input
                  type="text"
                  required
                  value={form.classYearOther}
                  onChange={(e) => update('classYearOther', e.target.value)}
                  className={`${inputClass} mt-2`}
                  placeholder="Specify class / year"
                />
              )}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Subject *</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => update('subject', e.target.value)}
                className={inputClass}
                placeholder="e.g. Physics"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">Chapter</label>
              <input
                type="text"
                value={form.chapter}
                onChange={(e) => update('chapter', e.target.value)}
                className={inputClass}
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1.5">College / School *</label>
              <input
                type="text"
                required
                value={form.college}
                onChange={(e) => update('college', e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">University / Board</label>
              <input
                type="text"
                value={form.university}
                onChange={(e) => update('university', e.target.value)}
                className={inputClass}
                placeholder="e.g. CBSE, VTU"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">
              Description{' '}
              <span className="text-text-secondary font-normal">({form.description.length}/500)</span>
            </label>
            <textarea
              value={form.description}
              maxLength={500}
              rows={3}
              onChange={(e) => update('description', e.target.value)}
              className={inputClass}
              placeholder="Optional description"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Full Notes PDF *</label>
            <div
              ref={dropRef}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                setPdfFromFile(e.dataTransfer.files?.[0])
              }}
              className={`relative rounded-xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
                dragOver
                  ? 'border-primary bg-primary-50 dark:bg-primary/10'
                  : 'border-border hover:border-primary/50 hover:bg-surface/50'
              }`}
              onClick={() => dropRef.current?.querySelector('input')?.click()}
            >
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => setPdfFromFile(e.target.files?.[0])}
              />
              <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-primary-50 dark:bg-primary/20 flex items-center justify-center text-primary">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <p className="text-sm font-medium m-0">
                {fullPdf ? fullPdf.name : 'Drag PDF here or click to browse'}
              </p>
              <p className="text-xs text-text-secondary mt-1 m-0">PDF only, max 50MB</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">Preview PDF</label>
            <p className="text-xs text-text-secondary mb-2">
              Upload first 2 pages as preview — helps more people discover your notes
            </p>
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPreviewPdf(e.target.files?.[0] || null)}
              className="w-full text-sm text-text-secondary file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:bg-primary-50 file:text-primary file:font-semibold file:cursor-pointer dark:file:bg-primary/20"
            />
          </div>

          {uploading && (
            <div>
              <div className="flex justify-between text-xs text-text-secondary mb-1.5">
                <span>Uploading…</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-surface overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress}%`, background: 'var(--gradient-primary)' }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="ns-btn-press w-full py-3 rounded-full text-white font-semibold ns-gradient-bg hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {uploading && <LoadingSpinner size="sm" />}
            {uploading ? 'Submitting…' : 'Submit Notes'}
          </button>
        </form>

        {/* Live preview */}
        <aside className="lg:col-span-2 hidden lg:block">
          <div className="sticky top-20">
            <p className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-3">
              Live preview
            </p>
            <div className="ns-card p-4">
              <div className="flex gap-3 relative z-[1]">
                <div
                  className="w-14 h-16 rounded-lg flex flex-col items-center justify-center text-white shrink-0"
                  style={{ background: `linear-gradient(145deg, ${previewColor}, ${previewColor}cc)` }}
                >
                  <span className="font-display font-extrabold text-xl">
                    {(form.subject || 'N').charAt(0).toUpperCase()}
                  </span>
                  <span className="text-[10px] font-bold mt-1">PDF</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-1 mb-1.5">
                    {form.subject && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary-50 text-primary-700 dark:bg-primary/20 dark:text-primary">
                        {form.subject}
                      </span>
                    )}
                    {levelShort && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-surface border border-border text-text-secondary">
                        {levelShort}
                      </span>
                    )}
                  </div>
                  <p className="font-display font-bold text-sm m-0 line-clamp-2">
                    {form.title || 'Your note title'}
                  </p>
                  <p className="text-xs text-text-secondary mt-1 m-0 truncate">
                    {[form.stream || form.streamOther, form.classYear, form.chapter]
                      .filter(Boolean)
                      .join(' • ') || 'Stream • Class • Chapter'}
                  </p>
                  <p className="text-xs text-text-secondary mt-2 m-0">
                    @{profile?.username || 'you'}
                    {form.college ? ` • ${form.college}` : ''}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
