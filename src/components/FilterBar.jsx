import { useState, useEffect, useRef, useMemo } from 'react'
import {
  EDUCATION_LEVELS,
  getStreamsForLevel,
  getClassYearsForLevel,
  shouldShowClassYear,
  emptyFilters,
  countActiveFilters,
  countMoreFilters,
  getActiveFilterPills,
} from '../lib/categories'

const inputClass = 'ns-input'

function useDebouncedField(value, onCommit, delay = 300) {
  const [local, setLocal] = useState(value || '')
  const onCommitRef = useRef(onCommit)
  onCommitRef.current = onCommit

  useEffect(() => {
    setLocal(value || '')
  }, [value])

  useEffect(() => {
    const t = setTimeout(() => {
      if (local !== (value || '')) onCommitRef.current(local)
    }, delay)
    return () => clearTimeout(t)
  }, [local, value, delay])

  return [local, setLocal]
}

export default function FilterBar({ filters, onChange }) {
  const f = { ...emptyFilters(), ...filters }
  const [moreOpen, setMoreOpen] = useState(false)

  const commit = (patch) => onChange({ ...f, ...patch })

  const [searchLocal, setSearchLocal] = useDebouncedField(f.search, (v) => commit({ search: v }))
  const [subjectLocal, setSubjectLocal] = useDebouncedField(f.subject, (v) => commit({ subject: v }))
  const [chapterLocal, setChapterLocal] = useDebouncedField(f.chapter, (v) => commit({ chapter: v }))
  const [uniLocal, setUniLocal] = useDebouncedField(f.university, (v) => commit({ university: v }))
  const [collegeLocal, setCollegeLocal] = useDebouncedField(f.college, (v) => commit({ college: v }))

  const streams = useMemo(() => getStreamsForLevel(f.educationLevel), [f.educationLevel])
  const classYears = useMemo(() => getClassYearsForLevel(f.educationLevel), [f.educationLevel])
  const showClassYear = shouldShowClassYear(f.educationLevel)

  const activeCount = countActiveFilters(f)
  const moreCount = countMoreFilters(f)
  const pills = getActiveFilterPills(f)

  const onLevelChange = (level) => {
    commit({
      educationLevel: level,
      stream: '',
      classYear: '',
    })
  }

  const removePill = (key) => {
    if (key === 'sort') commit({ sort: 'latest' })
    else if (key === 'educationLevel') commit({ educationLevel: '', stream: '', classYear: '' })
    else commit({ [key]: '' })
  }

  const clearAll = () => onChange(emptyFilters())

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row gap-3 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <input
              type="search"
              placeholder="Search notes by title…"
              value={searchLocal}
              onChange={(e) => setSearchLocal(e.target.value)}
              className={inputClass}
            />
          </div>

          <select
            value={f.educationLevel}
            onChange={(e) => onLevelChange(e.target.value)}
            className={`${inputClass} lg:w-52`}
          >
            <option value="">All Levels</option>
            {EDUCATION_LEVELS.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>

          <select
            value={f.stream}
            onChange={(e) => commit({ stream: e.target.value })}
            className={`${inputClass} lg:w-52`}
          >
            <option value="">
              {f.educationLevel === 'Competitive Exams' ? 'All' : 'All Streams'}
            </option>
            {streams.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {showClassYear && (
            <select
              value={f.classYear}
              onChange={(e) => commit({ classYear: e.target.value })}
              className={`${inputClass} lg:w-40`}
            >
              <option value="">
                {f.educationLevel === 'Undergraduate' || f.educationLevel === 'Postgraduate'
                  ? 'All Years'
                  : 'All Classes'}
              </option>
              {classYears.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="flex-1 min-w-[140px]">
            <input
              type="search"
              placeholder="Search subject..."
              value={subjectLocal}
              onChange={(e) => setSubjectLocal(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex-1 min-w-[140px]">
            <input
              type="search"
              placeholder="Search chapter..."
              value={chapterLocal}
              onChange={(e) => setChapterLocal(e.target.value)}
              className={inputClass}
            />
          </div>

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="ns-btn-press inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-border text-sm font-semibold text-text-primary hover:bg-surface transition-all"
          >
            More Filters
            {moreCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full text-[11px] font-bold text-white bg-primary">
                {moreCount}
              </span>
            )}
            <svg
              className={`w-4 h-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="ns-btn-press px-4 py-2.5 rounded-lg text-sm font-semibold text-primary hover:bg-primary-50 dark:hover:bg-primary/10 transition-colors"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </div>

      <div
        className={`overflow-hidden transition-all duration-300 ease-out ${
          moreOpen ? 'max-h-48 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="pt-1 flex flex-col sm:flex-row gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <input
              type="search"
              placeholder="e.g. CBSE, ICSE, VTU, Mumbai University..."
              value={uniLocal}
              onChange={(e) => setUniLocal(e.target.value)}
              className={inputClass}
              aria-label="University / Board"
            />
          </div>
          <div className="flex-1 min-w-[200px]">
            <input
              type="search"
              placeholder="e.g. IIT Bombay, DPS, St. Xavier's..."
              value={collegeLocal}
              onChange={(e) => setCollegeLocal(e.target.value)}
              className={inputClass}
              aria-label="College / School"
            />
          </div>
          <select
            value={f.sort}
            onChange={(e) => commit({ sort: e.target.value })}
            className={`${inputClass} sm:w-44`}
          >
            <option value="latest">Latest</option>
            <option value="downloads">Most Downloaded</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      {pills.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {pills.map((p) => (
            <button
              key={p.key + p.label}
              type="button"
              onClick={() => removePill(p.key)}
              className="filter-pill inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full text-xs font-medium bg-primary-50 text-primary-700 dark:bg-primary/20 dark:text-primary border border-primary/20 hover:bg-primary-100 transition-all"
            >
              <span className="max-w-[180px] truncate">{p.label}</span>
              <span className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-primary/20" aria-hidden>
                ×
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
