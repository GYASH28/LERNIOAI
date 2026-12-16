// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { streamGroqChat } from './groq-stream'

const payload = { systemPrompt: 'Teach', messages: [{ role: 'user' as const, content: 'Explain arrays' }], maxTokens: 200, profile: 'fast' as const }

function mockResponse(parts: string[]) {
  vi.stubEnv('GROQ_API_KEY', 'test-key')
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new ReadableStream({
    start(controller) {
      for (const part of parts) controller.enqueue(new TextEncoder().encode(part))
      controller.close()
    },
  }))))
}

async function collect(signal?: AbortSignal) {
  let result = ''
  for await (const token of streamGroqChat({ ...payload, signal })) result += token
  return result
}

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('Groq tutor stream', () => {
  it('handles split events and a terminal marker without a newline', async () => {
    mockResponse(['data: {"choices":[{"delta":{"content":"Ar', 'rays"}}]}\n\ndata: [DONE]'])
    await expect(collect()).resolves.toBe('Arrays')
  })

  it('rejects an interrupted stream instead of saving a partial answer', async () => {
    mockResponse(['data: {"choices":[{"delta":{"content":"Partial"}}]}\n'])
    await expect(collect()).rejects.toMatchObject({ code: 'INCOMPLETE_AI_STREAM', retryable: true })
  })

  it('rejects upstream errors rather than treating them as a completed answer', async () => {
    mockResponse(['data: {"error":{"message":"provider failure"}}\n\ndata: [DONE]\n'])
    await expect(collect()).rejects.toMatchObject({ code: 'AI_STREAM_ERROR' })
  })

  it('forwards an already-aborted caller signal', async () => {
    vi.stubEnv('GROQ_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => {
      expect(init.signal.aborted).toBe(true)
      throw new DOMException('Aborted', 'AbortError')
    }))
    const controller = new AbortController()
    controller.abort()
    await expect(collect(controller.signal)).rejects.toMatchObject({ code: 'REQUEST_ABORTED' })
  })
})
