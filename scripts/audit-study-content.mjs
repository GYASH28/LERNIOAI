#!/usr/bin/env node
// Usage: node scripts/audit-study-content.mjs [--json] [--notes-dir DIRECTORY]
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const curriculum = 'content/curriculum/cwit-r23'
const resources = 'content/resources'
const args = process.argv.slice(2)
const notesFlag = args.indexOf('--notes-dir')
const notesDirectory = notesFlag === -1 ? 'content/lesson-notes' : args[notesFlag + 1]
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const jsonFiles = directory => readdirSync(directory).filter(name => name.endsWith('.json')).sort().map(name => join(directory, name))
const unique = items => [...new Set(items)]
const normalize = (text = '') => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim()
const words = (text = '') => text.match(/[\p{L}\p{N}]+/gu) ?? []
const notes = new Map()
const errors = []
for (const file of jsonFiles(notesDirectory)) {
  const doc = read(file)
  if (notes.has(doc.subjectCode)) errors.push('Duplicate note document for ' + doc.subjectCode)
  notes.set(doc.subjectCode, doc)
}

const aliases = read(join(curriculum, 'supplemental/lesson-note-aliases.json'))
const localAssignments = read(join(resources, 'study-video-lessons.json'))
const guideRecords = read(join(resources, 'youtube-candidates/cwit-r23-youtube-candidates.json'))
const metadata = new Map(read(join(resources, 'youtube-candidates/cwit-r23-youtube-candidates.metadata.json')).candidates.map(item => [item.id, item]))
const triage = new Map(read(join(resources, 'youtube-candidates/cwit-r23-direct-video-triage.json')).candidates.map(item => [item.id, item]))
const examples = read('src/components/learning/examples.json')
const publishedDir = join(resources, 'youtube-reviewed')
const approved = existsSync(publishedDir) ? jsonFiles(publishedDir).flatMap(file => {
  const data = read(file)
  return Array.isArray(data) ? data : data.mappings ?? []
}).filter(item => item.publicationStatus === 'approved' && item.verificationStatus === 'reviewed') : []
const approvedFor = (subjectCode, unitNumber, lesson) => approved.some(item =>
  item.subjectCode === subjectCode && item.unitNumber === unitNumber &&
  item.lessonSlug === lesson.slug && /^[A-Za-z0-9_-]{11}$/.test(item.youtubeVideoId),
)
const notesFor = code => notes.get(code) ?? notes.get(aliases[code]?.sourceCode)
const candidates = guideRecords.candidates.map(item => {
  const suggested = triage.get(item.id)
  if (suggested?.status === 'candidate') {
    const unit = notesFor(suggested.subjectCode)?.units.find(unit => unit.number === suggested.unitNumber)
    if (!item.officialSubjectCodes.includes(suggested.subjectCode) || !unit?.lessons.some(lesson => lesson.slug === suggested.lessonSlug)) {
      errors.push('Invalid candidate lesson mapping: ' + item.id)
    }
  }
  return {
    id: item.id, kind: item.resourceKind, title: metadata.get(item.id)?.metadata?.title ?? item.subjectTitle,
    codes: item.officialSubjectCodes, source: item.sourcePdf, page: item.sourcePage,
    status: suggested?.status ?? 'ambiguous',
    reason: suggested?.reason ?? 'The guide gives no individual video and exact lesson identifiers for this playlist.',
    ...(suggested?.lessonSlug ? { target: {
      subjectCode: suggested.subjectCode, unit: suggested.unitNumber, lesson: suggested.lessonSlug,
    } } : {}),
  }
})

