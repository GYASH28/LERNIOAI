import { NextRequest } from 'next/server'
import { ApiError, okResponse, requireUser, withApi } from '@/lib/auth'
import { isDemoMode } from '@/lib/demo-fixtures'
import { parseBody } from '@/lib/schemas'
import { readTutorMemory, changeTutorMemory } from '@/lib/leo/memory/service'
import { memoryWrite } from '@/lib/leo/memory/policy'
import { isLeoStudyToolsEnabled } from '@/lib/leo/inference/runtime'

export const dynamic='force-dynamic'
async function account() {
  const user=await requireUser()
  if (isDemoMode() || !isLeoStudyToolsEnabled()) throw new ApiError('MEMORY_UNAVAILABLE','Tutor memory is not enabled on this deployment.',503,false)
  return user.id
}
const visible = (row:Awaited<ReturnType<typeof changeTutorMemory>>) => ({enabled:row.enabled,
  entries:row.entries.map(({id,fact,source,updatedAt,expiresAt})=>({id,fact,source,updatedAt,expiresAt}))})
const reply = (row:Awaited<ReturnType<typeof changeTutorMemory>>) => {
  const result=okResponse(visible(row))
  result.headers.set('Cache-Control','private, no-store')
  return result
}
export async function GET() { return withApi(async()=>reply(await readTutorMemory(await account()))) }
export async function PUT(req:NextRequest) { return withApi(async()=>{
  const userId=await account()
  return reply(await changeTutorMemory(userId,await parseBody(req,memoryWrite,{maxBytes:2048})))
}) }
export async function DELETE() { return withApi(async()=>reply(await changeTutorMemory(await account(),{action:'clear'}))) }
