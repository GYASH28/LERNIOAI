import 'server-only'

import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { ApiError, requireUser, withApi } from '@/lib/auth'
import { parseBody, tutorChatSchema } from '@/lib/schemas'
import { checkRateLimit } from '@/lib/rate-limit'
import { rateLimitKey } from '@/lib/rate-limit-key'
import { awardXp } from '@/lib/xp'
import {
  retrieveLessonContext,
  chunksToCitations,
  chunksToContextBlock,
} from '@/lib/ai/retrieval'
import {
  mapCitationsToAnswer,
  type Citation,
  type TutorMessage as ProviderMessage,
} from '@/lib/ai/provider'
import { tutorFollowUpMode, tutorRetrievalQuery } from '@/lib/ai/tutor-follow-up'
import { GroqStreamError, streamGroqChat } from '@/lib/ai/groq-stream'
import { GatewayFailure } from '@/lib/leo/inference/gateway'
import { isStudyTodayRequest, readStudyToday } from '@/lib/leo/tools/study-today'
import { adaptiveTeachingHint, isTutorGreeting, resolveTutorLabLink } from '@/lib/leo/tools/lab-links'
import { tutorMemoryForTurn } from '@/lib/leo/memory/service'
import { extractStudentMemory, memoryRecall } from '@/lib/leo/memory/policy'
import { formatPlannerProposal, isPlannerRequest, parsePlannerProposal } from '@/lib/leo/tools/planner-intent'
import { academicToolRequest, runAcademicRead } from '@/lib/leo/tools/academic'
import { budgetTutorHistory } from '@/lib/leo/core/context'
import { tutorStudentContext } from '@/lib/leo/student/context'
import { getLeoGateway, isLeoGatewayEnabled, isLeoStudyToolsEnabled } from '@/lib/leo/inference/runtime'
import { getStudentLearningScope, isSubjectIdInLearningScope, subjectIdsForLearningScope, findScopedTopic, findScopedUnit } from '@/features/learning/server/get-student-learning-scope'
import {
  buildTutorSystemPrompt,
  createTutorSessionTitle,
  tutorMaxTokens,
  tutorModelProfile,
} from '@/lib/ai/tutor-runtime'
import { encodeTutorStreamEvent, type TutorStreamEvent } from '@/lib/ai/stream-protocol'
import { DEMO_TUTOR_SESSIONS, isDemoMode } from '@/lib/demo-fixtures'
import type { TutorMessage, TutorSession } from '@/lib/types'

interface ChatBody {
  sessionId: string
  clientMessageId: string
  message: string
  mode?: string
  subjectName?: string
  unitTitle?: string
  topicTitle?: string
}

interface ResolvedTutorSession {
  id: string
  userId?: string
  title: string
  subjectId?: string | null
  unitNumber?: number | null
  topicId?: string | null
  messages: Array<{ role: string; content: string; clientMessageId?: string | null; createdAt?: Date }>
}

type SafeStoredMessage = {
  id: string
  role: string
  content: string
  mode: string | null
  groundingStatus: string | null
  citations: string | null
  followUps: string | null
  feedback: string | null
}

const encoder = new TextEncoder()

const safeMessageSelect = {
  id: true,
  role: true,
  content: true,
  mode: true,
  groundingStatus: true,
  citations: true,
  followUps: true,
  feedback: true,
} as const

