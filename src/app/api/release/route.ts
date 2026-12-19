import { NextResponse } from 'next/server'
import { isLeoGatewayEnabled, isLeoStudyToolsEnabled } from '@/lib/leo/inference/runtime'
import { getReleaseInfo } from '@/lib/release-info'

// Public, read-only status for detecting deployment skew. Never return secrets.
export const dynamic = 'force-dynamic'

export async function GET() {
  return NextResponse.json({
    ...getReleaseInfo(process.env),
    leoStudyTools: isLeoStudyToolsEnabled(),
    leoModelRouting: isLeoGatewayEnabled(),
  }, {
    headers: {
      'Cache-Control': 'no-store, max-age=0',
    },
  })
}
