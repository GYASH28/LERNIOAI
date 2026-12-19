import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TutorView } from './tutor-v3'
import { useAppStore } from '@/store/app-store'
import type { User } from '@/lib/types'
import { encodeTutorStreamEvent } from '@/lib/ai/stream-protocol'

vi.mock('@/components/mascots/mascot', () => ({
  Mascot: ({ mascot }: { mascot: string }) => <div data-testid={`mascot-${mascot}`} />,
}))

vi.mock('@/hooks/use-tts-player', () => ({
  useTtsPlayer: () => ({
    playing: false,
    loading: false,
    error: null,
    play: vi.fn(),
    stop: vi.fn(),
  }),
}))

function streamResponse() {
  const encoder = new TextEncoder()
  const payload = [
    encodeTutorStreamEvent({
      type: 'meta',
      requestId: 'req-send-test',
      modelProfile: 'fast',
      startedAt: 1,
    }),
    encodeTutorStreamEvent({ type: 'delta', text: 'Here is your plan for today.' }),
    encodeTutorStreamEvent({
      type: 'done',
      message: {
        id: 'assistant-1',
        clientMessageId: 'client-1',
        role: 'assistant',
        content: 'Here is your plan for today.',
        mode: 'explain_simple',
        groundingStatus: 'general',
        followUps: JSON.stringify(['Quiz me']),
      },
      sessionTitle: 'Plan my work for today',
      firstTokenMs: 120,
      totalMs: 260,
    }),
  ].join('')

  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(payload))
        controller.close()
      },
    }),
    { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } },
  )
}

