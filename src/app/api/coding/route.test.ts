import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'

const { auth, rate } = vi.hoisted(() => ({ auth: vi.fn(), rate: vi.fn() }))
vi.mock('@/lib/auth', () => ({
  requireUser: auth,
  withApi: (fn: () => Promise<Response>) => fn(),
  ApiError: class extends Error {
    constructor(public code:string, message:string, public status:number) { super(message) }
  },
}))
vi.mock('@/lib/rate-limit', () => ({ checkRateLimit: rate }))

function send(values = {}) {
  return POST(new NextRequest('https://example.test/api/coding', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ code:'print(6 * 7)', language:'python', sendToWandbox:true, ...values }),
  }))
}

beforeEach(() => {
  auth.mockResolvedValue({ id:'student' })
  rate.mockResolvedValue({ allowed:true })
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({ status:'0', program_output:'42' })))
})
afterEach(() => vi.unstubAllGlobals())

it('requires a signed-in student before forwarding code',async () => {
  auth.mockRejectedValueOnce(new Error('Sign in'))
  await expect(send()).rejects.toThrow('Sign in')
  expect(fetch).not.toHaveBeenCalled()
})

it('checks the compiler, size, explicit submission and rate limit before calling Wandbox',async () => {
  for (const body of [{language:'unknown'}, {sendToWandbox:false},{code:' '},{stdin:'a'.repeat(8001)}]) {
    await expect(send(body)).rejects.toMatchObject({status:400})
  }
  rate.mockResolvedValueOnce({ allowed:false })
  await expect(send()).rejects.toMatchObject({status:429})
  expect(fetch).not.toHaveBeenCalled()
})

it('handles numeric success and only sends source, input and configured compiler without saving', async () => {
  const response = await send({ stdin:'x' })
  expect(await response.json()).toMatchObject({exitCode:0,output:'42'})
  const options = vi.mocked(fetch).mock.calls[0][1]
  expect(JSON.parse(String(options?.body))).toEqual({code:'print(6 * 7)', compiler:'cpython-3.12.16', stdin:'x',save:false})
})

it('keeps error messages and distinguishes failures from success',async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json({ status:'1', compiler_error:'Expected expression' }))
  const response = await send({language:'c'})
  expect(await response.json()).toMatchObject({exitCode:1,output:'Expected expression'})
  vi.mocked(fetch).mockResolvedValueOnce(new Response('unavailable',{status:503}))
  await expect(send()).rejects.toMatchObject({status:502})
})