export async function handleTutorStream(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser()
    const body = (await parseBody(req, tutorChatSchema, {
      maxBytes: 32 * 1024,
    })) as ChatBody
    const cleanMessage = body.message.trim()
    const requestedMode = body.mode || 'explain_simple'
    const mode = tutorFollowUpMode(cleanMessage) || requestedMode
    const demo = isDemoMode()

    const session = demo
      ? resolveDemoSession(body.sessionId)
      : await resolvePersistedSession(body.sessionId)

    if (!session || (!demo && session.userId !== user.id)) {
      throw new ApiError('NOT_FOUND', 'Tutor session not found.', 404, false)
    }

    const learningScope = await getStudentLearningScope(user.id)
    if (!demo && session.subjectId && (
      !isSubjectIdInLearningScope(learningScope,session.subjectId) ||
      (session.unitNumber && !await findScopedUnit(learningScope!,{subjectId:session.subjectId,unitNumber:session.unitNumber})) ||
      (session.topicId && !await findScopedTopic(learningScope!,{subjectId:session.subjectId,unitNumber:session.unitNumber,topicId:session.topicId}))
    )) throw new ApiError('NOT_FOUND','Tutor session not found.',404,false)

    let idempotencySupported = !demo
    let resumeCreatedAt: Date | undefined

    if (!demo) {
      try {
        const existingUser = await db.tutorMessage.findFirst({
          where: { sessionId:body.sessionId, role:'user', clientMessageId:body.clientMessageId },
          select: { id:true, createdAt:true, content:true, mode:true },
        })
        if (existingUser && (existingUser.content!==cleanMessage || existingUser.mode!==requestedMode)) {
          throw new ApiError('REQUEST_MISMATCH','This request ID belongs to a different tutor message.',409,false)
        }
        const existingAssistant = await db.tutorMessage.findFirst({
          where: {
            sessionId: body.sessionId,
            role: 'assistant',
            clientMessageId: body.clientMessageId,
            OR:[{groundingStatus:null},{groundingStatus:{not:'interrupted'}}],
          },
          orderBy: { createdAt: 'desc' },
          select: safeMessageSelect,
        })

        if (existingAssistant) {
          return completedStream({
            message: toTutorMessage(existingAssistant, body.clientMessageId),
            sessionTitle: session.title,
            deduplicated: true,
          })
        }

        resumeCreatedAt = existingUser?.createdAt
      } catch (error) {
        if (isMissingClientMessageIdColumn(error)) {
          idempotencySupported = false
          console.warn('[tutor/stream] clientMessageId column is not deployed yet; using compatibility mode')
        } else {
          throw error
        }
      }
    }

    const limiter = await checkRateLimit({
      action: 'ai_tutor_stream',
      identifier: user.id,
      limit: 45,
      windowMs: 60 * 60 * 1000,
    })
    if (!limiter.allowed) {
      throw new ApiError(
        'RATE_LIMITED',
        `LEO has reached the hourly learning limit. Try again in ${limiter.retryAfterSec} seconds.`,
        429,
        true,
      )
    }

    let attemptLease: {key:string; resetAt:Date} | undefined
    if (!demo && idempotencySupported) {
      const action='ai_tutor_message_attempt'
      const identifier=JSON.stringify([user.id,body.sessionId,body.clientMessageId])
      const attempt=await checkRateLimit({action,identifier,limit:1,windowMs:65_000})
      if (!attempt.allowed) throw new ApiError('REQUEST_IN_PROGRESS',
        `This tutor request is still settling. Retry in ${attempt.retryAfterSec} seconds.`,409,true)
      if (attempt.backend==='database') attemptLease={key:rateLimitKey(action,identifier),resetAt:attempt.resetAt}
    }
    let persistenceAvailable = !demo

    if (!demo) {
      try {
        if (!resumeCreatedAt) await createUserMessage({
          sessionId: body.sessionId,
          clientMessageId: body.clientMessageId,
          content: cleanMessage,
          mode: requestedMode,
          includeClientMessageId: idempotencySupported,
        })
      } catch (error) {
        if (idempotencySupported && isMissingClientMessageIdColumn(error)) {
          idempotencySupported = false
          await createUserMessage({
            sessionId: body.sessionId,
            clientMessageId: body.clientMessageId,
            content: cleanMessage,
            mode: requestedMode,
            includeClientMessageId: false,
          })
        } else {
          if (isLeoStudyToolsEnabled()) throw new ApiError('PERSISTENCE_UNAVAILABLE','LEO could not save your question. Please retry.',503,true)
          persistenceAvailable = false
          console.error('[tutor/stream] user message persistence unavailable; continuing ephemerally', error)
        }
      }
    }

    const eligibleHistory = session.messages.filter(row=>row.clientMessageId!==body.clientMessageId &&
      (!resumeCreatedAt || !row.createdAt || row.createdAt<resumeCreatedAt))
    const leo=isLeoGatewayEnabled()
    const studyTools=isLeoStudyToolsEnabled()
    const memoryCommand=studyTools&&!demo&&(memoryRecall(cleanMessage)||extractStudentMemory(cleanMessage)?.explicit===true)
    const planner=studyTools&&!demo&&idempotencySupported&&isPlannerRequest(cleanMessage)
    const plannerProposal=planner?parsePlannerProposal(cleanMessage):null
    const academicTool=studyTools&&!demo?academicToolRequest(cleanMessage):null
    const labLink=studyTools?resolveTutorLabLink(cleanMessage):null
    const isGreeting=isLeoGatewayEnabled()&&isTutorGreeting(cleanMessage)
    const studyToday=!demo&&studyTools&&isStudyTodayRequest(cleanMessage)
    let chunks: Awaited<ReturnType<typeof retrieveLessonContext>> = []
    try {
      if (!labLink && !isGreeting && !studyToday && !memoryCommand && !academicTool && !planner) chunks = await retrieveLessonContext({
        subjectId: session.subjectId ?? undefined,
        unitNumber: session.unitNumber ?? undefined,
        topicId: session.topicId ?? undefined,
        subjectName: session.subjectId ? undefined : body.subjectName,
        unitTitle: session.unitNumber ? undefined : body.unitTitle,
        topicTitle: session.topicId ? undefined : body.topicTitle,
        allowedSubjectIds: subjectIdsForLearningScope(learningScope),
        ...(studyTools?{query:tutorRetrievalQuery(cleanMessage,eligibleHistory)}:{}),
      })
    } catch (error) {
      console.error('[tutor/stream] course retrieval unavailable; continuing with general knowledge', error)
    }

    if (studyTools) {
      let bytes=0
      const encoder=new TextEncoder()
      chunks=chunks.filter(chunk=>{
        const cost=encoder.encode(chunk.snippet).byteLength+160
        if (bytes+cost>4600) return false
        bytes+=cost
        return true
      })
    }
    const contextBlock = chunksToContextBlock(chunks)
    const citations: Citation[] = chunksToCitations(chunks)
    const primaryCitation = citations[0]
    const studentContext = !demo && isLeoGatewayEnabled() ? await tutorStudentContext({
      userId:user.id,scope:learningScope,mode,topicId:session.topicId,
    }) : ''
    const academicContext = [
      studentContext,
      adaptiveTeachingHint(cleanMessage),
      primaryCitation?.subject || body.subjectName
        ? `Subject: ${primaryCitation?.subject || body.subjectName}`
        : '',
      primaryCitation?.unit || body.unitTitle
        ? `Unit: ${primaryCitation?.unit || body.unitTitle}`
        : '',
      primaryCitation?.topic || body.topicTitle
        ? `Topic: ${primaryCitation?.topic || body.topicTitle}`
        : '',
    ]
      .filter(Boolean)
      .join('\n')

    const history: ProviderMessage[] = eligibleHistory.slice()
      .reverse()
      .map((stored) => ({
        role: stored.role === 'assistant' ? 'assistant' : 'user',
        content: stored.content,
      }))
    const modelProfile = tutorModelProfile(mode)
    const requestId = crypto.randomUUID()
    const startedAt = Date.now()
    const cancellation = new AbortController()
    const streamSignal = AbortSignal.any([req.signal,cancellation.signal])

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let content = ''
        let firstTokenAt: number | null = null
        let publicInference=false

        const push = (event: TutorStreamEvent) => {
          if (!streamSignal.aborted) controller.enqueue(encoder.encode(encodeTutorStreamEvent(event)))
        }

        push({ type: 'meta', requestId, modelProfile, startedAt })

        try {
          const publish = (token: string) => {
            if (!firstTokenAt) firstTokenAt = Date.now()
            content += token
            push({ type: 'delta', text: token })
          }
          const memory = studyTools && !demo && !labLink && !studyToday && !isGreeting && !academicTool && !planner
            ? await tutorMemoryForTurn({userId:user.id,sessionId:session.id,message:cleanMessage,mode,allowCapture:idempotencySupported&&persistenceAvailable&&!resumeCreatedAt})
              .catch(()=>({context:'',reply:memoryCommand?'Tutor memory is temporarily unavailable. Nothing was confirmed saved. Please retry.':null}))
            : {context:'',reply:null}
          const inference = {
            systemPrompt:buildTutorSystemPrompt({mode,
              academicContext:[academicContext,leo?memory.context:''].filter(Boolean).join('\n'),
              contextBlock,citations,leo:studyTools}),
            messages: [...(leo?budgetTutorHistory(history):history), { role: 'user' as const, content: cleanMessage }],
            maxTokens: tutorMaxTokens(mode),
            signal: streamSignal,
          }
          if (planner) {
            publish(plannerProposal?formatPlannerProposal(plannerProposal):
              'Use this format: “Add to my planner: Review recursion; YYYY-MM-DD; 25 min”. Pick a current or future date and 5–180 minutes. I’ll ask before saving.')
          } else if (memory.reply) {
            publish(memory.reply)
          } else if (academicTool) {
            const result = await runAcademicRead(academicTool,{userId:user.id,scope:learningScope,subjectId:session.subjectId,topicId:session.topicId})
              .catch(()=> 'I couldn’t check the Lernio records just now. Please retry; I don’t want to guess.')
            publish(result)
          } else if (labLink) {
            publish(`Here’s Lernio’s [${labLink.label}](${labLink.path}).`)
          } else if (studyToday) {
            publish(await readStudyToday({userId:user.id,scope:learningScope}))
          } else if (isLeoGatewayEnabled()) {
            const result=await getLeoGateway().generate({ ...inference, mode },publish)
            publicInference=result?.provider==='gemini'
          } else {
            for await (const token of streamGroqChat({ ...inference, profile: modelProfile, recoverEmpty: true })) publish(token)
          }
          const finalContent = content.trim()
          if (!finalContent) {
            throw new GroqStreamError(
              'EMPTY_AI_RESPONSE',
              502,
              true,
              'LEO couldn’t generate a reply. Your question is still here; try again.',
            )
          }

          const grounded = mapCitationsToAnswer(finalContent,publicInference?[]:citations)
          const groundingStatus=plannerProposal?'planner_preview':grounded.groundingStatus
          const followUps = planner?[]:buildFollowUps(mode, primaryCitation?.topic || body.topicTitle)
          const shouldRename = !session.title || session.title === 'New session'
          const sessionTitle = shouldRename
            ? createTutorSessionTitle(cleanMessage)
            : session.title

          let saved: TutorMessage = {
            id: `ephemeral-assistant-${requestId}`,
            clientMessageId: body.clientMessageId,
            role: 'assistant',
            content: grounded.content,
            mode,
            groundingStatus,
            citations: grounded.citations.length
              ? JSON.stringify(grounded.citations)
              : null,
            followUps: JSON.stringify(followUps),
          }
          let persisted = false

          if (demo) {
            saved.id = `demo-assistant-${Date.now()}`
          } else if (persistenceAvailable) {
            try {
              const result = await persistAssistant({
                sessionId: body.sessionId,
                clientMessageId: body.clientMessageId,
                mode,
                content: grounded.content,
                groundingStatus,
                citations: saved.citations ?? null,
                followUps: saved.followUps ?? null,
                sessionTitle,
                shouldRename,
                includeClientMessageId: idempotencySupported,
              })
              saved = toTutorMessage(result, body.clientMessageId)
              persisted = true
            } catch (error) {
              if (idempotencySupported && isMissingClientMessageIdColumn(error)) {
                try {
                  const result = await persistAssistant({
                    sessionId: body.sessionId,
                    clientMessageId: body.clientMessageId,
                    mode,
                    content: grounded.content,
                    groundingStatus,
                    citations: saved.citations ?? null,
                    followUps: saved.followUps ?? null,
                    sessionTitle,
                    shouldRename,
                    includeClientMessageId: false,
                  })
                  saved = toTutorMessage(result, body.clientMessageId)
                  persisted = true
                } catch (retryError) {
                  console.error('[tutor/stream] compatibility persistence failed; returning ephemeral answer', retryError)
                }
              } else {
                console.error('[tutor/stream] assistant persistence failed; returning ephemeral answer', error)
              }
            }
          }

          if (persisted) {
            await awardXp({
              userId: user.id,
              eventType: 'tutor_interaction',
              amount: 5,
              idempotencyKey: `tutor_message:${body.sessionId}:${body.clientMessageId}`,
              sourceId: saved.id,
            }).catch((error) => {
              console.error('[tutor/stream] XP award failed after successful response', error)
            })
          }

          if (plannerProposal&&!persisted) throw new GatewayFailure('outage')

          push({
            type: 'done',
            message: saved,
            sessionTitle,
            firstTokenMs: firstTokenAt ? firstTokenAt - startedAt : undefined,
            totalMs: Date.now() - startedAt,
          })
        } catch (error) {
          // Retain the student's prompt on every outcome. A partial answer never
          // emits a done event and cannot be mistaken for a saved completion.
          const clientAborted = streamSignal.aborted
          if (!demo && persistenceAvailable && idempotencySupported && content.trim() && isLeoGatewayEnabled()) {
            const partial = { sessionId:body.sessionId,clientMessageId:body.clientMessageId,role:'assistant',mode,
              content:content.trim(),groundingStatus:'interrupted' }
            await db.tutorMessage.upsert({
              where:{sessionId_role_clientMessageId:{sessionId:partial.sessionId,role:partial.role,clientMessageId:partial.clientMessageId}},
              create:partial, update:{content:partial.content,groundingStatus:partial.groundingStatus,citations:null,followUps:null},
            }).catch(()=>{})
          }
          if (!clientAborted) {
            push(normaliseStreamError(error, requestId))
          }
        } finally {
          if (attemptLease) await db.rateLimitBucket.deleteMany({where:attemptLease}).catch(()=>{})
          if (!streamSignal.aborted) {
            try { controller.close() } catch { /* Reader already stopped. */ }
          }
        }
      },
      cancel() { cancellation.abort('reader_cancelled') },
    })

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'X-Accel-Buffering': 'no',
        Connection: 'keep-alive',
      },
    })
  })
}

