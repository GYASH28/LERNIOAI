import { NextRequest } from 'next/server'
import { db } from '@/lib/db'
import { requireUser, withApi, okResponse, ApiError } from '@/lib/auth'
import { parseBody, tutorChatSchema } from '@/lib/schemas'
import { awardXp } from '@/lib/xp'
import { checkRateLimit } from '@/lib/rate-limit'
import { rateLimitKey } from '@/lib/rate-limit-key'
import {
  retrieveLessonContext,
  chunksToCitations,
  chunksToContextBlock,
} from '@/lib/ai/retrieval'
import { budgetTutorHistory } from '@/lib/leo/core/context'
import { tutorMemoryForTurn } from '@/lib/leo/memory/service'
import { extractStudentMemory, memoryRecall } from '@/lib/leo/memory/policy'
import { buildTutorSystemPrompt, createTutorSessionTitle } from '@/lib/ai/tutor-runtime'
import { adaptiveTeachingHint, isTutorGreeting } from '@/lib/leo/tools/lab-links'
import { tutorStudentContext } from '@/lib/leo/student/context'
import { isLeoGatewayEnabled, isLeoStudyToolsEnabled } from '@/lib/leo/inference/runtime'
import { getAiProvider, type Citation, type TutorMessage } from '@/lib/ai/provider'
import {
  findScopedTopic,
  findScopedUnit,
  getStudentLearningScope,
  isSubjectIdInLearningScope,
  scopedLessonWhere,
  subjectIdsForLearningScope,
} from '@/features/learning/server/get-student-learning-scope'

export const runtime = 'nodejs'
export const maxDuration = 60

interface ChatBody {
  sessionId: string
  clientMessageId: string
  message: string
  mode?: string
  lessonId?: string
  subjectName?: string
  unitTitle?: string
  topicTitle?: string
}

