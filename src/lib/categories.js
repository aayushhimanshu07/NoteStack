/** Education / stream / class-year taxonomy for NoteStack filters & upload.
 * Stored in notes.branch as: Level::Stream::ClassOrYear
 * (semester kept in sync when a 1–8 numeric class/year fits the DB check)
 */

export const EDUCATION_LEVELS = [
  { value: 'School', label: 'School (Class 1-8)' },
  { value: 'Secondary', label: 'Secondary (Class 9-10)' },
  { value: 'Senior Secondary', label: 'Senior Secondary (Class 11-12)' },
  { value: 'Undergraduate', label: 'Undergraduate (UG)' },
  { value: 'Postgraduate', label: 'Postgraduate (PG)' },
  { value: 'Competitive Exams', label: 'Competitive Exams' },
  { value: 'Other', label: 'Other' },
]

export const STREAMS_BY_LEVEL = {
  School: ['General (no stream)'],
  Secondary: ['General (no stream)'],
  'Senior Secondary': [
    'Science (PCM)',
    'Science (PCB)',
    'Science (PCMB)',
    'Commerce',
    'Arts / Humanities',
    'Vocational',
  ],
  Undergraduate: [
    'Engineering & Technology',
    'Medical & Health Sciences',
    'Commerce & Business (BBA, BCom)',
    'Arts & Humanities (BA)',
    'Science (BSc)',
    'Law (LLB)',
    'Architecture',
    'Design',
    'Computer Applications (BCA)',
    'Education (BEd)',
    'Agriculture',
    'Hotel Management',
    'Pharmacy',
    'Nursing',
    'Other UG',
  ],
  Postgraduate: [
    'Engineering (MTech, ME)',
    'Management (MBA, PGDM)',
    'Science (MSc)',
    'Arts & Humanities (MA)',
    'Commerce (MCom)',
    'Law (LLM)',
    'Computer Applications (MCA)',
    'Medical (MD, MS)',
    'Education (MEd)',
    'Other PG',
  ],
  'Competitive Exams': [
    'JEE Main & Advanced',
    'NEET',
    'UPSC Civil Services',
    'SSC CGL / CHSL / MTS',
    'IBPS / SBI (Banking)',
    'CAT / MBA Entrance',
    'GATE',
    'CUET',
    'NDA / CDS',
    'RRB (Railway)',
    'State PSC',
    'CLAT (Law)',
    'NATA (Architecture)',
    'CA / CMA / CS',
    'Other Competitive',
  ],
  Other: ['General'],
}

export const ALL_STREAMS = [
  ...new Set(
    Object.values(STREAMS_BY_LEVEL).flat()
  ),
]

export const CLASS_YEAR_BY_LEVEL = {
  School: [
    'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8',
  ],
  Secondary: ['Class 9', 'Class 10'],
  'Senior Secondary': ['Class 11', 'Class 12'],
  Undergraduate: [
    '1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year',
  ],
  Postgraduate: ['1st Year', '2nd Year'],
  'Competitive Exams': [],
  Other: [],
}

export const LEVEL_SHORT = {
  School: 'School',
  Secondary: 'Secondary',
  'Senior Secondary': '11-12',
  Undergraduate: 'UG',
  Postgraduate: 'PG',
  'Competitive Exams': 'Exam',
  Other: 'Other',
}

const SEP = '::'

export function getStreamsForLevel(level) {
  if (!level) return ALL_STREAMS
  return STREAMS_BY_LEVEL[level] || ALL_STREAMS
}

export function getClassYearsForLevel(level) {
  if (!level) return []
  return CLASS_YEAR_BY_LEVEL[level] || []
}

export function shouldShowClassYear(level) {
  return getClassYearsForLevel(level).length > 0
}