async function resolvePersistedSession(sessionId: string): Promise<ResolvedTutorSession | null> {
  const session = await db.tutorSession.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      userId: true,
      title: true,
      subjectId: true,
      unitNumber: true,
      topicId: true,
      messages: {
        where: { role: { in: ['user', 'assistant'] }, OR:[{groundingStatus:null},{groundingStatus:{not:'interrupted'}}] },
        orderBy: { createdAt: 'desc' },
        take: 16,
        select: { role: true, content: true, createdAt: true },
      },
    },
  })
  if (!session) return null
  return session
}

async function createUserMessage(input: {
  sessionId: string
  clientMessageId: string
  content: string
  mode: string
  includeClientMessageId: boolean
}) {
  const stored = await db.tutorMessage.create({
    data: {
      sessionId: input.sessionId,
      role: 'user',
      content: input.content,
      mode: input.mode,
      ...(input.includeClientMessageId
        ? { clientMessageId: input.clientMessageId }
        : {}),
    },
    select: { id: true },
  })
  return stored.id
}

async function persistAssistant(input: {
  sessionId: string
  clientMessageId: string
  mode: string
  content: string
  groundingStatus: string
  citations: string | null
  followUps: string | null
  sessionTitle: string
  shouldRename: boolean
  includeClientMessageId: boolean
}): Promise<SafeStoredMessage> {
  return db.$transaction(async (tx) => {
    const content = {
      content: input.content,
      mode: input.mode,
      groundingStatus: input.groundingStatus,
      citations: input.citations,
      followUps: input.followUps,
    }
    const assistant = input.includeClientMessageId ? await tx.tutorMessage.upsert({
      where:{sessionId_role_clientMessageId:{sessionId:input.sessionId,role:'assistant',clientMessageId:input.clientMessageId}},
      create:{sessionId:input.sessionId,role:'assistant',clientMessageId:input.clientMessageId,...content},
      update:content,
      select:safeMessageSelect,
    }) : await tx.tutorMessage.create({
      data:{sessionId:input.sessionId,role:'assistant',...content},
      select:safeMessageSelect,
    })

    await tx.tutorSession.update({
      where: { id: input.sessionId },
      data: {
        mode: input.mode,
        ...(input.shouldRename ? { title: input.sessionTitle } : {}),
        updatedAt: new Date(),
      },
    })

    return assistant
  })
}

