/**
 * Manifest-based curriculum data loader.
 *
 * Reads the versioned JSON manifests from content/curriculum/cwit-r23/
 * and provides typed data in the same shape as the DB-backed loaders.
 *
 * This is used as a FALLBACK when the database has no curriculum data yet,
 * so the Learn page is never empty — students see subjects + YouTube
 * resources immediately, even before `npm run curriculum:import-with-resources`
 * has been run.
 *
 * Per the master prompt (§9 Phase 4): "Create a versioned, machine-readable
 * curriculum manifest system. Do not continue expanding the destructive
 * single-semester seed file as one giant source of truth."
 */
import 'server-only'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ManifestResource {
  title: string
  channel: string
  language: string
  role: string // primary_video | alternate_video
  url: string
  playlistId?: string | null
  videoId?: string | null
  description: string
  sourcePdf: string
  sourcePage: number
}

export interface ManifestSubject {
  code: string
  alternateCode: string | null
  name: string
  category: string
  priority: string
  credits: number
  description: string
  coverageFocus: string
  programmeRestriction?: string
  resources: ManifestResource[]
  officialUnits?: Array<{ number: number; title: string }>
  officialTotalMarks?: number
}

export interface ManifestSemester {
  number: number
  name: string
  description: string
  subjects: ManifestSubject[]
}

export interface Manifest {
  institutionCode: string
  schemeCode: string
  schemeName: string
  semesters: ManifestSemester[]
}

// ─── Loader ─────────────────────────────────────────────────────────────────

const MANIFEST_DIR = join(process.cwd(), 'content', 'curriculum', 'cwit-r23')

let cachedManifests: Manifest[] | null = null

function loadManifests(): Manifest[] {
  if (cachedManifests) return cachedManifests
  try {
    const files = readdirSync(MANIFEST_DIR).filter((f) => f.endsWith('.json'))
    cachedManifests = files.map((f) => {
      const raw = readFileSync(join(MANIFEST_DIR, f), 'utf-8')
      const parsed = JSON.parse(raw) as Manifest
      // Normalise: the JSON manifests use `officialSubjectCode` but our
      // ManifestSubject interface expects `code`. Map it so downstream
      // lookups (getSubjectNotes(subject.code) etc.) actually work.
      for (const sem of parsed.semesters ?? []) {
        for (const subj of sem.subjects ?? []) {
          if (!subj.code && (subj as { officialSubjectCode?: string }).officialSubjectCode) {
            subj.code = (subj as { officialSubjectCode?: string }).officialSubjectCode as string
          }
          // Ensure alternateCode is null (not undefined) for type safety.
          if (subj.alternateCode === undefined) subj.alternateCode = null
        }
      }
      return parsed
    })
    return cachedManifests
  } catch {
    return []
  }
}

// ─── Public API ─────────────────────────────────────────────────────────────

type OfficialSemester = {
  programmeCode: string
  semesterNumber: number
  subjects: Array<{
    officialSubjectCode: string
    name: string
    category: string
    credits: number
    assessment?: { totalMarks?: number }
    units?: Array<{ order: number; title: string }>
  }>
}

const officialCache = new Map<string, ManifestSemester>()

export function getManifestSemester(
  programmeCode: string,
  semesterNumber: number,
): ManifestSemester | null {
  const directory = programmeCode === 'DCOMP' ? 'comp' : programmeCode === 'DCIOT' ? 'ciot' : null
  if (!directory || !Number.isInteger(semesterNumber) || semesterNumber < 1 || semesterNumber > 6) return null
  const key = programmeCode + ':' + semesterNumber
  const cached = officialCache.get(key)
  if (cached) return cached
  const candidates = loadManifests().flatMap(manifest => manifest.semesters ?? [])
    .filter(semester => semester.number === semesterNumber)
    .flatMap(semester => semester.subjects)
    .filter(subject => !subject.programmeRestriction || subject.programmeRestriction === programmeCode)
  const official = JSON.parse(readFileSync(join(MANIFEST_DIR, directory, 'semester-' + semesterNumber + '.json'), 'utf-8')) as OfficialSemester
  if (official.programmeCode !== programmeCode || official.semesterNumber !== semesterNumber || !Array.isArray(official.subjects)) {
    throw new Error('Invalid official semester manifest: ' + key)
  }
  const subjects = official.subjects.map(row => {
    const candidate = candidates.find(item => item.code === row.officialSubjectCode || item.alternateCode === row.officialSubjectCode)
    const officialUnits = (row.units ?? []).map(unit => ({ number: unit.order, title: unit.title }))
    return {
      code: row.officialSubjectCode,
      alternateCode: null,
      name: row.name,
      category: row.category,
      priority: candidate?.priority ?? 'normal',
      credits: row.credits,
      description: candidate?.description ?? 'Subject listed in the official CWIT R23 curriculum.',
      coverageFocus: officialUnits.map(unit => unit.title).join(', ') || candidate?.coverageFocus || 'Detailed unit coverage is pending review.',
      resources: candidate?.resources ?? [],
      officialUnits,
      officialTotalMarks: row.assessment?.totalMarks,
    }
  })
  const semester = { number: semesterNumber, name: 'Semester ' + semesterNumber, description: 'Official CWIT R23 subject catalog', subjects }
  officialCache.set(key, semester)
  return semester
}

export function getManifestSubject(
  programmeCode: string,
  semesterNumber: number,
  subjectCode: string,
): ManifestSubject | null {
  return getManifestSemester(programmeCode, semesterNumber)?.subjects.find(subject => subject.code === subjectCode) ?? null
}

export function getManifestSubjectsForSemester(
  programmeCode: string,
  semesterNumber: number,
): ManifestSubject[] {
  return getManifestSemester(programmeCode, semesterNumber)?.subjects ?? []
}

export function getManifestLessonSlug(subject: ManifestSubject): string {
  return subject.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/**
 * Extract YouTube video ID from a YouTube URL.
 * Works with watch?v=, youtu.be/, and playlist URLs.
 */
export function extractYouTubeVideoId(url: string): string | null {
  const watchMatch = url.match(/[?&]v=([\w-]{11})/)
  if (watchMatch) return watchMatch[1]
  const shortMatch = url.match(/youtu\.be\/([\w-]{11})/)
  if (shortMatch) return shortMatch[1]
  return null
}

export function extractYouTubePlaylistId(url: string): string | null {
  const match = url.match(/[?&]list=([\w-]+)/)
  return match ? match[1] : null
}

/**
 * Build a YouTube embed URL from a resource URL.
 * For playlists: https://www.youtube.com/embed/videoseries?list=PLAYLIST_ID
 * For single videos: https://www.youtube.com/embed/VIDEO_ID
 */
export function buildYouTubeEmbedUrl(url: string): string {
  const playlistId = extractYouTubePlaylistId(url)
  const videoId = extractYouTubeVideoId(url)
  if (playlistId) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}&rel=0`
  }
  if (videoId) {
    return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`
  }
  return url
}

/**
 * Build a YouTube thumbnail URL from a resource URL.
 */
export function buildYouTubeThumbnailUrl(url: string): string | null {
  const videoId = extractYouTubeVideoId(url)
  if (videoId) {
    return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
  }
  // For playlists, we can't easily get a thumbnail without the API
  return null
}
