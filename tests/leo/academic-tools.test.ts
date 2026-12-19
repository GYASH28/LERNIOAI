import { beforeEach,expect,it,vi } from 'vitest'
import { academicToolRequest,runAcademicRead } from '@/lib/leo/tools/academic'
import type { StudentLearningScope } from '@/features/learning/server/get-student-learning-scope'
const fixtures=vi.hoisted(()=>({practicals:vi.fn(),mastery:vi.fn()}))
vi.mock('@/lib/db',()=>({db:{
  practicalExperiment:{findMany:fixtures.practicals},
  userTopicMastery:{findMany:fixtures.mastery},
}}))
const scope={
  userId:'student-a',institution:{id:'inst'},department:{id:'dept'},programme:{code:'DCI'},
  semester:{number:4},scheme:{code:'R23'},subjects:[
    {id:'subject-a',code:'CS4401',name:'Data Structures',units:[{title:'Lists',topics:[]}]},
    {id:'subject-b',code:'CS4402',name:'Networks',units:[]},
  ],
} as unknown as StudentLearningScope
const input={userId:'student-a',scope,subjectId:'subject-a'}
beforeEach(()=>{vi.clearAllMocks();fixtures.practicals.mockResolvedValue([]);fixtures.mastery.mockResolvedValue([])})
it('fails closed for another student’s scope',async()=>{
  await expect(runAcademicRead({name:'progress'},{...input,userId:'student-b'})).resolves.toContain('can’t verify')
  expect(fixtures.mastery).not.toHaveBeenCalled()
})
it('uses only scoped verified practicals with evidence and does not invent a missing item',async()=>{
  fixtures.practicals.mockResolvedValue([
    {title:'Linked-list entry',order:1,sourceEvidence:'Official PDF page 17',subject:{code:'CS4401',name:'Data Structures'}},
    {title:'Linked-list advanced',order:2,sourceEvidence:' ',subject:{code:'CS4401',name:'Data Structures'}},
  ])
  const valid=await runAcademicRead(academicToolRequest('show official practical for linked-list')!,input)
  expect(valid).toContain('Linked-list entry')
  expect(valid).not.toContain('advanced')
  expect(fixtures.practicals).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({subjectId:{in:['subject-a']},status:'verified'})}))
  await expect(runAcademicRead(academicToolRequest('Is quantum hashing an official practical?')!,input)).resolves.toContain('couldn’t verify')
})
it('provides course-scope syllabus links and no outside subject',async()=>{
  const r=await runAcademicRead(academicToolRequest('Show my syllabus')!,input)
  expect(r).toContain('Data Structures');expect(r).not.toContain('Networks')
  expect(r).toContain('/learn/DCI/semester/4/subject/CS4401')
})
it('does not surface estimates without at least two evidence records',async()=>{
  const r=await runAcademicRead({name:'progress'},input)
  expect(r).toContain('don’t see enough')
  expect(fixtures.mastery).toHaveBeenCalledWith(expect.objectContaining({
    where:expect.objectContaining({userId:'student-a',evidenceCount:{gte:2}}),
  }))
})