function toTutorMessage(message: SafeStoredMessage, clientMessageId: string): TutorMessage {
  return {
    id: message.id,
    clientMessageId,
    role: message.role,
    content: message.content,
    mode: message.mode,
    groundingStatus: message.groundingStatus,
    citations: message.citations,
    followUps: message.followUps,
    feedback: message.feedback,
  }
}

function isMissingClientMessageIdColumn(error: unknown) {
  if (!error || typeof error !== 'object') return false
  const candidate = error as {
    code?: unknown
    message?: unknown
    meta?: { column?: unknown; field_name?: unknown }
  }
  if (candidate.code !== 'P2022') return false
  const detail = [candidate.message, candidate.meta?.column, candidate.meta?.field_name]
    .filter((value): value is string => typeof value === 'string')
    .join(' ')
  return /clientMessageId/i.test(detail)
}

function resolveDemoSession(sessionId: string): ResolvedTutorSession | null {
  const fixture = (DEMO_TUTOR_SESSIONS as TutorSession[]).find(
    (item) => item.id === sessionId,
  )
  if (fixture) {
    return {
      id: fixture.id,
      title: fixture.title,
      subjectId: fixture.subjectId,
      unitNumber: fixture.unitNumber,
      topicId: fixture.topicId,
      messages: (fixture.messages || []).map((message) => ({
        role: message.role,
        content: message.content,
      })),
    }
  }
  if (!sessionId.startsWith('demo-session-')) return null
  return {
    id: sessionId,
    title: 'New session',
    messages: [],
  }
}

