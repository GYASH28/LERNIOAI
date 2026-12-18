import { NextRequest } from 'next/server'
import { z } from 'zod'
import { ApiError, requireUser, withApi } from '@/lib/auth'
import { parseBody } from '@/lib/schemas'
import { checkRateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const compilers = {
  c: 'gcc-head-c',
  cpp: 'gcc-head',
  'c++': 'gcc-head',
  java: 'openjdk-jdk-22+36',
  javascript: 'nodejs-20.17.0',
  python: 'cpython-3.12.16',
}

const submission = z.object({
  language: z.enum(['c', 'cpp', 'c++', 'java', 'javascript', 'python']),
  code: z.string().max(64000).refine(text => text.trim().length > 0),
  stdin: z.string().max(8000).optional(),
  sendToWandbox: z.literal(true),
})

const resultSchema = z.object({
  status: z.union([z.string(), z.number()]).optional(),
  signal: z.string().optional(),
  compiler_error: z.string().optional(),
  compiler_output: z.string().optional(),
  program_output: z.string().optional(),
  program_error: z.string().optional(),
})

export function POST(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser()
    const { language, code, stdin } = await parseBody(req, submission)
    const limit = await checkRateLimit({ action: 'code-run', identifier: user.id, limit: 15, windowMs: 60000 })
    if (!limit.allowed) throw new ApiError('RATE_LIMITED', 'Wait a minute before running more programs.', 429, true)

    const timeout = AbortSignal.timeout(30000)
    try {
      const response = await fetch('https://wandbox.org/api/compile.json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ compiler: compilers[language], code, stdin: stdin ?? '', save: false }),
        signal: AbortSignal.any([timeout, req.signal]),
        cache: 'no-store',
      })
      if (!response.ok) throw new Error('Compiler unavailable')
      const result = resultSchema.parse(await response.json())
      if (result.status == null && !result.compiler_error && !result.signal) throw new Error('Missing result')
      const exit = Number(result.status)
      const exitCode = result.signal || !Number.isInteger(exit) ? 1 : exit
      const output = [result.compiler_output, result.compiler_error, result.program_output, result.program_error,
        result.signal && 'Stopped by ' + result.signal].filter(Boolean).join('\n')
      return Response.json({
        output: output || (exitCode ? 'The program stopped before producing output.' : 'Program finished without output.'),
        exitCode, language,
      })
    } catch {
      if (timeout.aborted) throw new ApiError('TIMEOUT', 'The compiler did not respond within 30 seconds.', 504, true)
      throw new ApiError('COMPILER_UNAVAILABLE', 'Wandbox could not run this program. Try again later.', 502, true)
    }
  })
}
