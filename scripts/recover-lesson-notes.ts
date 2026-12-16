/**
 * Recover repository notes into existing R23 units.
 * Default: read-only dry run. --write explicitly stages draft records.
 * Never creates a syllabus unit, changes a published lesson, or marks a draft verified.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { db } from '../src/lib/db'

type Notes = {
  subjectCode: string
  units: Array<{ number: number; title: string; lessons: Array<{
    slug: string; title: string; overview: string; durationMin?: number; difficulty?: string
    keyConcepts?: string[]; formulas?: string[]; commonMistakes?: string[]; examTips?: string[]
    revisionSummary?: string; flashcards?: unknown[]
    practiceQuestions?: Array<{ question: string }>
    workedExamples?: Array<{ title: string; problem: string; solution: string; explanation?: string }>
  }> }>
}
const write = process.argv.includes('--write')
const folder = join(process.cwd(), 'content', 'lesson-notes')
const digest = (text: string) => createHash('md5').update(text).digest('hex')
const norm = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
async function main() {
  const units = await db.unit.findMany({
    where: { archivedAt: null, subject: { archivedAt: null, scheme: { code: 'R23', status: 'published', archivedAt: null } } },
    select: { id: true, number: true, title: true, subject: { select: { code: true } } },
  })
  const stats = { files: 0, matched: 0, unmatched: 0, existing: 0, created: 0 }
  for (const file of readdirSync(folder).filter(f => f.endsWith('.json')).sort()) {
    const raw = readFileSync(join(folder, file), 'utf8')
    const notes = JSON.parse(raw) as Notes
    stats.files++
    for (const unit of notes.units ?? []) {
      // Intentionally do not use fuzzy course-code aliases or unit numbers alone.
      const matches = units.filter(row => row.subject.code === notes.subjectCode.toUpperCase() && row.number === unit.number && norm(row.title) === norm(unit.title))
      if (matches.length !== 1) {
        stats.unmatched += unit.lessons?.length ?? 0
        console.warn('[manual mapping required]', notes.subjectCode, unit.number, unit.title)
        continue
      }
      for (const [index, lesson] of (unit.lessons ?? []).entries()) {
        if (!lesson.slug || !lesson.title || !lesson.overview) continue
        const uid = matches[0].id
        const suffix = digest(uid + ':' + lesson.slug)
        const topicId = 'recovery-topic-' + suffix
        const lessonId = 'recovery-lesson-' + suffix
        stats.matched++
        if (await db.lesson.findUnique({ where: { id: lessonId }, select: { id: true } })) {
          stats.existing++
          continue
        }
        if (!write) continue
        const provenance = JSON.stringify({ source: 'content/lesson-notes/' + file, sha256: createHash('sha256').update(raw).digest('hex'), lessonSlug: lesson.slug, review: 'pending_academic_review' })
        await db.$transaction(async tx => {
          const topic = await tx.topic.findUnique({ where: { unitId_slug: { unitId: uid, slug: lesson.slug } }, select: { id: true } })
          if (topic && topic.id !== topicId) throw new Error('Existing unrelated topic; review collision manually: ' + lesson.slug)
          await tx.topic.upsert({
            where: { id: topicId }, update: {},
            create: { id: topicId, unitId: uid, slug: lesson.slug, title: lesson.title, description: lesson.overview, difficulty: ['easy','medium','hard'].includes(lesson.difficulty ?? '') ? lesson.difficulty : 'medium', status: 'active', reviewStatus: 'draft', sourceEvidence: provenance },
          })
          await tx.lesson.upsert({
            where: { id: lessonId }, update: {},
            create: {
              id: lessonId, topicId, title: lesson.title, order: index + 1,
              durationMin: Math.max(1, Math.min(120, Math.round(Number(lesson.durationMin) || 15))),
              status: 'draft', sourceCompleteness: 'repository_notes_pending_review', changeSummary: provenance,
              learnContent: JSON.stringify({ definition: lesson.overview, coreConcepts: (lesson.keyConcepts ?? []).map(text => ({ title: text.split(':')[0], explanation: text })), commonErrors: lesson.commonMistakes ?? [], examPoints: lesson.examTips ?? [], summary: lesson.revisionSummary ?? lesson.overview, examples: (lesson.workedExamples ?? []).map(x => ({ title: x.title, content: [x.problem,x.solution,x.explanation].filter(Boolean).join('\n') })) }),
              reviseContent: JSON.stringify({ shortNotes: lesson.keyConcepts ?? [], flashcards: lesson.flashcards ?? [], formulas: (lesson.formulas ?? []).map(text => ({ name: text, formula: text, use: '' })) }),
              practiseContent: JSON.stringify({ easyQuestions: (lesson.practiceQuestions ?? []).map(x => x.question), guidedExamples: (lesson.workedExamples ?? []).map(x => ({ question: x.problem, solution: x.solution })) }),
            },
          })
        })
        stats.created++
      }
    }
  }
  console.log(JSON.stringify({ mode: write ? 'draft-import' : 'dry-run', ...stats }, null, 2))
}
main().catch(error => { console.error(error); process.exitCode = 1 }).finally(() => db.$disconnect())