function buildFollowUps(mode: string, topic?: string) {
  const subject = topic ? ` about ${topic}` : ''
  if (mode === 'hint_only') return ['Give me one more hint', 'Now show the full solution']
  if (mode === 'ask_me' || mode === 'conduct_viva') {
    return ['Ask the next question', 'Explain the previous answer']
  }
  if (mode === 'debug_code') return ['Show the corrected code', 'Explain the time complexity']
  if (mode === 'exam_answer') {
    return ['Convert this into 3-mark notes', 'Give me a diagram description']
  }
  return [`Quiz me${subject}`, 'Create short revision notes', 'Explain with another example']
}

function normaliseStreamError(
  error: unknown,
  requestId: string,
): Extract<TutorStreamEvent, { type: 'error' }> {
  if (error instanceof GatewayFailure) {
    return {
      type:'error',
      code:'AI_'+error.kind.toUpperCase(),
      message:error.kind==='quota'
        ? 'LEO has reached its current AI limit. Your question is saved; try again shortly.'
        : 'LEO could not finish this answer. Your question is saved; please retry.',
      retryable:error.kind!=='cancelled',
      requestId,
    }
  }
  if (error instanceof GroqStreamError) {
    return {
      type: 'error',
      code: error.code,
      message: error.message,
      retryable: error.retryable,
      requestId,
    }
  }

  console.error('[tutor/stream] unexpected error', error)
  return {
    type: 'error',
    code: 'AI_STREAM_FAILED',
    message: 'LEO could not complete the response. Please retry.',
    retryable: true,
    requestId,
  }
}

function completedStream(input: {
  message: TutorMessage
  sessionTitle?: string
  deduplicated: boolean
}) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(
        encoder.encode(
          encodeTutorStreamEvent({
            type: 'done',
            message: input.message,
            sessionTitle: input.sessionTitle,
            totalMs: 0,
            deduplicated: input.deduplicated,
          }),
        ),
      )
      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Accel-Buffering': 'no',
    },
  })
}