const sourcePaths = [
  ...['COMP', 'CIOT'].flatMap(department => ['curriculum', 'structure'].map(kind => `content-import/official/${department}_R23_${kind}.pdf`)),
  'content-import/official/Winter-Examination-2025.pdf',
  ...guideRecords.sources.map(source => source.localPdf),
]
const sources = sourcePaths.map(file => {
  if (!existsSync(file)) return { file, status: 'missing', pages: [] }
  try {
    const pages = execFileSync('pdftotext', ['-layout', file, '-'], { maxBuffer: 12 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] })
      .toString('utf8').split('\f').filter((text, index, all) => index < all.length - 1 || text.trim())
    return { file, status: pages.some(page => page.trim()) ? 'readable' : 'no_text', pages }
  } catch {
    return { file, status: 'extraction_failed', pages: [] }
  }
})
const pagesFor = suffix => sources.find(source => source.file.endsWith(suffix))?.pages ?? []
const occurrences = (pages, code) => pages.flatMap((page, index) => new RegExp(`\\b${code}\\b`, 'i').test(page) ? [index + 1] : [])
const courses = ['COMP', 'CIOT'].flatMap(department => jsonFiles(join(curriculum, department.toLowerCase())).flatMap(file => {
  const manifest = read(file)
  return manifest.subjects.map(subject => ({
    programme: manifest.programmeCode, department, semester: manifest.semesterNumber, manifest: file, ...subject,
  }))
}))

// The CIoT curriculum index disambiguates a duplicated code in a course header.
const embeddedOverride = {
  headerPage: 153,
  conflict: 'CIoT curriculum p.1 assigns R23CI2606 to Embedded Operating Systems. The titled course block on p.153 repeats R23CI2603.',
}
const sourceOverrides = {
  R23CI2606: embeddedOverride,
  R23CI6405: { headerPage: 108, conflict: 'CIoT curriculum index p.1 uses R23CI6605. The course heading on p.108 and the semester manifest use R23CI6405.' },
}

function courseBlock(pages, code) {
  const matches = occurrences(pages, code)
  const exact = new RegExp(`\\bCourse\\s*Code[\\s:\\/\u2013-]*${code}\\b`, 'i')
  const header = sourceOverrides[code]?.headerPage ?? matches.find(page => exact.test(pages[page - 1]))
    ?? matches.find(page => !/\bindex\b/i.test(pages[page - 1].slice(0, 240)) && /Course Name[\s\S]{0,180}Course Code/i.test(pages[page - 1].slice(0, 550)))
  if (!header || !pages[header - 1]) return { matches, header: null, end: null, topicSignals: [] }

  const nextHeader = pages.findIndex((page, index) => index >= header &&
    /Course\s*Name[\s\S]{0,260}Course\s*Code/i.test(page.slice(0, 1200)))
  const end = nextHeader < 0 ? pages.length : nextHeader
  const topicSignals = extractTopicSignals(pages.slice(header - 1, end), header)
  return { matches, header, end, topicSignals, conflict: sourceOverrides[code]?.conflict ?? null }
}

function extractTopicSignals(pages, header) {
  let readingContent = false
  let outcomesColumn = -1
  let startColumn = 0
  const topics = new Map()
  for (const [index, page] of pages.entries()) {
    for (const line of page.split('\n')) {
      if (/^\s*(?:[A-H0-9]+[.)]\s*)?(?:DETAILED\s+)?COURSE CONTENTS?\b/i.test(line)) {
        readingContent = true
        continue
      }
      if (!readingContent) continue
      if (/^\s*[A-H0-9]+[.)]\s*(?:PRACTICAL|LABORATORY|SUGGESTED|SELF.?LEARNING|ASSESSMENT|SPECIFICATION|REFERENCES)\b/i.test(line)) return [...topics.values()]
      const outcome = line.search(/Unit Outcomes?|Learning Outcomes?/i)
      if (outcome >= 0) outcomesColumn = outcome
      const heading = line.search(/Topics\s+(?:and|&)\s+Sub[ -]?topics/i)
      if (heading >= 0) {
        startColumn = outcomesColumn >= 0 && outcomesColumn < heading ? heading - 8 : 0
        continue
      }
      const signal = /(?:^|\s{3,})([1-9]\.\d+)\s*[.)]?\s*([A-Z][^\n]*?)(?=\s{3,}|$)/ig
      for (const match of line.slice(startColumn).matchAll(signal)) {
        const text = match[2].trim()
        const likelyOutcome = /^(?:apply|calculate|describe|determine|enlist|explain|formulate|identify|implement|obtain|solve|understand|use|utilize|write)\b/i.test(text)
        if (text.length < 6 || likelyOutcome || topics.has(match[1])) continue
        topics.set(match[1], { id: match[1], text, page: header + index })
      }
    }
  }
  return [...topics.values()]
}

