import 'server-only'

import type { TutorMessage } from '@/lib/ai/provider'
import type { TutorModelProfile } from '@/lib/ai/tutor-runtime'

const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_QUALITY_MODEL = 'llama-3.3-70b-versatile'
const DEFAULT_FAST_MODEL = 'llama-3.1-8b-instant'

export class GroqStreamError extends Error {
  constructor(
    public code: string,
    public status: number,
    public retryable: boolean,
    message: string,
  ) {
    super(message)
    this.name = 'GroqStreamError'
  }
}

export function getGroqRuntimeStatus() {
  return {
    configured: Boolean(process.env.GROQ_API_KEY?.trim()),
    qualityModel: process.env.GROQ_MODEL?.trim() || DEFAULT_QUALITY_MODEL,
    fastModel: process.env.GROQ_FAST_MODEL?.trim() || DEFAULT_FAST_MODEL,
  }
}

export async function* streamGroqChat(input: {
  systemPrompt: string
  messages: TutorMessage[]
  maxTokens: number
  profile: TutorModelProfile
  signal?: AbortSignal
}): AsyncGenerator<string> {
  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) {
    throw new GroqStreamError(
      'AI_NOT_CONFIGURED',
      503,
      false,
      'LEO is not configured on this deployment yet. Add GROQ_API_KEY to the active Vercel project.',
    )
  }

  const model =
    input.profile === 'quality'
      ? process.env.GROQ_MODEL?.trim() || DEFAULT_QUALITY_MODEL
      : process.env.GROQ_FAST_MODEL?.trim() || DEFAULT_FAST_MODEL

  const timeoutMs = readPositiveInt(process.env.GROQ_TIMEOUT_MS, 35_000, 8_000, 55_000)
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort('timeout'), timeoutMs)
  const abortFromCaller = () => controller.abort('external_abort')
  input.signal?.addEventListener('abort', abortFromCaller, { once: true })
  if (input.signal?.aborted) abortFromCaller()

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: input.systemPrompt },
          ...normaliseMessages(input.messages),
        ],
        temperature: 0.3,
        top_p: 0.9,
        max_completion_tokens: Math.max(128, Math.min(input.maxTokens, 4000)),
        stream: true,
      }),
      cache: 'no-store',
      signal: controller.signal,
    })

    if (!response.ok) {
      const detail = (await response.text().catch(() => '')).slice(0, 400)
      const retryable = response.status === 408 || response.status === 409 || response.status === 429 || response.status >= 500
      throw new GroqStreamError(
        `GROQ_HTTP_${response.status}`,
        response.status,
        retryable,
        safeProviderMessage(response.status, detail),
      )
    }

    if (!response.body) {
      throw new GroqStreamError('EMPTY_STREAM', 502, true, 'LEO received an empty response. Please try again.')
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let terminal = false
    let finishedReading = false

    function parseLine(rawLine: string): string | undefined {
      const line = rawLine.trim()
      if (!line.startsWith('data:')) return
      const data = line.slice(5).trim()
      if (data === '[DONE]') {
        terminal = true
        return
      }
      if (!data) return
      let event: { choices?: Array<{ delta?: { content?: string | null } }>; error?: unknown }
      try {
        event = JSON.parse(data)
      } catch {
        throw new GroqStreamError('INVALID_AI_STREAM', 502, true, 'LEO received an invalid response. Please retry.')
      }
      if (event.error) {
        throw new GroqStreamError('AI_STREAM_ERROR', 502, true, 'LEO could not finish the response. Please retry.')
      }
      return event.choices?.[0]?.delta?.content ?? undefined
    }

    try {
      while (!terminal) {
        const { done, value } = await reader.read()
        if (done) {
          finishedReading = true
          buffer += decoder.decode()
          if (buffer.trim()) {
            const token = parseLine(buffer)
            if (token) yield token
          }
          break
        }
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          const token = parseLine(line)
          if (token) yield token
          if (terminal) break
        }
      }
      if (!terminal) {
        throw new GroqStreamError('INCOMPLETE_AI_STREAM', 502, true, 'LEO was interrupted before finishing. Please retry.')
      }
    } finally {
      if (!finishedReading) await reader.cancel().catch(() => {})
      reader.releaseLock()
    }
  } catch (error) {
    if (error instanceof GroqStreamError) throw error
    if (input.signal?.aborted) {
      throw new GroqStreamError('REQUEST_ABORTED', 499, false, 'The response was stopped.')
    }
    if (controller.signal.aborted) {
      throw new GroqStreamError('AI_TIMEOUT', 504, true, 'LEO took too long to respond. Please retry.')
    }
    throw new GroqStreamError('AI_NETWORK_ERROR', 502, true, 'LEO could not reach the learning engine. Please retry.')
  } finally {
    clearTimeout(timeout)
    input.signal?.removeEventListener('abort', abortFromCaller)
  }
}

function normaliseMessages(messages: TutorMessage[]) {
  const recent = messages.slice(-14)
  const output: Array<{ role: 'user' | 'assistant'; content: string }> = []
  let totalChars = 0

  for (const message of recent.reverse()) {
    const content = message.content.trim().slice(0, 12_000)
    if (!content) continue
    if (totalChars + content.length > 42_000) break
    output.unshift({ role: message.role, content })
    totalChars += content.length
  }

  return output
}

function safeProviderMessage(status: number, detail: string) {
  if (status === 401 || status === 403) {
    return 'LEO cannot authenticate with the AI provider. Check GROQ_API_KEY on the active deployment.'
  }
  if (status === 404 || /model/i.test(detail)) {
    return 'LEO\'s configured model is unavailable. Check GROQ_MODEL and GROQ_FAST_MODEL.'
  }
  if (status === 429) return 'LEO is receiving too many requests. Please retry shortly.'
  if (status >= 500) return 'The AI provider is temporarily unavailable. Please retry.'
  return 'LEO could not complete this request. Please try again.'
}

function readPositiveInt(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? '', 10)
  if (!Number.isFinite(parsed)) return fallback
  return Math.max(min, Math.min(max, parsed))
}
