import 'server-only'
import { db } from '@/lib/db'
import { emptyTutorPreference, tutorPreferenceSchema } from './preferences'
import { isTopicIdInLearningScope, type StudentLearningScope } from '@/features/learning/server/get-student-learning-scope'

const preferenceSelect = { language:true, depth:true, example:true, useProgress:true } as const

export async function getTutorPreference(userId: string) {
  const record=await db.tutorPreference.findUnique({where:{userId},select:preferenceSelect})
  const parsed=tutorPreferenceSchema.safeParse(record)
  return parsed.success?parsed.data:null
}

export const tutorPreferenceFields=preferenceSelect

export async function tutorStudentContext(input:{
  userId:string; scope:StudentLearningScope | null | undefined; mode:string; topicId?:string|null
}) {
  if (input.scope?.userId!==input.userId) return ''
  const semester=input.scope.semesterNumber
  const details: string[] = []
  if (semester!==null && Number.isSafeInteger(semester) && semester>0 && semester<=12) details.push('Current semester: '+semester+'.')
  let preference
  try {
    preference=await getTutorPreference(input.userId) ?? emptyTutorPreference
  } catch {
    // An additive preference migration must not prevent a tutor answer during rollout.
    return details.join('\n')
  }
  if (!['hinglish','marathi'].includes(input.mode) && preference.language!=='default') {
    details.push('Default language preference: '+preference.language+'. An explicitly requested language wins.')
  }
  if (preference.depth==='short') details.push('Prefer compact explanations unless the learner asks for more detail.')
  if (preference.depth==='worked') details.push('When useful, include a single worked example.')
  if (preference.example==='engineering') details.push('Prefer engineering examples when appropriate.')
  if (preference.example==='everyday') details.push('Prefer familiar everyday examples when appropriate.')
  if (preference.useProgress && input.topicId && isTopicIdInLearningScope(input.scope,input.topicId)) {
    try {
      const row=await db.userTopicMastery.findUnique({
        where:{userId_topicId:{userId:input.userId,topicId:input.topicId}},
        select:{state:true,evidenceCount:true},
      })
      if (row && row.evidenceCount>=2) {
        if (row.state==='weak') details.push('Practice evidence suggests this topic needs a simpler foundation-first explanation.')
        if (row.state==='proficient' || row.state==='mastered') details.push('Past practice supports using a more challenging example if appropriate.')
      }
    } catch { /* No verified evidence, no personalization claim. */ }
  }
  return details.join('\n')
}