const template = /understand .* and explain its significance|this topic is important in modern computing|students should understand the concept|in today.s digital world|this unit introduces the core concepts/i
const repeated = new Map()
for (const doc of notes.values()) {
  for (const unit of doc.units) for (const lesson of unit.lessons) {
    const prose = [lesson.overview, ...(lesson.theory ?? '').split('\n\n'), ...(lesson.examTips ?? []), ...(lesson.commonMistakes ?? [])]
    for (const line of unique(prose.filter(text => words(text).length >= 12).map(normalize))) {
      const locations = repeated.get(line) ?? new Set()
      locations.add(doc.subjectCode + '/' + lesson.slug)
      repeated.set(line, locations)
    }
  }
}

function assessLesson(code, sourceCode, unit, lesson) {
  const duplicateText = [...repeated.entries()].filter(([, locations]) => locations.size > 1 &&
    locations.has(sourceCode + '/' + lesson.slug)).map(([text, locations]) => ({ text, alsoAt: [...locations].filter(item => item !== sourceCode + '/' + lesson.slug) }))
  const practice = (lesson.practiceQuestions ?? []).filter(q => q.question?.trim() && q.options?.[q.answer]?.trim() && q.explanation?.trim())
  const examplesCount = (lesson.workedExamples?.length ?? 0) + (lesson.codeExamples?.length ?? 0)
  const video = localAssignments[code]?.[unit]?.includes(lesson.slug) && existsSync(`public/study/${lesson.slug}.mp4`)
    ? 'local' : approvedFor(code, unit, lesson) ? 'reviewed_external' : 'missing'
  const qualityFlags = [
    [!lesson.theory?.trim(), 'no_theory'],
    [template.test([lesson.theory, ...(lesson.objectives ?? []), ...(lesson.examTips ?? [])].join(' ')), 'template_language'],
    [examplesCount === 0, 'no_worked_example'],
    [!lesson.commonMistakes?.length, 'no_common_mistakes'],
    [!lesson.examTips?.length, 'no_exam_tips'],
    [!practice.length, 'no_explained_practice'],
    [duplicateText.length, 'duplicate_prose'],
  ].filter(([issue]) => issue).map(([, label]) => label)
  return {
    slug: lesson.slug, unit, title: lesson.title, theoryWords: words(lesson.theory).length,
    qualityFlags, practice: practice.length, examples: examplesCount, video, duplicateText,
  }
}

