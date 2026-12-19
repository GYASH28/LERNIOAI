import 'server-only'
import { db } from '@/lib/db'
import { ApiError } from '@/lib/auth'
import { activeMemories, learningDescription, memoryContext, memoryKey, memoryRecall, saveFact, extractStudentMemory, type MemoryWrite } from './policy'

const select={enabled:true,epoch:true,entries:true} as const

export async function readTutorMemory(userId:string) {
  const row=await db.tutorMemoryState.findUnique({where:{userId},select})
  return {enabled:row?.enabled??false,epoch:row?.epoch??0,entries:activeMemories(row?.entries,new Date())}
}

export async function changeTutorMemory(userId:string,change:MemoryWrite|{action:'clear'}) {
  return db.$transaction(async tx=>{
    if (change.action==='set_enabled') {
      await tx.tutorMemoryState.upsert({where:{userId},create:{userId,enabled:change.enabled},
        update:{enabled:change.enabled,epoch:{increment:1}}})
    }
    const [row]=await tx.$queryRaw<{enabled:boolean;entries:unknown}[]>`
      SELECT "enabled", "entries" FROM "TutorMemoryState" WHERE "userId"=${userId} FOR UPDATE
    `
    if (!row) {
      if (change.action==='clear') return {enabled:false,entries:[]}
      throw new ApiError('NOT_FOUND','That memory no longer exists.',404,false)
    }
    const now=new Date()
    let entries=activeMemories(row.entries,now)
    if (change.action==='clear') entries=[]
    if (change.action==='correct'||change.action==='forget') {
      const entry=entries.find(item=>item.id===change.id)
      if (!entry) throw new ApiError('NOT_FOUND','That memory no longer exists.',404,false)
      entries=entries.filter(item=>item.id!==change.id)
      if (change.action==='correct') {
        if (memoryKey(entry.fact)!==memoryKey(change.fact))
          throw new ApiError('INVALID_MEMORY','Choose a value for the same memory type.',400,false)
        entries=saveFact(entries,change.fact,'student_settings',null,now,change.id)
      }
    }
    await tx.tutorMemoryState.update({where:{userId},data:{entries,epoch:{increment:1}}})
    return {enabled:row.enabled,entries}
  })
}

export async function tutorMemoryForTurn(input:{userId:string;sessionId:string;message:string;mode:string;allowCapture:boolean}) {
  const candidate=extractStudentMemory(input.message)
  const recall=memoryRecall(input.message)
  const memory=await readTutorMemory(input.userId)
  if (!memory.enabled) return {
    context:'',
    reply:candidate?.explicit || recall?'Cross-chat memory is off. You can turn it on under Tutor memory.':null,
  }
  if (candidate&&!input.allowCapture&&candidate.explicit) return {
    context:'',reply:'This is a retried turn. No new memory was saved. Send this as a new message if you still want me to remember it.',
  }
  if (candidate&&input.allowCapture) {
    const receivedAt=new Date()
    const recorded=await db.$transaction(async tx=>{
      const [row]=await tx.$queryRaw<{enabled:boolean;epoch:number;entries:unknown}[]>`
        SELECT "enabled", "epoch", "entries" FROM "TutorMemoryState" WHERE "userId"=${input.userId} FOR UPDATE
      `
      if (!row?.enabled||row.epoch!==memory.epoch) return false
      const entries=saveFact(activeMemories(row.entries,receivedAt),candidate.fact,'student_chat',input.sessionId,receivedAt,crypto.randomUUID())
      await tx.tutorMemoryState.update({where:{userId:input.userId},data:{entries}})
      return true
    })
    if (candidate.explicit) {
      return {context:'',reply:recorded
        ? 'Saved to your tutor memory. You can edit or remove it under Tutor memory.'
        : 'That memory wasn’t saved because your memory settings changed. You can try again.'}
    }
  }
  if (recall) {
    const rows=memory.entries.filter(x=>x.fact.kind==='learning').slice(0,3)
    const highlights=rows.flatMap(x=>x.fact.kind==='learning'?['- '+learningDescription(x.fact)]:[]).join('\n')
    const prefs=memory.entries.flatMap(({fact})=>fact.kind==='language'?['- Default language: '+fact.value]:fact.kind==='style'?['- Default teaching style: '+fact.value]:[]).join('\n')
    return {context:'',reply:[highlights,prefs].filter(Boolean).length
      ? ['Here’s what I have saved in your tutor memory:',highlights,prefs].filter(Boolean).join('\n\n')
      : 'There’s nothing in your tutor memory yet. Tell me what you studied or what you want to review, or open a previous conversation.'}
  }
  return {context:memoryContext(memory.entries,input.message,input.mode),reply:null}
}
