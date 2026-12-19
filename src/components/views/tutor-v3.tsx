'use client'

import Link from 'next/link'
import { studyRoute, tutorStudyContext } from '@/lib/revision/study-route'
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react'
import { TutorReply, TutorSourceCards } from './tutor-reply'
import {
  AlertCircle,
  ArrowDown,
  BookOpen,
  Bookmark,
  Settings2,
  Check,
  ChevronRight,
  ArrowUpRight,
  CornerDownLeft,
  Search,
  Clipboard,
  Loader2,
  MessageSquarePlus,
  RefreshCcw,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { Mascot } from '@/components/mascots/mascot'
import { useAppStore } from '@/store/app-store'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TutorPlannerConfirm } from './tutor-planner-confirm'
import { TutorMemory } from './tutor-memory'
import { TutorPreferences } from './tutor-preferences'
import { useTtsPlayer } from '@/hooks/use-tts-player'
import { tutorFollowUpMode } from '@/lib/ai/tutor-follow-up'
import { consumeTutorStream, type TutorStreamEvent } from '@/lib/ai/stream-protocol'
import { cn } from '@/lib/utils'
import { TUTOR_MODES, type TutorMessage, type TutorMode, type TutorSession } from '@/lib/types'

const QUICK_STARTS: Array<{ title: string; prompt: string; mode: TutorMode }> = [
  {
    title: 'Understand a concept',
    prompt: 'Explain this concept simply with one practical example: ',
    mode: 'explain_simple',
  },
  {
    title: 'Prepare an exam answer',
    prompt: 'Write an exam-ready answer for: ',
    mode: 'exam_answer',
  },
  {
    title: 'Create quick revision notes',
    prompt: 'Create short revision notes for: ',
    mode: 'short_notes',
  },
  {
    title: 'Debug my code',
    prompt: 'Debug this code and explain the smallest correction:\n\n',
    mode: 'debug_code',
  },
]

type AiStatus = 'checking' | 'online' | 'not_configured' | 'offline'
type Phase = 'idle' | 'creating_session' | 'connecting' | 'streaming'

const conversationDate = new Intl.DateTimeFormat('en-IN',{month:'short',day:'numeric',timeZone:'Asia/Kolkata'})

function tutorDate(value:unknown) {
  if (!value) return null
  const at = new Date(String(value))
  if (!Number.isFinite(at.getTime())) return null
  return {iso:at.toISOString(),label:conversationDate.format(at)}
}

