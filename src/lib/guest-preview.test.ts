import {describe,expect,it} from 'vitest'
import {guestPreviewEnabled,mintGuest,verifyGuest} from './guest-preview'
describe('guest preview isolation',()=>{
 const secret='a'.repeat(64)
 it('rejects forged identities',()=>{const token=mintGuest(secret);expect(verifyGuest(token,secret)).toBeTruthy();expect(verifyGuest(token,'other')).toBeNull();expect(verifyGuest(token+'x',secret)).toBeNull()})
 it('defaults to disabled',()=>expect(guestPreviewEnabled({})).toBe(false))
 it('rejects production database even when flag enabled',()=>expect(()=>guestPreviewEnabled({LERNIO_GUEST_PREVIEW:'true',RENDER:'true',RENDER_GIT_BRANCH:'preview/guest-quest-studio',NEXTAUTH_SECRET:secret,DATABASE_URL:'postgresql://user:pass@prod.example.com/main'})).toThrow())
})