describe('TutorView send flow', () => {
  beforeEach(() => {
    useAppStore.setState({ subjects: [] })
    Element.prototype.scrollIntoView = vi.fn()
    Element.prototype.scrollTo = vi.fn()
    vi.spyOn(window,'scrollTo').mockImplementation(()=>{})

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input)

        if (url === '/api/tutor/session' && (!init?.method || init.method === 'GET')) {
          return Response.json({ ok: true, data: [] })
        }
        if (url === '/api/ai/status') {
          return Response.json({ ok: true, data: { available: true } })
        }
        if (url === '/api/tutor/session' && init?.method === 'POST') {
          return Response.json({
            ok: true,
            data: {
              id: 'session-1',
              title: 'New session',
              mode: 'explain_simple',
              language: 'en',
              archived: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: [],
            },
          })
        }
        if (url === '/api/tutor/chat/stream') return streamResponse()

        throw new Error(`Unexpected fetch: ${url}`)
      }),
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
    useAppStore.setState({ subjects: [] })
  })

  it('opens and dismisses the conversation spine without losing keyboard focus', async () => {
    const user = userEvent.setup()
    render(<TutorView />)
    const open = await screen.findByRole('button', { name: 'Open conversations' })
    expect(open).toHaveAttribute('aria-expanded', 'false')
    await user.click(open)
    expect(open).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Close conversations' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(open).toHaveAttribute('aria-expanded', 'false')
    expect(open).toHaveFocus()
  })

  it('switches a Quiz me follow-up into interactive quiz mode',async()=>{
    const user=userEvent.setup()
    render(<TutorView />)
    await user.type(await screen.findByRole('textbox',{name:'Ask LEO'}),'Teach me the JVM')
    await user.click(screen.getByRole('button',{name:'Send message to LEO'}))
    const buttons=await screen.findAllByRole('button',{name:'Quiz me',exact:true})
    await user.click(buttons[0])
    const posts=vi.mocked(fetch).mock.calls.filter(([url])=>url==='/api/tutor/chat/stream')
    expect(JSON.parse(String(posts.at(-1)?.[1]?.body))).toMatchObject({mode:'ask_me',message:'Quiz me',sessionId:'session-1'})
    expect(screen.getByRole('combobox',{name:'Composer answer style'})).toHaveValue('ask_me')
  })

  it('uses the composer answer style for the next request', async () => {
    const user = userEvent.setup()
    render(<TutorView />)
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Composer answer style' }), 'explain_deep')
    await user.type(screen.getByRole('textbox', { name: 'Ask LEO' }), 'Explain thermostat hysteresis')
    await user.click(screen.getByRole('button', { name: 'Send message to LEO' }))
    expect(await screen.findByText('Here is your plan for today.')).toBeVisible()
    const streamCall = vi.mocked(fetch).mock.calls.find(([url]) => url === '/api/tutor/chat/stream')
    expect(JSON.parse(String(streamCall?.[1]?.body))).toMatchObject({ mode: 'explain_deep' })
  })

  it('saves only answer IDs in the signed-in student’s device notebook', async () => {
    localStorage.clear()
    useAppStore.setState({ user: { id:'fixture-student' } as User })
    const user=userEvent.setup()
    try {
      render(<TutorView />)
      await user.type(await screen.findByRole('textbox', { name: 'Ask LEO' }), 'A study plan')
      await user.click(screen.getByRole('button', { name: 'Send message to LEO' }))
      await screen.findByText('Here is your plan for today.')
      const bookmark=screen.getByRole('button', { name: 'Save to notebook' })
      await user.click(bookmark)
      expect(bookmark).toHaveAttribute('aria-pressed','true')
      expect(JSON.parse(localStorage.getItem('lernio-leo-notebook:fixture-student')||'[]')).toEqual(['assistant-1'])
      await user.click(bookmark)
      expect(bookmark).toHaveAttribute('aria-pressed','false')
    } finally {
      localStorage.clear()
      useAppStore.setState({user:null})
    }
  })

  it('opens course tools instead of an unusable composer without a provider', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) =>
      Response.json({ ok: true, data: String(input) === '/api/ai/status' ? { available: false } : [] })
    ))
    render(<TutorView />)
    expect(await screen.findByRole('searchbox', { name: 'Search lesson notes' })).toHaveAttribute('name', 'q')
    expect(screen.getByRole('search')).toHaveAttribute('action', '/materials')
    expect(screen.getByRole('link', { name: 'Watch how stacks work' })).toHaveAttribute('href', '/materials/lesson/R23CP2402/stacks?mode=videos')
    expect(screen.queryByRole('button', { name: 'Send message to LEO' })).not.toBeInTheDocument()
  })

  it('keeps memory controls and deterministic tools usable without an AI provider', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url=String(input)
      if (url==='/api/ai/status') return Response.json({ok:true,data:{available:false,preferences:true}})
      if (url==='/api/tutor/memory') return Response.json({ok:true,data:{enabled:false,entries:[]}})
      return Response.json({ok:true,data:[]})
    }))
    render(<TutorView />)
    expect(await screen.findByRole('searchbox',{name:'Search lesson notes'})).toBeVisible()
    expect(screen.getByRole('button',{name:'Send message to LEO'})).toBeInTheDocument()
    expect(screen.queryByText('Tutor memory',{exact:true})).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button',{name:'Tutor setup'}))
    await userEvent.click(await screen.findByText('Tutor memory',{exact:true}))
    expect(await screen.findByRole('button',{name:'Turn memory on'})).toBeVisible()
  })

  it('creates the first session and sends when the Send button is clicked', async () => {
    const user = userEvent.setup()
    render(<TutorView />)

    const composer = await screen.findByPlaceholderText(/Ask LEO in Explain Simply/i)
    await user.type(composer, 'Plan my work for today')
    await user.click(screen.getByRole('button', { name: 'Send message to LEO' }))

    expect((await screen.findAllByText('Plan my work for today')).length).toBeGreaterThan(0)
    expect(await screen.findByText('Here is your plan for today.')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledWith(
      '/api/tutor/session',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(fetch).toHaveBeenCalledWith(
      '/api/tutor/chat/stream',
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('opens a dedicated full answer and returns keyboard focus to the conversation',async()=>{
    const user=userEvent.setup()
    render(<TutorView/>)
    await user.type(await screen.findByRole('textbox',{name:'Ask LEO'}),'Explain my plan')
    await user.click(screen.getByRole('button',{name:'Send message to LEO'}))
    const trigger=await screen.findByRole('button',{name:'Read full answer'})
    await user.click(trigger)
    const dialog=await screen.findByRole('dialog',{name:'Full answer'})
    expect(dialog).toHaveTextContent('Here is your plan for today.')
    expect(screen.getByRole('region',{name:'Full answer text'})).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog',{name:'Full answer'})).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('shows a visible error instead of appearing dead when session creation fails', async () => {
    const mockedFetch = vi.mocked(fetch)
    mockedFetch.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/tutor/session' && (!init?.method || init.method === 'GET')) {
        return Response.json({ ok: true, data: [] })
      }
      if (url === '/api/ai/status') {
        return Response.json({ ok: true, data: { available: true } })
      }
      if (url === '/api/tutor/session' && init?.method === 'POST') {
        return Response.json(
          { ok: false, error: { message: 'Database is temporarily unavailable.' } },
          { status: 503 },
        )
      }
      throw new Error(`Unexpected fetch: ${url}`)
    })

    const user = userEvent.setup()
    render(<TutorView />)

    const composer = await screen.findByPlaceholderText(/Ask LEO in Explain Simply/i)
    await user.type(composer, 'Explain arrays')
    await user.click(screen.getByRole('button', { name: 'Send message to LEO' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Database is temporarily unavailable.')
    expect(composer).toHaveValue('Explain arrays')
  })
})

it('prepares a revision handoff without submitting it, even when tutoring is unavailable', async () => {
  window.history.replaceState({}, '', '/tutor?subject=CP123&unit=4&topic=Pointers+%26+C%2B%2B')
  Element.prototype.scrollIntoView = vi.fn()
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    if (String(input) === '/api/ai/status') return Response.json({ ok: true, data: { available: false } })
    return Response.json({ ok: false }, { status: 503 })
  })
  vi.stubGlobal('fetch', fetchMock)
  try {
    render(<TutorView />)
    expect(await screen.findByText('Live tutoring is unavailable. Search your course notes or try a worked example.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Find lesson notes' }).getAttribute('href')).toBe('/materials?subject=CP123&q=Pointers+%26+C%2B%2B')
    expect(screen.getByRole('link', { name: 'Open revision flashcards' }).getAttribute('href')).toBe('/revision?subject=CP123')
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(['/api/tutor/session', '/api/ai/status'])
  } finally {
    window.history.replaceState({}, '', '/')
    vi.unstubAllGlobals()
  }
})
