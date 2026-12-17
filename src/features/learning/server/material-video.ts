import 'server-only'
import { getStudentLearningScope, hasResolvedLearningScope } from './get-student-learning-scope'
import { getLessonStudio } from './get-lesson-studio'
import { lessonRouteSlug } from '../utils/lesson-slugs'

// A note slug is not a database ID. Only join a unique exact match in the
// student's published curriculum, then use the same review gates as Learn.
export async function findMaterialVideo(userId: string, subjectCode: string, semesterNumber: number, unitNumber: number, title: string) {
  const scope = await getStudentLearningScope(userId)
  if (!hasResolvedLearningScope(scope) || scope.semester.number !== semesterNumber) return null
  const unit = scope.subjects.find(s => s.code === subjectCode)?.units.find(u => u.number === unitNumber)
  if (!unit) return null
  const lessons = [...unit.lessons, ...unit.topics.flatMap(t => t.lessons)]
  const matches = new Map(lessons.filter(l => l.title === title).map(l => [l.id, l]))
  const [lesson] = matches.values()
  if (!lesson || matches.size !== 1) return null
  const studio = await getLessonStudio(userId, {
    programmeCode: scope.programme.code, semesterNumber, subjectCode, lessonSlug: lessonRouteSlug(lesson),
  })
  const video = studio?.resources.primaryVideo
  if (!studio || !video?.embedUrl) return null
  return {
    lessonId: lesson.id, resourceId: video.id, title: video.title, embedUrl: video.embedUrl,
    chapters: video.chapters, url: video.url,
    initialLastSecond: studio.videoProgress.find(p => p.resourceId === video.id)?.lastSecond ?? 0,
  }
}