const rows = courses.map(course => {
  const code = course.officialSubjectCode
  const source = courseBlock(pagesFor(course.department + '_R23_curriculum.pdf'), code)
  const doc = notesFor(code)
  const lessons = doc?.units.flatMap(unit => unit.lessons.map(lesson => assessLesson(code, doc.subjectCode, unit.number, lesson))) ?? []
  const noteUnits = new Map((doc?.units ?? []).filter(unit => unit.lessons.length).map(unit => [unit.number, unit]))
  const missingManifestUnits = course.units.filter(unit => !noteUnits.has(unit.order)).map(unit => unit.order)
  const topics = source.topicSignals.map(item => {
    const key = normalize(item.text)
    const unit = noteUnits.get(Number(item.id.split('.')[0]))
    const headings = unit ? [unit.title, ...unit.lessons.map(lesson => lesson.title)].map(normalize) : []
    const namedInNotes = key.length >= 6 && headings.some(title => (' ' + title + ' ').includes(' ' + key + ' '))
    return { ...item, status: !lessons.length ? 'no_lesson'
      : !unit ? 'no_notes_at_source_ordinal'
        : namedInNotes ? 'heading_match' : 'needs_editorial_mapping' }
  })
  const manifestTopics = course.units.flatMap(unit => unit.topics.map(topic => ({
    unit: unit.order, title: topic.title, lessonSlugs: (topic.lessons ?? []).map(lesson => lesson.slug),
  })))

  return {
    programme: course.programme, semester: course.semester, code, name: course.name, manifest: course.manifest,
    source: {
      curriculum: `content-import/official/${course.department}_R23_curriculum.pdf`,
      headerPage: source.header, lastPageBeforeNextHeader: source.end, exactCodePages: source.matches,
      conflict: source.conflict ?? null,
      structurePages: occurrences(pagesFor(course.department + '_R23_structure.pdf'), code),
      timetablePages: occurrences(pagesFor('Winter-Examination-2025.pdf'), code),
      noteReferences: doc?.sourceReferences ?? [],
    },
    noteDocument: doc?.subjectCode ?? null,
    manifestUnits: course.units.map(unit => ({
      unit: unit.order, title: unit.title,
      status: missingManifestUnits.includes(unit.order) ? 'no_notes_at_ordinal'
        : normalize(noteUnits.get(unit.order)?.title) === normalize(unit.title) ? 'title_match' : 'ordinal_only_check_scope',
      topics: unit.topics.length,
    })),
    missingManifestUnits,
    manifestTopics: manifestTopics.map(topic => ({
      ...topic, missingLessons: topic.lessonSlugs.filter(slug => !lessons.some(lesson => lesson.slug === slug && lesson.unit === topic.unit)),
    })),
    sourceTopics: topics,
    lessons,
    videoCandidates: candidates.filter(item => item.codes.includes(code)).map(item => item.id),
  }
})

for (const [code, units] of Object.entries(localAssignments)) {
  const seen = new Set()
  for (const [number, slugs] of Object.entries(units)) for (const slug of slugs) {
    if (seen.has(slug)) errors.push(`Duplicate local video assignment: ${code}/${slug}`)
    seen.add(slug)
    const unit = notesFor(code)?.units.find(unit => unit.number === Number(number))
    if (!unit?.lessons.some(lesson => lesson.slug === slug) || !examples[slug]?.steps?.length
      || !existsSync(`public/study/${slug}.mp4`)) {
      errors.push(`Unresolved local video assignment: ${code}/${number}/${slug}`)
    }
  }
}

const mappedClips = unique(Object.values(localAssignments).flatMap(units => Object.values(units).flat()))
const orphanClips = readdirSync('public/study').filter(filename => filename.endsWith('.mp4') && !mappedClips.includes(filename.slice(0, -4)))
for (const clip of orphanClips) errors.push('Unmapped local clip: ' + clip)
const manifestCodes = new Set(rows.map(row => row.code))
const unplacedIndexCodes = unique((pagesFor('CIOT_R23_curriculum.pdf')[0] ?? '').match(/\bR23CI\d{4}\b/g) ?? [])
  .filter(code => !manifestCodes.has(code)).sort()
