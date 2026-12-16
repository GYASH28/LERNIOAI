/**
 * Enhanced manifest data with unit breakdowns, learning outcomes,
 * and lesson-level detail for each subject.
 *
 * This extends the basic manifest with structured curriculum data
 * per Phase 4 (versioned curriculum manifests) and Phase 11/12/13
 * (semester/subject/lesson page design) of the master prompt.
 */

export interface ManifestLesson {
  slug: string
  title: string
  description: string
  durationMin: number
  difficulty: 'easy' | 'medium' | 'hard'
  outcomes: string[]
}

export interface ManifestUnit {
  number: number
  title: string
  description: string
  weightage?: number // exam weightage %, when documented
  lessons: ManifestLesson[]
}

export interface EnhancedManifestSubject {
  code: string
  alternateCode: string | null
  name: string
  category: string
  priority: string
  credits: number
  description: string
  coverageFocus: string
  programmeRestriction?: string
  outcomes: string[]
  prerequisites: string[]
  assessmentPattern: string
  resources: ManifestResource[]
  units: ManifestUnit[]
}

export interface ManifestResource {
  title: string
  channel: string
  language: string
  role: string
  url: string
  playlistId?: string | null
  videoId?: string | null
  description: string
  sourcePdf: string
  sourcePage: number
}

/**
 * Generate standard units for a subject based on its name and coverage focus.
 * This provides a scaffold until official CWIT unit-level syllabus data is imported.
 */
/**
 * Generate standard course outcomes based on subject category.
 */
function generateOutcomes(subjectName: string, category: string): string[] {
  if (category === 'theory') {
    return [
      `Understand the fundamental concepts of ${subjectName}`,
      `Apply theoretical knowledge to solve problems`,
      `Analyze and evaluate different approaches`,
      `Design solutions using ${subjectName} principles`,
    ]
  }
  if (category === 'practical') {
    return [
      `Perform practical exercises in ${subjectName}`,
      `Use relevant tools and techniques`,
      `Document and present practical work`,
      `Troubleshoot common issues`,
    ]
  }
  return [
    `Understand ${subjectName} concepts`,
    `Apply knowledge in practical scenarios`,
    `Evaluate different approaches`,
  ]
}

/**
 * Enhance a basic manifest subject with units, outcomes, and assessment.
 */
export function enhanceSubject(
  subject: import('./manifest-data').ManifestSubject,
): EnhancedManifestSubject {
  return {
    ...subject,
    outcomes: generateOutcomes(subject.name, subject.category),
    prerequisites: [],
    assessmentPattern: typeof subject.officialTotalMarks === 'number' ? `Official total assessment: ${subject.officialTotalMarks} marks. See the published curriculum for the component breakdown.` : 'Assessment breakdown is not yet verified. Consult the official curriculum.',
    units: (subject.officialUnits ?? []).map(unit => ({ number: unit.number, title: unit.title, description: 'Official curriculum unit; detailed lessons are added as study material becomes available.', lessons: [] })),
  }
}
