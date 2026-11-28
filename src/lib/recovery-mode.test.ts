import { describe, expect, it } from 'vitest'
import { isRecoveryMode, isRecoveryProbe } from './recovery-mode'
describe('Render recovery boundary', () => {
  it('fails closed until credentials exist and recovery is explicitly disabled', () => {
    expect(isRecoveryMode({RENDER:'true'})).toBe(true)
    expect(isRecoveryMode({RENDER:'true',DATABASE_URL:'postgresql://example',NEXTAUTH_SECRET:' '})).toBe(true)
    expect(isRecoveryMode({RENDER:'true',DATABASE_URL:'postgresql://example',NEXTAUTH_SECRET:'test',LERNIO_RECOVERY_MODE:'true'})).toBe(true)
    expect(isRecoveryMode({RENDER:'true',DATABASE_URL:'postgresql://example',NEXTAUTH_SECRET:'test',LERNIO_RECOVERY_MODE:'false'})).toBe(false)
  })
  it('only allows exact read-only liveness and release probes', () => {
    expect(isRecoveryProbe('/api/health','GET')).toBe(true)
    expect(isRecoveryProbe('/api/release','HEAD')).toBe(true)
    expect(isRecoveryProbe('/api/ready','GET')).toBe(true)
    for (const path of ['/api/user','/api/auth/session','/api/release/private']) expect(isRecoveryProbe(path,'GET')).toBe(false)
    expect(isRecoveryProbe('/api/health','POST')).toBe(false)
  })
})