const legacy = jsonFiles(curriculum).filter(file => /semesters-[0-9-]+\.json$/.test(file)).flatMap(file =>
  read(file).semesters.flatMap(semester => semester.subjects.map(subject => ({
    manifest: file,
    semester: semester.number,
    code: subject.code,
    alternateCode: subject.alternateCode,
    programmeRestriction: subject.programmeRestriction ?? null,
    placements: [subject.code, subject.alternateCode].filter(Boolean).map(code => ({
      code,
      programmePlacements: courses.filter(course => course.officialSubjectCode === code).map(course => ({
        programme: course.programme, semester: course.semester, credits: course.credits,
        sameSemester: course.semester === semester.number,
        sameCredits: course.credits === subject.credits,
      })),
    })),
    legacyVideoReferences: (subject.resources ?? []).map(resource => ({
      title: resource.title,
      sourcePage: resource.sourcePage,
      externalId: resource.videoId ?? resource.playlistId ?? null,
      presentInGuideCandidates: guideRecords.candidates.some(item => item.externalId === (resource.videoId ?? resource.playlistId)),
    })),
  }))),
)
const legacyDifferences = legacy.flatMap(row => row.placements
  .filter(placement => !placement.programmePlacements.some(course => course.sameSemester && course.sameCredits))
  .map(placement => ({ semester: row.semester, ...placement })))
const notesOutsideManifests = [...notes.keys()].filter(code => !manifestCodes.has(code)).sort()
const allLessons = rows.flatMap(row => row.lessons)
const totals = {
  programmes: unique(rows.map(row => row.programme)).length,
  programmeSemesters: unique(rows.map(row => row.programme + '/' + row.semester)).length,
  subjects: rows.length,
  legacyManifestRows: legacy.length,
  legacyCodeSemesterOrCreditDifferences: legacyDifferences.length,
  legacyVideoReferences: legacy.reduce((sum, row) => sum + row.legacyVideoReferences.length, 0),
  legacyVideoReferencesWithoutGuideMatch: legacy.reduce((sum, row) => sum + row.legacyVideoReferences.filter(item => !item.presentInGuideCandidates).length, 0),
  subjectsWithNotes: rows.filter(row => row.lessons.length).length,
  subjectsWithoutNotes: rows.filter(row => !row.lessons.length).length,
  subjectsWithoutCourseBlock: rows.filter(row => !row.source.headerPage).length,
  subjectNoteFiles: notes.size,
  syllabusUnitOrdinals: rows.reduce((sum, row) => sum + row.manifestUnits.length, 0),
  manifestUnitsWithNoNoteOrdinal: rows.reduce((sum, row) => sum + row.missingManifestUnits.length, 0),
  manifestUnitsWithOrdinalButUnmatchedTitle: rows.reduce((sum, row) => sum + row.manifestUnits.filter(unit => unit.status === 'ordinal_only_check_scope').length, 0),
  manifestTopics: rows.reduce((sum, row) => sum + row.manifestTopics.length, 0),
  extractedTopicSignals: rows.reduce((sum, row) => sum + row.sourceTopics.length, 0),
  extractedTopicSignalsWithoutAnyCourseNotes: rows.reduce((sum, row) => sum + row.sourceTopics.filter(topic => topic.status === 'no_lesson').length, 0),
  extractedTopicSignalsWithoutCorrespondingNoteOrdinal: rows.reduce((sum, row) => sum + row.sourceTopics.filter(topic => topic.status === 'no_notes_at_source_ordinal').length, 0),
  extractedTopicSignalsNeedingEditorialMapping: rows.reduce((sum, row) => sum + row.sourceTopics.filter(topic => topic.status === 'needs_editorial_mapping').length, 0),
  distinctNoteLessons: [...notes.values()].reduce((sum, doc) => sum + doc.units.flatMap(unit => unit.lessons).length, 0),
  lessonPlacements: allLessons.length,
  lessonsWithDepthFlags: allLessons.filter(lesson => lesson.qualityFlags.some(flag => flag !== 'duplicate_prose')).length,
  lessonsWithDuplicateProse: allLessons.filter(lesson => lesson.duplicateText.length).length,
  duplicateProseGroups: [...repeated.values()].filter(group => group.size > 1).length,
  lessonsWithoutExplainedPractice: allLessons.filter(lesson => !lesson.practice).length,
  explainedPracticeItems: allLessons.reduce((sum, lesson) => sum + lesson.practice, 0),
  uniqueLocalClips: mappedClips.length,
  localVideoLessonPlacements: allLessons.filter(lesson => lesson.video === 'local').length,
  reviewedExternalVideoRecords: approved.length,
  lessonsWithoutMappedVideo: allLessons.filter(lesson => lesson.video === 'missing').length,
  externalCandidates: candidates.length,
  externalCandidatesAmbiguous: candidates.filter(item => item.status === 'ambiguous').length,
  externalCandidatesMismatched: candidates.filter(item => item.status === 'mismatched').length,
  externalCandidatesMappedForReview: candidates.filter(item => item.status === 'candidate').length,
}
const report = {
  totals,
  sources: sources.map(({ file, status, pages }) => ({ file, status, pages: pages.length })),
  unplacedIndexCodes, notesOutsideManifests, orphanClips, rows, legacy, legacyDifferences, candidates, errors,
}
const markdown = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ')
const lessonNames = (lessons, test) => lessons.filter(test).map(lesson => lesson.slug).join(', ') || '—'

