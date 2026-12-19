import { NextResponse } from 'next/server'
import { requireUser, withApi } from '@/lib/auth'
import { getGroqRuntimeStatus } from '@/lib/ai/groq-stream'
import { isLeoGatewayEnabled, isLeoGatewayConfigured, isLeoStudyToolsEnabled } from '@/lib/leo/inference/runtime'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  return withApi(async () => {
    await requireUser()
    const runtime = getGroqRuntimeStatus()
    const configured = isLeoGatewayEnabled() ? isLeoGatewayConfigured() : runtime.configured

    return NextResponse.json(
      {
        ok: true,
        data: {
          available: configured,
          status: configured ? 'online' : 'not_configured',
          streaming: true,
          voice: runtime.configured,
          preferences: isLeoStudyToolsEnabled(),
        },
        requestId: crypto.randomUUID(),
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      },
    )
  })
}