export async function POST(req: NextRequest) {
  return withApi(async () => {
    const user = await requireUser()
    const body = (await parseBody(req, tutorChatSchema)) as ChatBody

    const { sessionId, clientMessageId, message, lessonId, subjectName, unitTitle, topicTitle } = body
    const mode = body.mode || 'explain_simple'
    const leo=isLeoGatewayEnabled()
    const studyTools=isLeoStudyToolsEnabled()
    const clean=message.trim()

    const session = await db.tutorSession.findUnique({
      where: { id: sessionId },
      include: {
        messages: {
          where: { role: { in: ['user', 'assistant'] }, OR:[{groundingStatus:null},{groundingStatus:{not:'interrupted'}}] },
          orderBy: { createdAt: 'desc' },
          take: 16,
        },
      },
    })
    if (!session || session.userId !== user.id) {
      throw new ApiError('NOT_FOUND', 'Tutor session not found.', 404, false)
    }
    const learningScope = await getStudentLearningScope(user.id)
    if (session.subjectId && !isSubjectIdInLearningScope(learningScope, session.subjectId)) {
      throw new ApiError('NOT_FOUND', 'Tutor session not found.', 404, false)
    }
    if (session.subjectId && session.unitNumber) {
      const unit = await findScopedUnit(learningScope!, {
        subjectId: session.subjectId,
        unitNumber: session.unitNumber,
      })
      if (!unit) {
        throw new ApiError('NOT_FOUND', 'Tutor session not found.', 404, false)
      }
    }
    if (session.topicId) {
      const topic = await findScopedTopic(learningScope!, {
        topicId: session.topicId,
        subjectId: session.subjectId,
        unitNumber: session.unitNumber,
      })
      if (!topic) {
        throw new ApiError('NOT_FOUND', 'Tutor session not found.', 404, false)
      }
    }
    if (lessonId) {
      const lesson = await db.lesson.findFirst({
        where: {
          id: lessonId,
          AND: [
            scopedLessonWhere(learningScope!),
            session.subjectId
              ? {
                  OR: [
                    { unit: { subjectId: session.subjectId } },
                    { topic: { unit: { subjectId: session.subjectId } } },
                  ],
                }
              : {},
            session.unitNumber
              ? {
                  OR: [
                    { unit: { number: session.unitNumber } },
                    { topic: { unit: { number: session.unitNumber } } },
                  ],
                }
              : {},
            session.topicId ? { topicId: session.topicId } : {},
          ],
        },
        select: { id: true, title: true },
      })
      if (!lesson) {
        throw new ApiError('NOT_FOUND', 'Lesson not found.', 404, false)
      }
    }

    const existingUserMessage = await db.tutorMessage.findFirst({
      where: { sessionId, role: 'user', clientMessageId },
    })
    if (existingUserMessage && (existingUserMessage.content!==message.trim() || existingUserMessage.mode!==mode)) {
      throw new ApiError('REQUEST_MISMATCH','This request ID belongs to a different tutor message.',409,false)
    }

    const existingAssistant = await db.tutorMessage.findFirst({
      where: { sessionId, role: 'assistant', clientMessageId, OR:[{groundingStatus:null},{groundingStatus:{not:'interrupted'}}] },
      orderBy: { createdAt: 'desc' },
    })
    if (existingAssistant) {
      return okResponse({
        message: existingAssistant,
        sessionTitle: session.title,
        fallback: false,
        deduplicated: true,
      })
    }

    const limiter = await checkRateLimit({
      action: 'ai_tutor_chat',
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

    const attemptAction='ai_tutor_message_attempt'
    const attemptIdentifier=JSON.stringify([user.id,sessionId,clientMessageId])
    const attempt=await checkRateLimit({action:attemptAction,identifier:attemptIdentifier,limit:1,windowMs:65_000})
    if (!attempt.allowed) throw new ApiError('REQUEST_IN_PROGRESS',
      `This tutor request is still settling. Retry in ${attempt.retryAfterSec} seconds.`,409,true)

    try {
      if (!existingUserMessage) await db.tutorMessage.create({
        data: { sessionId, clientMessageId, role: 'user', content: message.trim(), mode },
      })

      const memoryCommand=leo&&(memoryRecall(clean)||extractStudentMemory(clean)?.explicit===true)
      const memory=leo&&!isTutorGreeting(clean)
        ? await tutorMemoryForTurn({userId:user.id,sessionId,message:clean,mode,allowCapture:!existingUserMessage}).catch(()=>({
          context:'',reply:memoryCommand?'Tutor memory is temporarily unavailable. Nothing was confirmed saved. Please retry.':null,
        }))
        : {context:'',reply:null}
      const chunks = (leo&&(memory.reply||isTutorGreeting(clean))) ? [] : await retrieveLessonContext({
        lessonId,
        subjectId: session.subjectId ?? undefined,
        unitNumber: session.unitNumber ?? undefined,
        topicId: session.topicId ?? undefined,
        subjectName: session.subjectId ? undefined : subjectName,
        unitTitle: session.unitNumber ? undefined : unitTitle,
        topicTitle: session.topicId ? undefined : topicTitle,
        allowedSubjectIds: subjectIdsForLearningScope(learningScope),
        ...(studyTools?{query:clean}:{}),
      })
      const contextBlock = chunksToContextBlock(chunks)
      const citations: Citation[] = chunksToCitations(chunks)

      const primaryCitation = citations[0]
      const studentContext = leo ? await tutorStudentContext({
        userId:user.id,scope:learningScope,mode,topicId:session.topicId,
      }) : ''
      const academicContext = [
        studentContext,
        memory.context,
        leo?adaptiveTeachingHint(clean):'',
        primaryCitation?.subject || subjectName ? `Subject: ${primaryCitation?.subject || subjectName}` : '',
        primaryCitation?.unit || unitTitle ? `Unit: ${primaryCitation?.unit || unitTitle}` : '',
        primaryCitation?.topic || topicTitle ? `Topic: ${primaryCitation?.topic || topicTitle}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      const history: TutorMessage[] = session.messages
        .filter(row=>row.clientMessageId!==clientMessageId && (!existingUserMessage || row.createdAt<existingUserMessage.createdAt))
        .reverse()
        .map((stored): TutorMessage => ({
          role: stored.role === 'assistant' ? 'assistant' : 'user',
          content: stored.content,
        }))

      const providerResponse = memory.reply ? {content:memory.reply,groundingStatus:'general',citations:[],followUps:[],usedFallback:false}
        : await getAiProvider().chat({
        systemPrompt:buildTutorSystemPrompt({mode,academicContext,contextBlock,citations,leo:studyTools}),
        messages: [...(leo?budgetTutorHistory(history):history), { role: 'user', content: clean }],
        citations,
        mode,
        maxTokens: mode === 'explain_deep' || mode === 'exam_answer' ? 2400 : 1800,
        signal: req.signal,
      })

      const shouldRename = !session.title || session.title === 'New session'
      if (providerResponse.usedFallback) {
        await db.tutorSession.update({
          where: { id: sessionId },
          data: {
            mode,
            ...(shouldRename ? { title: createTutorSessionTitle(message) } : {}),
            updatedAt: new Date(),
          },
        })
        throw new ApiError(
          'AI_PROVIDER_UNAVAILABLE',
          providerResponse.content,
          503,
          true,
        )
      }

      const answer = {
        content:providerResponse.content,mode,groundingStatus:providerResponse.groundingStatus,
        citations:providerResponse.citations.length?JSON.stringify(providerResponse.citations):null,
        followUps:JSON.stringify(providerResponse.followUps),
      }
      const saved = await db.tutorMessage.upsert({
        where:{sessionId_role_clientMessageId:{sessionId,role:'assistant',clientMessageId}},
        create:{sessionId,role:'assistant',clientMessageId,...answer}, update:answer,
      })

      await db.tutorSession.update({
        where: { id: sessionId },
        data: {
          mode,
          ...(shouldRename ? { title: createTutorSessionTitle(message) } : {}),
          updatedAt: new Date(),
        },
      })

      await awardXp({
        userId: user.id,
        eventType: 'tutor_interaction',
        amount: 5,
        idempotencyKey: `tutor_message:${sessionId}:${clientMessageId}`,
        sourceId: saved.id,
      })

      return okResponse({
        message: saved,
        sessionTitle: shouldRename ? createTutorSessionTitle(message) : session.title,
        fallback: providerResponse.usedFallback,
      })
    } finally {
      if (attempt.backend==='database') await db.rateLimitBucket.deleteMany({
        where:{key:rateLimitKey(attemptAction,attemptIdentifier),resetAt:attempt.resetAt},
      }).catch(()=>{})
    }
  })
}