const print = line => process.stdout.write(line + '\n')

if (args.includes('--json')) {
  print(JSON.stringify(report, null, 2))
} else {
  print('# CWIT R23 study-content coverage\n')
  print('Scope covers every DCOMP and DCIOT semester manifest in this checkout. Counts describe repository files. The timetable confirms course-code appearances only. The lecture-guide PDFs are candidate sourcing evidence.\n')
  print('Each course row compares the manifest with the Materials notes and the supplied PDFs. An ordinal gap means no notes at that unit number. Many manifest titles are partial PDF extractions, and remaining ordinal or heading matches need subject-level review. PDF topic signals are text-extraction findings, not a complete inventory of curriculum subtopics. A heading match alone does not establish teaching coverage. Extracted phrases may be truncated or assigned to an adjacent PDF column. Check the cited page before using a signal as a lesson specification.\n')
  print('Depth flags use instructional elements and recognizable template language. Duplicate groups contain exact normalized paragraphs or support text of at least twelve words across different stored lessons. Existing CIoT aliases count as separate course and lesson placements. Practice requires a valid answer and a written explanation.\n')
  print('## Sources\n')
  for (const source of report.sources) print(`- \`${source.file}\` · ${source.status}, ${source.pages} PDF pages extracted`)
  print(`- CIoT curriculum index codes absent from semester manifests · ${unplacedIndexCodes.join(', ') || 'none'}`)
  print(`- Note documents outside semester manifests · ${notesOutsideManifests.join(', ') || 'none'}`)
  print('- The two standalone structure PDFs contain semesters 1 and 2. The later COMP tables are in the full COMP curriculum. The supplied CIoT curriculum has an index and course blocks. The audit uses repository semester manifests for later CIoT placement.')
  print('\n## Totals\n')
  for (const [label, count] of Object.entries(totals)) print(`- ${label.replace(/[A-Z]/g, letter => ' ' + letter.toLowerCase())} · ${count}`)
  print('\n## Programme and semester coverage\n')
  for (const programme of unique(rows.map(row => row.programme))) for (const semester of unique(rows.filter(row => row.programme === programme).map(row => row.semester))) {
    print(`### ${programme}, semester ${semester}\n`)
    print('| Subject | PDF course header page | Notes | Manifest unit ordinals with no notes | PDF topic signals without a confirmed heading | Depth flags | Duplicate prose | No explained practice | Local / missing video | Guide candidates |')
    print('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const row of rows.filter(row => row.programme === programme && row.semester === semester)) {
      const topicCount = row.sourceTopics.filter(topic => topic.status !== 'heading_match').length
      const depth = row.lessons.filter(lesson => lesson.qualityFlags.some(flag => flag !== 'duplicate_prose')).length
      const duplicates = row.lessons.filter(lesson => lesson.duplicateText.length).length
      const video = row.lessons.filter(lesson => lesson.video === 'local').length + ' / ' + row.lessons.filter(lesson => lesson.video === 'missing').length
      const cells = [
        row.code + ' · ' + row.name,
        row.source.headerPage ?? 'Block unavailable',
        row.lessons.length + (row.noteDocument && row.noteDocument !== row.code ? ` (alias ${row.noteDocument})` : ''),
        row.manifestUnits.length ? row.missingManifestUnits.join(', ') || '—' : 'Manifest has no units',
        topicCount + '/' + row.sourceTopics.length,
        depth, duplicates, row.lessons.filter(lesson => !lesson.practice).length, video, row.videoCandidates.length,
      ]
      print('| ' + cells.map(markdown).join(' | ') + ' |')
    }
    print('')
  }

  print('## Subject follow-up\n')
  for (const row of rows) {
    const unmatched = row.manifestUnits.filter(unit => unit.status === 'ordinal_only_check_scope').map(unit => `${unit.unit} ${unit.title}`)
    const absent = row.sourceTopics.filter(topic => ['no_lesson', 'no_notes_at_source_ordinal'].includes(topic.status))
    print(`### ${row.code} · ${row.name}\n`)
    if (row.source.conflict) print(`- Source conflict · ${row.source.conflict}`)
    if (row.source.noteReferences.length) print(`- Notes evidence · ${row.source.noteReferences.map(evidence => `${evidence.localPath} pp. ${evidence.pages.join(', ')}`).join('; ')}`)
    if (!row.source.headerPage) print('- No detailed course block found under this code in the supplied programme PDF.')
    if (!row.lessons.length) print('- No student-facing lesson notes for this course.')
    if (unmatched.length) print(`- Unit ordinals present, titles to reconcile · ${unmatched.join('; ')}`)
    if (absent.length) print(`- PDF topic signals without a note at the source ordinal · ${absent.map(topic => `${topic.id} ${topic.text} (p. ${topic.page})`).join('; ')}`)
    if (row.lessons.length) {
      print(`- Depth flags · ${lessonNames(row.lessons, lesson => lesson.qualityFlags.some(flag => flag !== 'duplicate_prose'))}`)
      print(`- Duplicate prose · ${lessonNames(row.lessons, lesson => lesson.duplicateText.length)}`)
      print(`- No explained practice · ${lessonNames(row.lessons, lesson => !lesson.practice)}`)
      print(`- No mapped video · ${lessonNames(row.lessons, lesson => lesson.video === 'missing')}`)
    }
    print('')
  }

  print('## Legacy combined manifests\n')
  print('The two combined manifests provide import context. Programme-semester counts above use the scoped manifests. Legacy reference identifiers are checked against the guide registry and carry no lesson-level approval. The JSON report includes every combined-manifest row and reference.\n')
  for (const row of legacyDifferences) {
    const placement = row.programmePlacements.map(item => `${item.programme} semester ${item.semester}, ${item.credits} credits`).join(', ') || 'code absent from programme manifests'
    print(`- ${row.code} · combined semester ${row.semester} · ${placement}`)
  }
  print('\n## External video mapping\n')
  print('All playlists remain ambiguous at lesson level. The direct-video triage uses source page and metadata only. No candidate is approved by this audit.\n')
  for (const item of candidates.filter(item => item.kind !== 'playlist')) {
    const target = item.target ? ` Proposed ${item.target.subjectCode} / unit ${item.target.unit} / ${item.target.lesson}.` : ''
    print(`- ${item.id} · ${item.status} · ${item.title} · ${item.source} p. ${item.page}. ${item.reason}${target}`)
  }
  if (errors.length) print('\n## Mapping errors\n\n' + errors.map(error => '- ' + error).join('\n'))
}

if (errors.length || sources.some(source => source.status !== 'readable')) process.exitCode = 1
