import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const f=vi.hoisted(()=>{
  const rows=new Map<string,{language:string;depth:string;example:string;useProgress:boolean}>()
  return {
    rows, identity:vi.fn(), find:vi.fn(), upsert:vi.fn(), del:vi.fn(), mastery:vi.fn(), topic:vi.fn(),
  }
})

vi.mock('@/lib/auth',()=>({
  requireUser:f.identity,
  withApi:(cb:()=>Promise<Response>)=>cb().catch((e:{status?:number;message:string})=>Response.json({ok:false,error:e.message},{status:e.status??500})),
  okResponse:(data:unknown)=>Response.json({ok:true,data}),
  ApiError:class extends Error { constructor(public code:string,message:string,public status:number){super(message)} },
}))
vi.mock('@/lib/db',()=>({db:{
  tutorPreference:{findUnique:f.find,upsert:f.upsert,deleteMany:f.del},userTopicMastery:{findUnique:f.mastery},
}}))
vi.mock('@/lib/demo-fixtures',()=>({isDemoMode:()=>false}))
vi.mock('@/features/learning/server/get-student-learning-scope',()=>({isTopicIdInLearningScope:f.topic}))

import {GET,PUT,DELETE} from '@/app/api/tutor/preferences/route'
import {tutorStudentContext} from '@/lib/leo/student/context'
import {adaptiveTeachingHint,isTutorGreeting,resolveTutorLabLink} from '@/lib/leo/tools/lab-links'
import type {StudentLearningScope} from '@/features/learning/server/get-student-learning-scope'

const safe={language:'marathi',depth:'worked',example:'engineering',useProgress:false}
const pref=(data:unknown)=>new NextRequest('https://lernio.test/api/tutor/preferences',{
  method:'PUT',body:JSON.stringify(data),headers:{'content-type':'application/json'},
})
const scope={userId:'student-a',semesterNumber:4} as StudentLearningScope

beforeEach(()=>{
  f.rows.clear()
  f.identity.mockResolvedValue({id:'student-a'})
  f.find.mockImplementation(async ({where})=>f.rows.get(where.userId)??null)
  f.upsert.mockImplementation(async ({where,update})=>{f.rows.set(where.userId,update);return update})
  f.del.mockImplementation(async ({where})=>({count:f.rows.delete(where.userId)?1:0}))
  f.mastery.mockResolvedValue({state:'weak',evidenceCount:3})
  f.topic.mockReturnValue(true)
})
afterEach(()=>vi.clearAllMocks())

describe('explicit Lernio-owned preferences',()=>{
  it('uses the authenticated user and rejects userId supplied in the body', async()=>{
    expect((await PUT(pref({...safe,userId:'student-b'}))).status).toBeGreaterThanOrEqual(400)
    expect(f.upsert).not.toHaveBeenCalled()
    expect((await PUT(pref(safe))).status).toBe(200)
    expect(f.upsert.mock.calls[0][0].where).toEqual({userId:'student-a'})
  })

  it('does not carry a preference between two authenticated students',async()=>{
    await PUT(pref(safe))
    f.identity.mockResolvedValue({id:'student-b'})
    const resp=await (await GET()).json()
    expect(resp.data.saved).toBe(false)
    expect(resp.data.preference.language).toBe('default')
  })

  it('clears preferences and removes them from subsequent prompt context',async()=>{
    await PUT(pref(safe))
    expect(await tutorStudentContext({userId:'student-a',scope,mode:'explain_simple'})).toContain('marathi')
    await DELETE()
    expect((await (await GET()).json()).data.saved).toBe(false)
    expect(await tutorStudentContext({userId:'student-a',scope,mode:'explain_simple'})).toBe('Current semester: 4.')
  })

  it('never loads progress without opt-in, verified scope and enough evidence',async()=>{
    f.rows.set('student-a',safe)
    expect(await tutorStudentContext({userId:'student-a',scope,mode:'explain_simple',topicId:'topic-1'})).not.toContain('Practice evidence')
    expect(f.mastery).not.toHaveBeenCalled()
    f.rows.set('student-a',{...safe,useProgress:true})
    expect(await tutorStudentContext({userId:'student-b',scope,mode:'explain_simple',topicId:'topic-1'})).toBe('')
    f.topic.mockReturnValueOnce(false)
    expect(await tutorStudentContext({userId:'student-a',scope,mode:'explain_simple',topicId:'topic-foreign'})).not.toContain('Practice evidence')
    f.mastery.mockResolvedValueOnce({state:'weak',evidenceCount:1})
    expect(await tutorStudentContext({userId:'student-a',scope,mode:'explain_simple',topicId:'topic-1'})).not.toContain('Practice evidence')
    expect(await tutorStudentContext({userId:'student-a',scope,mode:'explain_simple',topicId:'topic-1'})).toContain('foundation-first')
    expect(f.mastery.mock.calls.at(-1)?.[0]).toMatchObject({where:{userId_topicId:{userId:'student-a',topicId:'topic-1'}}})
  })
})

describe('deterministic teaching affordances',()=>{
  it('returns only actual allowlisted lab paths for explicit requests',()=>{
    expect(resolveTutorLabLink('Open the 8086 lab')).toEqual({label:'8086 simulator',path:'/labs?lab=mp8086'})
    expect(resolveTutorLabLink('Show 8086 and sorting labs')).toBeNull()
    expect(resolveTutorLabLink('Open 8086 lab and change a server setting')).toBeNull()
    expect(resolveTutorLabLink('Explain the 8086 prefetch queue')).toBeNull()
  })
  it('does not treat a hello plus an academic question as a standalone greeting',()=>{
    expect(isTutorGreeting('Hey Leo!')).toBe(true)
    expect(isTutorGreeting('Hey Leo, teach me 8086')).toBe(false)
    expect(adaptiveTeachingHint("I didn't understand that")).toContain('rather than repeating')
  })
})
