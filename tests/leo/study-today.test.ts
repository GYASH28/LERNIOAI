import { expect, it, vi } from 'vitest'
const f=vi.hoisted(()=>({tasks:vi.fn(),review:vi.fn(),scoped:vi.fn()}))
vi.mock('@/lib/db',()=>({db:{studyTask:{findMany:f.tasks},revisionSchedule:{findMany:f.review}}}))
vi.mock('@/features/learning/server/get-student-learning-scope',()=>({
  hasResolvedLearningScope:(scope:unknown)=>Boolean(scope),
  scopedTopicWhere:f.scoped,
  subjectIdsForLearningScope:()=>['course-a'],
}))
import {isStudyTodayRequest,readStudyToday} from '@/lib/leo/tools/study-today'
import type {StudentLearningScope} from '@/features/learning/server/get-student-learning-scope'

it('reads only the signed-in learner’s actual due items using the Pune calendar day',async()=>{
  f.tasks.mockResolvedValue([{title:'Practice stacks',scheduledDate:'2026-12-18',durationMins:20}])
  f.review.mockResolvedValue([{topic:{title:'Binary Trees'}}])
  f.scoped.mockReturnValue({id:{in:['topic-a']}})
  const scope={userId:'learner-a'} as StudentLearningScope
  const response=await readStudyToday({userId:'learner-a',scope,now:new Date('2026-12-19T19:00:00Z')})
  expect(response).toContain('Practice stacks · 20 min · overdue')
  expect(response).toContain('Binary Trees')
  expect(f.tasks.mock.calls.at(-1)?.[0]).toMatchObject({where:{userId:'learner-a',scheduledDate:{lte:'2026-12-20'}}})
  expect(f.review.mock.calls.at(-1)?.[0]).toMatchObject({where:{userId:'learner-a',topic:{id:{in:['topic-a']}}}})
  await expect(readStudyToday({userId:'learner-b',scope})).rejects.toThrow('study_scope_mismatch')
})
it('does not fabricate a task or intercept a study-plan creation request',async()=>{
  f.tasks.mockResolvedValue([])
  f.review.mockResolvedValue([])
  expect(await readStudyToday({userId:'learner-a',scope:null})).toContain('I don’t see any unfinished planned tasks')
  expect(isStudyTodayRequest('What should I study today?')).toBe(true)
  expect(isStudyTodayRequest('Create a timetable for tomorrow')).toBe(false)
})
