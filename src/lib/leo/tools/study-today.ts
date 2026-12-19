import 'server-only'
import { db } from '@/lib/db'
import { subjectIdsForLearningScope, scopedTopicWhere, hasResolvedLearningScope, type StudentLearningScope } from '@/features/learning/server/get-student-learning-scope'

export function isStudyTodayRequest(text:string): boolean {
  return /^(?:hey leo[, ]+)?(?:what (?:should|can) i (?:study|revise|practice) today|plan my study today|what(?:'s| is) due (?:for )?(?:study|revision) today)[?!. ]*$/i.test(text.trim())
}

function cleanTitle(value:string) {
  return value.replace(/[\r\n\u0000-\u001f]/g,' ').trim().slice(0,100).replace(/[\\`*_{}\[\]()<>#|!]/g,'\\$&')
}

function puneDay(now:Date): {day:string;end:Date} {
  const day=new Date(now.getTime()+330*60_000).toISOString().slice(0,10)
  const end=new Date(Date.parse(day+'T00:00:00+05:30')+86_400_000)
  return {day,end}
}

export async function readStudyToday(input:{userId:string;scope:StudentLearningScope|null|undefined;now?:Date}):Promise<string> {
  if (input.scope && input.scope.userId!==input.userId) throw new Error('study_scope_mismatch')
  const {day,end}=puneDay(input.now??new Date())
  const subjectIds=subjectIdsForLearningScope(input.scope)
  const [tasks,revision]=await Promise.all([
    db.studyTask.findMany({
      where:{userId:input.userId,completed:false,scheduledDate:{lte:day},
        OR:[{subjectId:null},{subjectId:{in:subjectIds}}]},
      orderBy:[{priority:'desc'},{scheduledDate:'asc'}],take:3,
      select:{title:true,durationMins:true,scheduledDate:true},
    }),
    hasResolvedLearningScope(input.scope) ? db.revisionSchedule.findMany({
      where:{userId:input.userId,nextDueDate:{lt:end},topic:scopedTopicWhere(input.scope)},
      orderBy:{nextDueDate:'asc'},take:3,select:{topic:{select:{title:true}}},
    }) : Promise.resolve([]),
  ])
  if (!tasks.length&&!revision.length) {
    return 'I don’t see any unfinished planned tasks or due revision in your Lernio schedule today. You can [open your planner](/planner) to choose a task.'
  }
  const sections=['Here’s what’s due in your Lernio schedule today.']
  if (tasks.length) sections.push('**Start with your planner**\n'+tasks.map(t=>
    `- ${cleanTitle(t.title)} · ${Math.max(1,Math.min(180,t.durationMins))} min${t.scheduledDate&&t.scheduledDate<day?' · overdue':''}`).join('\n'))
  if (revision.length) sections.push('**Then review**\n'+revision.map(t=>'- '+cleanTitle(t.topic.title)).join('\n'))
  return sections.join('\n\n')+'\n\n[Planner](/planner) · [Revision](/revision)'
}
