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
import { programmeTerms } from './programme-courses'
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
  totalMarks?: number
  verifiedOutcomes?: string[]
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

export function getManifestSemester(
  programmeCode: string,
  semesterNumber: number,
): ManifestSemester | null {
  const term = programmeTerms().find(t => t.programmeCode === programmeCode && t.semesterNumber === semesterNumber)
  if (!term) return null
  // Combined guides supply resources only. They mix departments and can list a course in the wrong term.
  const guides = loadManifests().flatMap(m => m.semesters.flatMap(s => s.subjects))
  const subjects = term.subjects.map(item => {
    const code = item.officialSubjectCode
    const guide = guides.find(s => s.code === code || s.alternateCode === code)
    return {
      code, name: item.name, credits: item.credits, alternateCode: null,
      totalMarks: item.assessment.totalMarks,
      verifiedOutcomes: item.outcomes.filter(o => o.verificationStatus === 'content_verified').map(o => o.text),
      category: guide?.category ?? item.category,
      priority: guide?.priority ?? 'normal',
      description: guide?.description ?? '',
      coverageFocus: guide?.coverageFocus ?? '',
      resources: guide?.resources ?? [],
    }
  })
  return { number: semesterNumber, name: 'Semester ' + semesterNumber, description: '', subjects }
}

// Analytics may refer to a course by the older name recorded in the combined guides.
// Resolve names only inside the student's programme. Direct course codes can cross programmes.
export function resolvePracticeCode(query: string, programmeCode: string) {
  const target = query.trim().toUpperCase()
  if (!target) return
  const terms = programmeTerms()
  if (terms.some(t => t.subjects.some(s => s.officialSubjectCode === target))) return target
  const courses = terms.filter(t => t.programmeCode === programmeCode).flatMap(t => t.subjects)
  const current = courses.filter(s => s.name.toUpperCase() === target)
  if (current.length) return current.length === 1 ? current[0].officialSubjectCode : undefined
  const aliases = loadManifests().flatMap(m => m.semesters.flatMap(t => t.subjects))
    .filter(s => s.name.toUpperCase() === target)
    .flatMap(s => [s.code, s.alternateCode])
  const matches = courses.filter(s => aliases.includes(s.officialSubjectCode))
  return matches.length === 1 ? matches[0].officialSubjectCode : undefined
}

export function getManifestSubject(
  programmeCode: string,
  semesterNumber: number,
  subjectCode: string,
): ManifestSubject | null {
  const sem = getManifestSemester(programmeCode, semesterNumber)
  if (!sem) return null
  return sem.subjects.find(s => s.code === subjectCode) ?? null
}

export function getManifestSubjectsForSemester(
  programmeCode: string,
  semesterNumber: number,
): ManifestSubject[] {
  const sem = getManifestSemester(programmeCode, semesterNumber)
  return sem?.subjects ?? []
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