function createClientMessageId() {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `msg-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function getApiErrorMessage(payload: unknown, fallback = 'LEO could not answer right now.') {
  if (!payload || typeof payload !== 'object') return fallback
  const error = (payload as { error?: unknown }).error
  if (typeof error === 'string') return error
  if (error && typeof error === 'object') {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string' && message.trim()) return message
  }
  return fallback
}

async function readJson(response: Response) {
  return response.json().catch(() => null) as Promise<unknown>
}

function parseStringArray(value?: string | null) {
  if (!value) return []
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : []
  } catch {
    return []
  }
}

function parseCitations(value?: string | null) {
  if (!value) return []
  try {
    const parsed = JSON.parse(value) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((item) => {
      if (!item || typeof item !== 'object') return []
      const row = item as Record<string, unknown>
      if (typeof row.sourceId!=='string'||typeof row.title!=='string') return []
      const value=(key:string,limit:number)=>typeof row[key]==='string'?(row[key] as string).slice(0,limit):undefined
      return [{sourceId:row.sourceId.slice(0,150),title:row.title.slice(0,160),
        subject:value('subject',100),unit:value('unit',100),location:value('location',100),snippet:value('snippet',250)}]
    })
      .slice(0, 6)
  } catch {
    return []
  }
}

export function TutorView() {
  const { subjects, user } = useAppStore()
  const [sessions, setSessions] = useState<TutorSession[]>([])
  const [sessionId, setSessionId] = useState('')
  const [messages, setMessages] = useState<TutorMessage[]>([])
  const [mode, setMode] = useState<TutorMode>('explain_simple')
  const [subjectId, setSubjectId] = useState('')
  const [studyContext, setStudyContext] = useState(() => tutorStudyContext(''))
  const [draft, setDraft] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [status, setStatus] = useState<AiStatus>('checking')
  const libraryMode = status === 'not_configured' || status === 'offline'
  const [sessionsOpen, setSessionsOpen] = useState(false)
  const historyRef=useRef<HTMLElement|null>(null)
  const historyTrigger=useRef<HTMLButtonElement|null>(null)
  const [threadSearch,setThreadSearch]=useState('')
  const [bookmarkShelf,setBookmarkShelf]=useState<{owner:string; ids:string[]}>({owner:'',ids:[]})
  const [bookmarkError,setBookmarkError]=useState(false)
  const [showSaved,setShowSaved]=useState(false)
  const ownerId=user?.id||''
  const savedIds=bookmarkShelf.owner===ownerId?bookmarkShelf.ids:[]
  const bookmarkKey=ownerId?`lernio-leo-notebook:${encodeURIComponent(ownerId)}`:''

  const [readAnswer,setReadAnswer]=useState<TutorMessage|null>(null)
  const readerRef=useRef<HTMLElement|null>(null)
  const readerTrigger=useRef<HTMLButtonElement|null>(null)
  const [preferencesAvailable,setPreferencesAvailable]=useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const sendingRef = useRef(false)
  const transcriptRef=useRef<HTMLElement|null>(null)
  const anchorNextReply=useRef(false)
  const composerRef = useRef<HTMLTextAreaElement | null>(null)
  const lastPromptRef = useRef('')
  const failedTurn = useRef<{ id: string; sessionId: string; text: string; mode: TutorMode } | null>(null)
  const { playing, loading: voiceLoading, error: voiceError, play, stop: stopVoice } = useTtsPlayer()

  const subject = useMemo(
    () => subjects.find((item) => item.id === subjectId),
    [subjects, subjectId],
  )
  const selectedMode = useMemo(
    () => TUTOR_MODES.find((item) => item.key === mode),
    [mode],
  )
  const activeSession = useMemo(
    () => sessions.find((item) => item.id === sessionId),
    [sessions, sessionId],
  )
  const busy = phase !== 'idle'
  const sessionsShown=sessions.filter(row=>row.title.toLowerCase().includes(threadSearch.toLowerCase().trim()) &&
    (!showSaved || row.messages?.some(item=>savedIds.includes(item.id)) || (row.id===sessionId&&messages.some(item=>savedIds.includes(item.id)))))

  const readCitations=parseCitations(readAnswer?.citations)
  const notebookContext = [
    subject?.name,
    studyContext.label ? (subject ? studyContext.label.split(' · ').slice(1).join(' · ') : studyContext.label) : null,
    activeSession?.title !== 'New session' && activeSession?.title !== studyContext.topic ? activeSession?.title : null,
  ].filter(Boolean).join('  ·  ')
  const statusText = status === 'checking' ? 'Checking' : status !== 'online' ? 'AI offline' :
    user?.semesterNumber ? `Active context: Semester ${user.semesterNumber}` :
    subject ? `Active context: ${subject.code}` : 'Tutor online'


  useEffect(() => {
    if(!bookmarkKey) return
    try {
      const parsed:unknown=JSON.parse(window.localStorage.getItem(bookmarkKey)||'[]')
      setBookmarkShelf({owner:ownerId,ids:Array.isArray(parsed)?parsed.filter((value):value is string=>typeof value==='string').slice(0,300):[]})
    } catch {
      setBookmarkShelf({owner:ownerId,ids:[]})
    }
  },[bookmarkKey,ownerId])

  function toggleBookmark(id:string) {
    if(!bookmarkKey) return
    const next=savedIds.includes(id)?savedIds.filter(value=>value!==id):[id,...savedIds].slice(0,300)
    try {
      window.localStorage.setItem(bookmarkKey,JSON.stringify(next))
      setBookmarkError(false)
      setBookmarkShelf({owner:ownerId,ids:next})
    } catch {
      setBookmarkError(true)
    }
  }

  useEffect(() => {
    let cancelled = false
    const requested = tutorStudyContext(window.location.search)
    setStudyContext(requested)
    if (requested.label) setDraft(`Explain this Lernio topic with one worked example: ${requested.label}`)

    async function initialise() {
      const [sessionsResult, statusResult] = await Promise.allSettled([
        fetch('/api/tutor/session', { cache: 'no-store' }),
        fetch('/api/ai/status', { cache: 'no-store' }),
      ])

      if (cancelled) return

      if (sessionsResult.status === 'fulfilled') {
        const payload = await readJson(sessionsResult.value)
        if (sessionsResult.value.ok && (payload as { ok?: boolean })?.ok) {
          const loaded = ((payload as { data?: TutorSession[] }).data || []) as TutorSession[]
          setSessions(loaded)
          if (!requested.label && loaded[0]) {
            setSessionId(loaded[0].id)
            setMessages(loaded[0].messages || [])
            setMode((loaded[0].mode as TutorMode) || 'explain_simple')
            setSubjectId(loaded[0].subjectId || '')
          }
        } else {
          setError(getApiErrorMessage(payload, 'Could not load your tutor conversations. You can still try starting a new one.'))
        }
      } else {
        setError('Could not load your tutor conversations. Check your connection and try again.')
      }

      if (statusResult.status === 'fulfilled') {
        const payload = await readJson(statusResult.value)
        setPreferencesAvailable((payload as {data?:{preferences?:boolean}})?.data?.preferences === true)
        setStatus(
          (payload as { ok?: boolean; data?: { available?: boolean } })?.ok &&
            (payload as { data?: { available?: boolean } }).data?.available
            ? 'online'
            : (payload as { ok?: boolean })?.ok
              ? 'not_configured'
              : 'offline',
        )
      } else {
        setStatus('offline')
      }
    }

    void initialise()

    return () => {
      cancelled = true
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!studyContext.subject) return
    const match = subjects.find(item => [item.id, item.code, item.name].includes(studyContext.subject))
    if (match) setSubjectId(match.id)
  }, [subjects, studyContext.subject])

  useEffect(()=>{
    if(!sessionsOpen)return
    const panel=historyRef.current
    const openButton=document.activeElement instanceof HTMLElement ? document.activeElement : historyTrigger.current
    panel?.querySelector<HTMLElement>('button:not([disabled])')?.focus()
    const keydown=(event:KeyboardEvent)=>{
      if(event.key==='Escape') {event.preventDefault();setSessionsOpen(false);return}
      if(event.key!=='Tab'||!panel)return
      const targets=Array.from(panel.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled])'))
      const first=targets[0],last=targets.at(-1)
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
      if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    }
    window.addEventListener('keydown',keydown)
    return ()=>{window.removeEventListener('keydown',keydown);if(openButton?.isConnected)openButton.focus({preventScroll:true})}
  },[sessionsOpen])

  function scrollConversation(target:'reply'|'latest') {
    const scroller=transcriptRef.current
    if(!scroller)return
    const nodes=scroller.querySelectorAll<HTMLElement>('[data-leo-turn]')
    const item=nodes[nodes.length-1]
    if(!item)return
    const local=getComputedStyle(scroller).overflowY==='auto'
    const box=item.getBoundingClientRect()
    if(local) {
      const top=target==='latest'?scroller.scrollHeight:
        scroller.scrollTop+box.top-scroller.getBoundingClientRect().top-18
      scroller.scrollTo({top,behavior:'instant'})
    } else {
      const top=target==='latest'?window.scrollY+box.bottom-window.innerHeight+120:
        window.scrollY+box.top-82
      window.scrollTo({top:Math.max(0,top),behavior:'instant'})
    }
  }

  useEffect(() => {
    if (!anchorNextReply.current||!messages.length) return
    anchorNextReply.current=false
    scrollConversation('reply')
  }, [messages])


  async function createSession(signal?: AbortSignal) {
    const response = await fetch('/api/tutor/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        title: 'New session',
        mode,
        subjectId: subjectId || undefined,
      }),
    })
    const payload = await readJson(response)

    if (!response.ok || !(payload as { ok?: boolean })?.ok) {
      throw new Error(getApiErrorMessage(payload, `Could not create a tutor conversation (${response.status}).`))
    }

    const session = (payload as { data: TutorSession }).data
    if (!session?.id) throw new Error('The tutor session was created without a valid ID. Please retry.')

    setSessions((current) => [session, ...current.filter((item) => item.id !== session.id)])
    setSessionId(session.id)
    return session
  }

  async function handleNewSession() {
    if (busy) return
    setError('')
    setPhase('creating_session')
    try {
      await createSession()
      setMessages([])
      setSessionsOpen(false)
      window.setTimeout(() => composerRef.current?.focus(), 0)
    } catch (sessionError) {
      setError(sessionError instanceof Error ? sessionError.message : 'Could not create a new conversation.')
    } finally {
      setPhase('idle')
    }
  }

  function switchSession(item: TutorSession) {
    stopGeneration()
    stopVoice()
    setSessionId(item.id)
    anchorNextReply.current=true
    setMessages(item.messages || [])
    setMode((item.mode as TutorMode) || 'explain_simple')
    setSubjectId(item.subjectId || '')
    setError('')
    setSessionsOpen(false)
  }

  async function deleteSession(item: TutorSession) {
    if (busy) return
    try {
      const response = await fetch(`/api/tutor/session?sessionId=${encodeURIComponent(item.id)}`, {
        method: 'DELETE',
      })
      const payload = await readJson(response)
      if (!response.ok || !(payload as { ok?: boolean })?.ok) {
        throw new Error(getApiErrorMessage(payload, 'Could not delete this conversation.'))
      }

      const next = sessions.filter((session) => session.id !== item.id)
      setSessions(next)
      if (sessionId === item.id) {
        const replacement = next[0]
        setSessionId(replacement?.id || '')
        setMessages(replacement?.messages || [])
        setMode((replacement?.mode as TutorMode) || 'explain_simple')
        setSubjectId(replacement?.subjectId || '')
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Could not delete this conversation.')
    }
  }

  function stopGeneration() {
    abortRef.current?.abort()
    abortRef.current = null
    sendingRef.current = false
    setPhase('idle')
  }

  async function send(text = draft, forcedMode?: TutorMode) {
    const clean = text.trim()
    if (!clean || sendingRef.current) return

    sendingRef.current = true
    const activeMode = forcedMode || tutorFollowUpMode(clean) || mode
    if (forcedMode || activeMode === 'ask_me') setMode(activeMode)

    const controller = new AbortController()
    abortRef.current = controller
    const sessionTimer = window.setTimeout(() => controller.abort('session_timeout'), 20_000)

    let id = sessionId
    let streamMessageId = ''
    let optimisticAdded = false
    let sentTurn: typeof failedTurn.current = null

    setError('')
    setPhase(id ? 'connecting' : 'creating_session')

    try {
      if (!id) {
        const created = await createSession(controller.signal)
        id = created.id
      }
      window.clearTimeout(sessionTimer)

      const previous = failedTurn.current
      const clientMessageId = previous && previous.sessionId===id && previous.text===clean && previous.mode===activeMode
        ? previous.id : createClientMessageId()
      sentTurn={id:clientMessageId,sessionId:id,text:clean,mode:activeMode}
      streamMessageId = `stream-${clientMessageId}`
      const pending: TutorMessage = {
        id: clientMessageId,
        clientMessageId,
        role: 'user',
        content: clean,
        mode: activeMode,
      }

      lastPromptRef.current = clean
      setDraft('')
      anchorNextReply.current=true
      setMessages((current) => [
        ...current.filter(item=>item.clientMessageId!==clientMessageId),
        pending,
        {
          id: streamMessageId,
          clientMessageId,
          role: 'assistant',
          content: '',
          mode: activeMode,
        },
      ])
      optimisticAdded = true
      setPhase('connecting')

      let streamFailure = ''
      let completed = false
      const response = await fetch('/api/tutor/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          sessionId: id,
          clientMessageId,
          message: clean,
          mode: activeMode,
          subjectName: subject?.name,
        }),
      })

      await consumeTutorStream(response, (event: TutorStreamEvent) => {
        if (event.type === 'delta') {
          setPhase('streaming')
          setMessages((current) =>
            current.map((item) =>
              item.id === streamMessageId
                ? { ...item, content: `${item.content}${event.text}` }
                : item,
            ),
          )
        } else if (event.type === 'done') {
          completed = true
          setMessages((current) =>
            current.map((item) => (item.id === streamMessageId ? event.message : item)),
          )
          setSessions((current) =>
            current.map((item) =>
              item.id === id
                ? {
                    ...item,
                    title: event.sessionTitle || item.title,
                    mode: activeMode,
                    messages: [...(item.messages || []).filter(m=>m.clientMessageId!==clientMessageId), pending, event.message],
                  }
                : item,
            ),
          )
        } else if (event.type === 'error') {
          streamFailure = event.message
        }
      })

      if (streamFailure) throw new Error(streamFailure)
      if (!completed) throw new Error('LEO ended the response before it was complete. Please retry.')
      failedTurn.current=null
      setStatus('online')
    } catch (sendError) {
      if (sentTurn) failedTurn.current=sentTurn
      const aborted = controller.signal.aborted || (sendError as Error).name === 'AbortError'
      if (!aborted) {
        const message = sendError instanceof Error ? sendError.message : 'LEO could not answer right now.'
        setError(message)
        setDraft((current) => current || clean)
      } else if (controller.signal.reason === 'session_timeout') {
        setError('Creating the conversation took too long. Please check your connection and press Send again.')
        setDraft((current) => current || clean)
      }

      if (optimisticAdded && streamMessageId) {
        setMessages((current) =>
          current.filter((item) => item.id !== streamMessageId || item.content.trim().length > 0).map(item=>item.id===streamMessageId?{...item,groundingStatus:'interrupted'}:item),
        )
      }
    } finally {
      window.clearTimeout(sessionTimer)
      abortRef.current = null
      sendingRef.current = false
      setPhase('idle')
    }
  }

  function submitComposer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void send()
  }

  async function copyMessage(message: TutorMessage) {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message.id)
      window.setTimeout(() => setCopiedId(null), 1500)
    } catch {
      setError('Could not copy this response. Select the text and copy it manually.')
    }
  }

  function retryLast() {
    if (!lastPromptRef.current || busy) return
    void send(lastPromptRef.current, failedTurn.current?.mode)
  }

  const phaseLabel =
    phase === 'creating_session'
      ? 'Starting conversation…'
      : phase === 'connecting'
        ? 'Connecting to LEO…'
        : phase === 'streaming'
          ? 'Answering live…'
          : ''

  return (
    <div className="tutor-room leo-study-desk leo-notebook leo-reference">
      <button ref={historyTrigger} type="button" className="leo-history-spine" onClick={()=>setSessionsOpen(true)} aria-expanded={sessionsOpen} aria-controls="leo-history" aria-label="Open conversations"><Bookmark size={19} aria-hidden="true"/><span>Conversations</span></button>
      <aside ref={historyRef} id="leo-history" className={cn('leo-history',sessionsOpen?'leo-history-open':'')} aria-label="Conversations" hidden={!sessionsOpen} role={sessionsOpen ? 'dialog' : undefined} aria-modal={sessionsOpen || undefined}>
        <div className="leo-history-head">
          <div><h2>Conversations</h2><p>{sessions.length} {sessions.length===1?'conversation':'conversations'}</p></div>
          <Button type="button" variant="ghost" size="icon" onClick={()=>setSessionsOpen(false)} aria-label="Close conversations">
            <ChevronRight className="h-4 w-4 rotate-180"/>
          </Button>
        </div>
        <Button type="button" className="leo-new-thread" onClick={()=>void handleNewSession()} disabled={busy}>
          {phase==='creating_session'?<Loader2 className="h-4 w-4 animate-spin"/>:<MessageSquarePlus className="h-4 w-4"/>} New conversation
        </Button>
        {sessions.length>0?<label className="leo-search-row"><Search size={15} aria-hidden="true"/><input className="leo-thread-search" type="search" placeholder="Find a conversation" aria-label="Find a conversation" value={threadSearch} onChange={e=>setThreadSearch(e.currentTarget.value)}/></label>:null}
        {bookmarkKey?<button type="button" className="leo-saved-filter" aria-pressed={showSaved}
          onClick={()=>setShowSaved(!showSaved)}><Bookmark size={15} aria-hidden="true"/> Saved on this device</button>:null}
        <div className="leo-thread-list">
          {sessionsShown.length===0?<p className="leo-history-empty">{showSaved?'No saved conversations match.':sessions.length?'No matching conversations.':'Start chatting to create your first conversation.'}</p>:null}
          {sessionsShown.map(item=>{const date=tutorDate(item.updatedAt);return <div key={item.id} className="leo-thread-row" data-selected={item.id===sessionId}>
            <button type="button" className="leo-thread-link" aria-current={item.id===sessionId?'true':undefined} onClick={()=>switchSession(item)}>
              <span>{item.title==='New session'?'Untitled conversation':item.title}</span>
              {date?<time dateTime={date.iso}>{date.label}</time>:null}
            </button>
            <Button type="button" variant="ghost" size="icon" className="leo-delete-thread" onClick={()=>void deleteSession(item)} disabled={busy} aria-label={`Delete ${item.title}`}>
              <Trash2 className="h-3.5 w-3.5"/>
            </Button>
          </div>})}
        </div>
      </aside>
      {sessionsOpen?<button className="leo-history-scrim" type="button" onClick={()=>setSessionsOpen(false)} aria-label="Dismiss conversation drawer"/>:null}

      <section className="leo-study-panel" aria-label="LEO tutor workspace">
        <header className="leo-desk-top">
          <div className="leo-desk-mark" aria-hidden="true">
            <Mascot mascot="leo" size={32} decorative fallback={<BookOpen size={20}/>}
              state={error ? 'error' : status === 'offline' || status === 'not_configured' ? 'offline' : busy ? 'thinking' : 'idle'}
              animated={phase !== 'streaming'}/>
          </div>
          <div className="leo-desk-name">
            <span className="leo-notebook-edition">Editorial Study Desk</span>
            <div><h1>LEO Study Notebook</h1><span className="leo-desk-state" data-online={status==='online'}>
              {status==='online'?<Wifi size={12}/>:<WifiOff size={12}/>}
              {statusText}
            </span></div>
          </div>
          <Dialog>
            <DialogTrigger asChild><Button type="button" variant="ghost" size="sm" className="leo-desk-setup" aria-label="Tutor setup">
              <Settings2 size={16}/><span className="hidden sm:inline">Notebook Settings &amp; Memory</span>
            </Button></DialogTrigger>
            <DialogContent className="leo-desk-dialog">
              <DialogHeader><DialogTitle>Tutor setup</DialogTitle><DialogDescription>Set your answer style and memory controls. Picking another subject starts a new conversation.</DialogDescription></DialogHeader>
              <div className="grid gap-4">
                <div className="grid gap-1">
                  <span id="leo-mode-label" className="text-sm font-semibold">Answer style</span>
                  <Select value={mode} onValueChange={value=>setMode(value as TutorMode)} disabled={busy}>
                    <SelectTrigger aria-labelledby="leo-mode-label" className="w-full min-w-0"><SelectValue/></SelectTrigger>
                    <SelectContent>{TUTOR_MODES.map(item=><SelectItem key={item.key} value={item.key}>{item.label} — {item.desc}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1">
                  <span id="leo-subject-label" className="text-sm font-semibold">Course context</span>
                  <Select value={subjectId||'all'} onValueChange={value=>{
                    const chosen=value==='all'?'':value
                    if(chosen!==subjectId&&sessionId){
                      setSessionId('');setMessages([]);setError('')
                    }
                    setSubjectId(chosen)
                  }} disabled={busy}>
                    <SelectTrigger aria-labelledby="leo-subject-label" className="w-full min-w-0"><SelectValue placeholder="Choose subject"/></SelectTrigger>
                    <SelectContent><SelectItem value="all">All subjects</SelectItem>
                      {subjects.map(item=><SelectItem key={item.id} value={item.id}>{item.code} — {item.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {preferencesAvailable?<div><TutorPreferences/><TutorMemory/></div>:null}
              </div>
            </DialogContent>
          </Dialog>
        </header>
        <div className="leo-notebook-context">
          {notebookContext||'Academic Tutor  ·  New conversation'}
        </div>

        <section ref={transcriptRef} className="leo-transcript" aria-label="Conversation transcript" tabIndex={0}>
          {studyContext.label && (
            <aside className="mx-auto mb-4 max-w-4xl rounded-xl border bg-card p-3 text-sm" aria-label="Study context">
              <p className="font-semibold break-words">{studyContext.label}</p>
              <div className="mt-2 flex flex-wrap gap-3">
                <Link className="text-primary underline" href={studyRoute('/materials', subject?.code || studyContext.subject, undefined, studyContext.topic)}>Find lesson notes</Link>
                <Link className="text-primary underline" href={studyRoute('/revision', subject?.code || studyContext.subject)}>Open revision flashcards</Link>
                <button type="button" className="underline" onClick={() => setStudyContext(tutorStudyContext(''))}>Dismiss context</button>
              </div>
            </aside>
          )}
          {libraryMode && (
            <section className="mx-auto mb-4 max-w-2xl overflow-hidden rounded-xl border-2 border-foreground bg-card">
              <div aria-hidden="true" className="h-28 bg-cover bg-[center_53%] sm:h-48" style={{ backgroundImage: 'url(/campus/library.webp)' }} />
              <div className="space-y-4 p-4 sm:p-6">
                <h2 className="text-2xl font-bold tracking-tight">What are you studying?</h2>
                <p className="text-sm">{preferencesAvailable
                  ? 'AI answers are unavailable right now. You can still manage memory, check your syllabus and plan your study.'
                  : 'Live tutoring is unavailable. Search your course notes or try a worked example.'}</p>
                <form action="/materials" role="search" className="flex gap-2">
                  <input type="search" name="q" aria-label="Search lesson notes" placeholder="Topic or subject" required maxLength={120}
                    className="min-w-0 flex-1 rounded-lg border border-foreground bg-background px-3 text-base" />
                  <Button type="submit">Search</Button>
                </form>
                <div className="divide-y border-y">
                  {[
                    ['Watch how stacks work', '/materials/lesson/R23CP2402/stacks?mode=videos'],
                    ['Explore interactive labs', '/labs'],
                    ['Try a practice quiz', '/practice'],
                  ].map(([title, href]) => <Link key={href} href={href} className="flex justify-between py-3 text-sm font-bold text-primary hover:underline">{title}<span aria-hidden="true">↗</span></Link>)}
                </div>
              </div>
            </section>
          )}
          {messages.length === 0 ? libraryMode ? null : (
            <div className="leo-empty-desk">
              <h2>What are you studying?</h2>
              <p>Ask about a topic from class, or pick a starting point.</p>
              <div className="leo-start-board">{QUICK_STARTS.map((item,i)=><button key={item.title} type="button" onClick={()=>{
                setMode(item.mode);setDraft(studyContext.label?item.prompt+studyContext.label:item.prompt)
                window.setTimeout(()=>composerRef.current?.focus(),0)
              }}><span>{String(i+1).padStart(2,'0')}</span><strong>{item.title}</strong><ArrowUpRight size={16}/></button>)}</div>
            </div>
          ) : (
            <div className="leo-thread">
              {messages.map((item, index) =>
                item.role === 'user' ? (
                  <div key={item.id} data-leo-turn className="leo-student-turn"><span>Question</span><p>{item.content}</p></div>
                ) : (
                  <AssistantMessage
                    key={item.id}
                    message={item}
                    streaming={busy && index === messages.length - 1}
                    copied={copiedId === item.id}
                    voiceLoading={voiceLoading}
                    voicePlaying={playing}
                    saved={savedIds.includes(item.id)}
                    onSave={bookmarkKey&&item.content&&item.groundingStatus!=='interrupted'?()=>toggleBookmark(item.id):undefined}
                    onCopy={() => void copyMessage(item)}
                    onSpeak={() => (playing ? stopVoice() : void play(item.content))}
                    onFollowUp={(prompt) => void send(prompt)}
                    onRegenerate={retryLast}
                    onRead={trigger=>{readerTrigger.current=trigger;setReadAnswer(item)}}
                  />
                ),
              )}

            </div>
          )}
        </section>

        <footer className="leo-desk-composer">
          <div className="leo-compose-inner">
            {error ? (
              <div
                className="mb-3 flex items-start gap-3 rounded-xl border border-destructive/35 bg-destructive/10 p-3 text-sm text-destructive"
                role="alert"
                aria-live="assertive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">LEO couldn’t finish</p>
                  <p className="mt-0.5 break-words">{error}</p>
                </div>
                {lastPromptRef.current ? (
                  <Button type="button" variant="outline" size="sm" onClick={retryLast} disabled={busy} className="shrink-0 gap-1.5">
                    <RefreshCcw className="h-3.5 w-3.5" />
                    Retry
                  </Button>
                ) : null}
              </div>
            ) : null}

            {(!libraryMode || preferencesAvailable) && <>
              <div className="leo-compose-context">
                <span>{[selectedMode?.label,subject?.code].filter(Boolean).join(' · ')||'Ask LEO'}</span>
                {phaseLabel?<span role="status">{phaseLabel}</span>:null}
                {messages.length>0?<button type="button" onClick={()=>scrollConversation('latest')} aria-label="Jump to latest reply"><ArrowDown size={14}/> Latest</button>:null}
              </div>
            <form onSubmit={submitComposer} className="leo-input-bar">
              <Textarea
                ref={composerRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value.slice(0, 8000))}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder={libraryMode?'Try “Show my syllabus” or “What should I study today?”':`Ask LEO in ${selectedMode?.label || 'your preferred mode'}…`}
                aria-label="Ask LEO"
                className="leo-question-input resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                disabled={busy}
              />
              <div className="leo-send-actions">
                <label className="leo-composer-mode"><span className="sr-only">Composer answer style</span>
                  <select value={mode} onChange={event=>setMode(event.currentTarget.value as TutorMode)} disabled={busy}>
                    {TUTOR_MODES.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}
                  </select>
                </label>
                {busy ? (
                  <Button type="button" variant="destructive" size="sm" onClick={stopGeneration} className="gap-1.5">
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!draft.trim()}
                    className="gap-1.5"
                    aria-label="Send message to LEO"
                  >
                    <CornerDownLeft className="h-3.5 w-3.5" />
                    Send
                  </Button>
                )}
              </div>
            </form>

            </>}
            {bookmarkError ? <p role="status" className="mt-1 text-xs text-destructive">This browser couldn’t save the notebook bookmark.</p> : null}
            {voiceError ? <p className="mt-1 text-center text-xs text-destructive">Voice: {voiceError}</p> : null}
          </div>
        </footer>
      </section>
      <Dialog open={!!readAnswer} onOpenChange={open=>{if(!open)setReadAnswer(null)}}>
        <DialogContent className="leo-reader-modal"
          onOpenAutoFocus={event=>{if(readerRef.current){event.preventDefault();readerRef.current.focus()}}}
          onCloseAutoFocus={event=>{if(readerTrigger.current){event.preventDefault();readerTrigger.current.focus()}}}>
          <DialogHeader><DialogTitle>Full answer</DialogTitle><DialogDescription>Scroll from the beginning. Press Escape to return to the conversation.</DialogDescription></DialogHeader>
          {readAnswer?<section ref={readerRef} className="leo-reader-content" aria-label="Full answer text" tabIndex={0} key={readAnswer.id}>
            <TutorReply content={readAnswer.content} streaming={false}/>
            {readCitations.length?<TutorSourceCards citations={readCitations}/>:null}
          </section>:null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function AssistantMessage({
  message,
  streaming,
  copied,
  voiceLoading,
  voicePlaying,
  onCopy,
  onSpeak,
  onFollowUp,
  onRegenerate,
  onRead,
  saved,
  onSave,
}: {
  message: TutorMessage
  streaming: boolean
  copied: boolean
  voiceLoading: boolean
  voicePlaying: boolean
  onCopy: () => void
  onSpeak: () => void
  onFollowUp: (prompt: string) => void
  onRegenerate: () => void
  onRead: (trigger:HTMLButtonElement) => void
  saved: boolean
  onSave?: () => void
}) {
  const followUps = parseStringArray(message.followUps).slice(0, 3)
  const citations = parseCitations(message.citations)
  const answerMode = TUTOR_MODES.find(item=>item.key===message.mode)?.label
  return (
    <div data-leo-turn className="leo-answer-row">
    <article className="leo-answer-sheet">
      <header className="leo-answer-head">
        <span className="leo-answer-mark" aria-hidden="true">
          <Mascot mascot="leo" size={26} decorative fallback={<BookOpen size={17}/>} animated={streaming}
            state={streaming ? (message.content ? 'explaining' : 'thinking') : message.groundingStatus === 'interrupted' ? 'try-again' : 'idle'}/>
        </span>
        <div className="leo-answer-byline min-w-0 flex-1">
          <p className="leo-answer-label">LEO <span>· Academic Tutor{answerMode ? ` · ${answerMode}` : ''}</span></p>
        </div>
        <div className="leo-answer-tools">
          {onSave?<Button type="button" size="sm" variant="ghost" aria-label="Save to notebook" aria-pressed={saved}
            disabled={streaming} onClick={onSave}><Bookmark size={15} fill={saved?'currentColor':'none'}/><span className="hidden xl:inline">{saved?'Saved':'Save to notebook'}</span></Button>:null}
          <Button type="button" size="sm" variant="ghost" aria-label="Read full answer" disabled={!message.content||streaming} onClick={event=>onRead(event.currentTarget)}>
            <BookOpen size={15}/><span className="hidden sm:inline">Read full answer</span>
          </Button>
          <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={onCopy} aria-label="Copy response">
            {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Clipboard className="h-3.5 w-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onSpeak}
            disabled={!message.content || voiceLoading || streaming}
            aria-label={voicePlaying ? 'Stop voice' : 'Read response aloud'}
          >
            {voicePlaying ? <VolumeX className="h-3.5 w-3.5" /> : voiceLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Volume2 className="h-3.5 w-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={onRegenerate}
            disabled={streaming}
            aria-label="Regenerate response"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      <div className="leo-answer-content">
        {message.content ? (
          <TutorReply content={message.content} streaming={streaming}/>
        ) : streaming ? (
          <div className="space-y-2 py-2" aria-label="LEO is beginning the response">
            <span className="block h-3 w-4/5 animate-pulse rounded bg-muted" />
            <span className="block h-3 w-3/5 animate-pulse rounded bg-muted [animation-delay:120ms]" />
            <span className="block h-3 w-2/3 animate-pulse rounded bg-muted [animation-delay:240ms]" />
          </div>
        ) : null}

        {message.groundingStatus==='planner_preview'&&!streaming?<TutorPlannerConfirm messageId={message.id} />:null}

        {citations.length > 0 && !streaming ? <TutorSourceCards citations={citations}/> : null}

        {followUps.length > 0 && !streaming ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-muted-foreground">Keep learning</span>
            {followUps.map((followUp) => (
              <button
                key={followUp}
                type="button"
                onClick={() => onFollowUp(followUp)}
                className="min-h-10 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
              >
                {followUp}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </article>
    {!streaming && message.content ? <aside className="leo-margin-notes" aria-label="Notebook margin notes">
      {saved?<section className="leo-note-saved"><h3>Saved to Notebook</h3><p>Available on this device.</p></section>:null}
      {citations.length>0?<section><h3>Course reference</h3><p>{citations[0].title}</p>{citations[0].unit?<p>{citations[0].unit}</p>:null}</section>:
        message.groundingStatus==='general'?<section><h3>General explanation</h3><p>Not tied to a specific syllabus.</p></section>:null}
      {followUps.length>0?<section><h3>Keep learning</h3><button type="button" onClick={()=>onFollowUp(followUps[0])}>{followUps[0]}</button></section>:null}
    </aside>:null}
    </div>
  )
}
