import { beforeEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const f=vi.hoisted(()=>({
  owner:'student-a',gateway:true,answer:vi.fn(),lecture:vi.fn(),recover:vi.fn(),existing:vi.fn(),
  save:vi.fn(),removeLease:vi.fn(),rate:vi.fn(),scope:vi.fn(),canSee:vi.fn(),cite:vi.fn(),
}))
vi.mock('@/lib/db',()=>({db:{
  tutorSession:{findUnique:async()=>({id:'ba5c19b1-a76b-4a18-96b3-70f3df4bd721',userId:f.owner,title:'New session',subjectId:'course-a',messages:[]}),update:vi.fn()},
  tutorMessage:{findFirst:f.existing,create:async()=>({id:'saved-student-message'}),upsert:f.save},
  rateLimitBucket:{deleteMany:f.removeLease},
  $transaction:async (callback:(value:unknown)=>unknown)=>callback({tutorMessage:{upsert:f.save},tutorSession:{update:vi.fn()}}),
}}))
vi.mock('@/lib/auth',()=>({
  requireUser:async()=>({id:'student-a'}),
  withApi:(cb:()=>Promise<Response>)=>cb().catch((e:{status?:number;message:string})=>Response.json({error:e.message},{status:e.status??500})),
  ApiError:class extends Error { constructor(public code:string,message:string,public status:number){super(message)} },
}))
vi.mock('@/lib/rate-limit',()=>({checkRateLimit:f.rate}))
vi.mock('@/lib/ai/retrieval',()=>({retrieveLessonContext:f.lecture,chunksToCitations:()=>[],chunksToContextBlock:()=>''}))
vi.mock('@/lib/xp',()=>({awardXp:vi.fn(async()=>null)}))
vi.mock('@/lib/leo/inference/runtime',()=>({isLeoGatewayEnabled:()=>f.gateway,isLeoStudyToolsEnabled:()=>true,getLeoGateway:()=>({generate:f.answer})}))
vi.mock('@/lib/leo/student/context',()=>({tutorStudentContext:async()=>''}))
vi.mock('@/lib/leo/tools/study-today',()=>({isStudyTodayRequest:()=>false,readStudyToday:f.recover}))
vi.mock('@/lib/ai/provider',()=>({mapCitationsToAnswer:f.cite}))
vi.mock('@/lib/demo-fixtures',()=>({isDemoMode:()=>false,DEMO_TUTOR_SESSIONS:[]}))
vi.mock('@/features/learning/server/get-student-learning-scope',()=>({
  getStudentLearningScope:f.scope, isSubjectIdInLearningScope:f.canSee,
  subjectIdsForLearningScope:()=>['course-a'],findScopedTopic:vi.fn(),findScopedUnit:vi.fn(),
}))

import { handleTutorStream } from '@/lib/ai/tutor-stream-compatible'
import { GatewayFailure } from '@/lib/leo/inference/gateway'
import type { TutorStreamEvent } from '@/lib/ai/stream-protocol'

function send(message='Explain the circuit') {
  return handleTutorStream(new NextRequest('https://lernio.test/api/tutor/chat/stream',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({sessionId:'ba5c19b1-a76b-4a18-96b3-70f3df4bd721',clientMessageId:'870c08cf-8e73-4c92-9374-ebbab2581bea',message,mode:'explain_simple'}),
  }))
}
async function events(response:Response):Promise<TutorStreamEvent[]> {
  return (await response.text()).trim().split('\n').map(line=>JSON.parse(line))
}

beforeEach(()=>{
  vi.clearAllMocks()
  f.owner='student-a'
  f.gateway=true
  f.rate.mockResolvedValue({allowed:true,backend:'database',resetAt:new Date()})
  f.scope.mockResolvedValue({userId:'student-a',subjects:[]})
  f.canSee.mockReturnValue(true)
  f.lecture.mockResolvedValue([])
  f.existing.mockResolvedValue(null)
  f.removeLease.mockResolvedValue({count:1})
  f.save.mockImplementation(async ({create})=>({id:'saved-assistant-message',...create}))
  f.cite.mockImplementation((content)=>({content,groundingStatus:'general',citations:[]}))
  f.answer.mockImplementation(async (_prompt,delta)=>{delta('A real');delta(' answer.');return {content:'A real answer.'}})
})

it('runs the real stream handler through the new gateway and scopes retrieval',async()=>{
  const response=await send()
  expect(response.status).toBe(200)
  expect((await events(response)).map(event=>event.type)).toEqual(['meta','delta','delta','done'])
  expect(f.lecture).toHaveBeenCalledWith(expect.objectContaining({allowedSubjectIds:['course-a']}))
  expect(f.save).toHaveBeenCalledWith(expect.objectContaining({create:expect.objectContaining({content:'A real answer.',groundingStatus:'general'})}))
  expect(f.removeLease).toHaveBeenCalledTimes(1)
})

it('rejects a foreign session and an out-of-scope course before calling inference',async()=>{
  f.owner='student-b'
  expect((await send()).status).toBe(404)
  f.owner='student-a';f.canSee.mockReturnValue(false)
  expect((await send()).status).toBe(404)
  expect(f.answer).not.toHaveBeenCalled()
  expect(f.lecture).not.toHaveBeenCalled()
})

it('preserves and labels a partial answer without sending a false done event',async()=>{
  f.answer.mockImplementation(async (_prompt,delta)=>{delta('First sentence.');throw new GatewayFailure('outage')})
  const output=await events(await send())
  expect(output.map(event=>event.type)).toEqual(['meta','delta','error'])
  expect(f.save).toHaveBeenCalledWith(expect.objectContaining({create:expect.objectContaining({groundingStatus:'interrupted',content:'First sentence.'})}))
})

it('returns a stored completion on an identical retry, without consuming provider quota',async()=>{
  f.existing.mockResolvedValueOnce(null).mockResolvedValueOnce({id:'saved',role:'assistant',content:'Previous answer',groundingStatus:'general'})
  const output=await events(await send())
  expect(output).toEqual([expect.objectContaining({type:'done',deduplicated:true})])
  expect(f.answer).not.toHaveBeenCalled()
  expect(f.rate).not.toHaveBeenCalled()
})

it('runs tools-only rollout without the new gateway or an invented result',async()=>{
  f.gateway=false
  const response=await send('Open the 8086 simulator')
  const output=await events(response)
  expect(output).toContainEqual({type:'delta',text:'Here’s Lernio’s [8086 simulator](/labs?lab=mp8086).'})
  expect(f.answer).not.toHaveBeenCalled()
  expect(f.lecture).not.toHaveBeenCalled()
})

it('searches actual course evidence in the deployed study-tools mode even with the new gateway off',async()=>{
  f.gateway=false
  await send('Explain embedded systems according to our syllabus').then(events)
  expect(f.lecture).toHaveBeenCalledWith(expect.objectContaining({
    query:'Explain embedded systems according to our syllabus',allowedSubjectIds:['course-a'],
  }))
  expect(f.answer).not.toHaveBeenCalled()
})
