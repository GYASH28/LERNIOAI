import 'server-only'
import { checkRateLimit } from '@/lib/rate-limit'
import { campusModels, prepareCampusPrompt } from './provider-policy'
import { createGateway, parseRegistry, GatewayFailure } from './gateway'

let active: ReturnType<typeof createGateway> | undefined

function approvedModels() {
  return campusModels(parseRegistry(process.env.LEO_FREE_MODEL_REGISTRY),{
    groq:process.env.LEO_GROQ_CAMPUS_REVIEWED==='true',
    geminiAdultAudience:process.env.LEO_GEMINI_ADULT_AUDIENCE_REVIEWED==='true',
  })
}

export function isLeoGatewayEnabled(): boolean {
  return process.env.LEO_GATEWAY_ENABLED === 'true'
}

export function isLeoStudyToolsEnabled(): boolean {
  return process.env.LEO_STUDY_TOOLS_ENABLED === 'true' || isLeoGatewayEnabled()
}

export function getLeoGateway() {
  if (!active) {
    let config
    try {
      config = approvedModels()
    } catch {
      throw new GatewayFailure('configuration')
    }
    if (!config.length) throw new GatewayFailure('configuration')
    active = createGateway({
      config,
      prepare:prepareCampusPrompt,
      keys: {
        gemini: process.env.GEMINI_API_KEY?.trim(),
        groq: process.env.GROQ_API_KEY?.trim(),
      },
      reserve: async (model, estimatedTokens) => {
        // Both providers enforce quotas against the project/key, not the learner.
        // The operator must use a dedicated free-tier project and conservative limits.
        const identifier = model.provider + ':' + model.id
        const windows = [
          { action: 'tutor_gateway_minute', limit: model.rpm, windowMs: 60_000 },
          { action: 'tutor_gateway_day', limit: model.rpd, windowMs: 86_400_000 },
          { action: 'tutor_gateway_tokens', limit: model.tpm, windowMs: 60_000, cost: estimatedTokens },
        ]
        for (const window of windows) {
          const result = await checkRateLimit({ ...window, identifier })
          if (!result.allowed || (process.env.NODE_ENV === 'production' && result.backend !== 'database')) {
            return { allowed: false, retryAfterMs: Math.max(1, result.retryAfterSec)*1000 }
          }
        }
        return { allowed: true }
      },
    })
  }
  return active
}


export function isLeoGatewayConfigured(): boolean {
  try {
    return approvedModels().some(model=>model.provider==='groq'
      ?!!process.env.GROQ_API_KEY?.trim():!!process.env.GEMINI_API_KEY?.trim())
  } catch {
    return false
  }
}
