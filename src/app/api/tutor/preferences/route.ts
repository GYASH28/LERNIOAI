import { NextRequest } from 'next/server'
import { requireUser, withApi, okResponse, ApiError } from '@/lib/auth'
import { db } from '@/lib/db'
import { parseBody } from '@/lib/schemas'
import { tutorPreferenceSchema, emptyTutorPreference } from '@/lib/leo/student/preferences'
import { getTutorPreference, tutorPreferenceFields } from '@/lib/leo/student/context'
import { isDemoMode } from '@/lib/demo-fixtures'

export const dynamic='force-dynamic'

function requirePersistentMode() {
  if (isDemoMode()) throw new ApiError('MEMORY_UNAVAILABLE','Preferences are not saved in demo mode.',503,false)
}

export async function GET() {
  return withApi(async()=>{
    const user=await requireUser()
    requirePersistentMode()
    const stored=await getTutorPreference(user.id)
    return okResponse({saved:!!stored,preference:stored ?? emptyTutorPreference})
  })
}

export async function PUT(req:NextRequest) {
  return withApi(async()=>{
    const user=await requireUser()
    requirePersistentMode()
    const preference=await parseBody(req,tutorPreferenceSchema,{maxBytes:2048})
    const stored=await db.tutorPreference.upsert({
      where:{userId:user.id},update:preference,create:{userId:user.id,...preference},select:tutorPreferenceFields,
    })
    return okResponse({saved:true,preference:stored})
  })
}

export async function DELETE() {
  return withApi(async()=>{
    const user=await requireUser()
    requirePersistentMode()
    await db.tutorPreference.deleteMany({where:{userId:user.id}})
    return okResponse({saved:false,preference:emptyTutorPreference})
  })
}
