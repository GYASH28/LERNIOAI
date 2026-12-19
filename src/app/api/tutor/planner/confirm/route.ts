import { NextRequest } from 'next/server'
import { requireUser, withApi, okResponse, ApiError } from '@/lib/auth'
import { db } from '@/lib/db'
import { parseBody } from '@/lib/schemas'
import { isDemoMode } from '@/lib/demo-fixtures'
import { isLeoStudyToolsEnabled } from '@/lib/leo/inference/runtime'
import { plannerConfirmSchema, parsePlannerProposal } from '@/lib/leo/tools/planner-intent'
import { checkRateLimit } from '@/lib/rate-limit'

export const dynamic='force-dynamic'
export async function POST(req:NextRequest) {
  return withApi(async()=>{
    const user=await requireUser()
    if (isDemoMode()||!isLeoStudyToolsEnabled()) throw new ApiError('UNAVAILABLE','Tutor planner integration is disabled.',503,false)
    const {messageId}=await parseBody(req,plannerConfirmSchema,{maxBytes:1024})
    const cap=await checkRateLimit({action:'leo_planner_confirm',identifier:user.id,limit:20,windowMs:60_000})
    if (!cap.allowed) throw new ApiError('RATE_LIMITED','Too many confirmations. Please wait a minute.',429,true)
    const result=await db.$transaction(async tx=>{
      const approved=await tx.tutorMessage.findFirst({
        where:{id:messageId,role:'assistant',groundingStatus:'planner_preview',session:{userId:user.id,archived:false}},
        select:{id:true,sessionId:true,clientMessageId:true,createdAt:true},
      })
      if (!approved?.clientMessageId) throw new ApiError('NOT_FOUND','Planner proposal not found.',404,false)
      const replay=await tx.tutorPlannerReceipt.findUnique({where:{messageId:approved.id},select:{taskId:true}})
      if (replay) return {taskId:replay.taskId,duplicate:true}
      if (Date.now()-approved.createdAt.getTime()>86_400_000) throw new ApiError('EXPIRED','That proposal expired. Ask for a new one.',409,false)
      const prompt=await tx.tutorMessage.findUnique({where:{sessionId_role_clientMessageId:{
        sessionId:approved.sessionId,role:'user',clientMessageId:approved.clientMessageId,
      }},select:{content:true}})
      const task=prompt?parsePlannerProposal(prompt.content):null
      if (!task) throw new ApiError('EXPIRED','That proposal is no longer valid. Ask for a new one.',409,false)
      const taskId=crypto.randomUUID()
      // Reserve the write in the same transaction as task creation. Losing a
      // concurrent insert returns the winner; a failed task rolls back its receipt.
      const receipt=await tx.tutorPlannerReceipt.createMany({data:[{messageId:approved.id,userId:user.id,taskId}],skipDuplicates:true})
      if (!receipt.count) {
        const saved=await tx.tutorPlannerReceipt.findUniqueOrThrow({where:{messageId:approved.id}})
        return {taskId:saved.taskId,duplicate:true}
      }
      await tx.studyTask.create({data:{...task,id:taskId,type:'study',userId:user.id,sourceReason:'Confirmed in LEO tutor'}})
      return {taskId,duplicate:false}
    })
    return okResponse(result)
  })
}