/** Encode taxonomy into notes.branch */
export function encodeBranch({ level, stream, classYear, streamOther, classYearOther }) {
  const streamVal =
    stream === 'Other' || stream?.startsWith('Other')
      ? (streamOther?.trim() || stream)
      : stream
  const classVal =
    classYear === 'Other' ? (classYearOther?.trim() || classYear) : classYear

  const parts = [level || 'Other', streamVal || 'General']
  if (classVal) parts.push(classVal)
  return parts.join(SEP)
}

/** Decode notes.branch → { level, stream, classYear, legacy } */
export function decodeBranch(branch) {
  if (!branch) {
    return { level: '', stream: '', classYear: '', legacy: true }
  }
  if (!branch.includes(SEP)) {
    return { level: '', stream: branch, classYear: '', legacy: true }
  }
  const [level = '', stream = '', classYear = ''] = branch.split(SEP)
  return { level, stream, classYear, legacy: false }
}

/** Map class/year label → semester int 1–8 when possible (DB constraint) */
export function classYearToSemester(classYear) {
  if (!classYear) return null
  const m = classYear.match(/Class\s+(\d+)/i)
  if (m) {
    const n = Number(m[1])
    return n >= 1 && n <= 8 ? n : null
  }
  const yearMap = {
    '1st Year': 1,
    '2nd Year': 2,
    '3rd Year': 3,
    '4th Year': 4,
    '5th Year': 5,
  }
  return yearMap[classYear] ?? null
}

export function emptyFilters() {
  return {
    search: '',
    educationLevel: '',
    stream: '',
    classYear: '',
    subject: '',
    chapter: '',
    university: '',
    college: '',
    sort: 'latest',
  }
}

export function countActiveFilters(filters) {
  if (!filters) return 0
  let n = 0
  if (filters.search?.trim()) n++
  if (filters.educationLevel) n++
  if (filters.stream) n++
  if (filters.classYear) n++
  if (filters.subject?.trim()) n++
  if (filters.chapter?.trim()) n++
  if (filters.university?.trim()) n++
  if (filters.college?.trim()) n++
  if (filters.sort && filters.sort !== 'latest') n++
  return n
}

export function countMoreFilters(filters) {
  if (!filters) return 0
  let n = 0
  if (filters.university?.trim()) n++
  if (filters.college?.trim()) n++
  if (filters.sort && filters.sort !== 'latest') n++
  return n
}

export function getActiveFilterPills(filters) {
  const pills = []
  if (!filters) return pills
  if (filters.educationLevel) {
    const lvl = EDUCATION_LEVELS.find((l) => l.value === filters.educationLevel)
    pills.push({ key: 'educationLevel', label: lvl?.label || filters.educationLevel })
  }
  if (filters.stream) pills.push({ key: 'stream', label: filters.stream })
  if (filters.classYear) pills.push({ key: 'classYear', label: filters.classYear })
  if (filters.subject?.trim()) pills.push({ key: 'subject', label: `Subject: ${filters.subject}` })
  if (filters.chapter?.trim()) pills.push({ key: 'chapter', label: `Chapter: ${filters.chapter}` })
  if (filters.university?.trim()) pills.push({ key: 'university', label: filters.university })
  if (filters.college?.trim()) pills.push({ key: 'college', label: filters.college })
  if (filters.search?.trim()) pills.push({ key: 'search', label: `"${filters.search}"` })
  if (filters.sort === 'downloads') pills.push({ key: 'sort', label: 'Most Downloaded' })
  if (filters.sort === 'oldest') pills.push({ key: 'sort', label: 'Oldest' })
  return pills
}

/** Cover gradient from username hash */
export function usernameGradient(username = '') {
  let hash = 0
  for (let i = 0; i < username.length; i++) {
    hash = username.charCodeAt(i) + ((hash << 5) - hash)
  }
  const h1 = Math.abs(hash) % 360
  const h2 = (h1 + 40) % 360
  return `linear-gradient(135deg, hsl(${h1}, 70%, 55%) 0%, hsl(${h2}, 65%, 45%) 100%)`
}
