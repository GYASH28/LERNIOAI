import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
export const GUEST_COOKIE='lernio_preview_guest'
export const GUEST_DATABASE='lernio_guest_demo_db'
export function guestPreviewEnabled(env:Record<string,string|undefined>=process.env):boolean {
 if(env.LERNIO_GUEST_PREVIEW!=='true')return false
 // Fail closed: this code must never authenticate a visitor against a real database.
 if(env.RENDER!=='true'||env.RENDER_GIT_BRANCH!=='preview/guest-quest-studio'||!env.DATABASE_URL||!env.NEXTAUTH_SECRET||env.NEXTAUTH_SECRET.length<32)throw Error('Guest preview requires isolated Render configuration.')
 const url=new URL(env.DATABASE_URL)
 if(!['postgres:','postgresql:'].includes(url.protocol)||decodeURIComponent(url.pathname)!=='/'+GUEST_DATABASE||decodeURIComponent(url.username)!=='lernio_guest_demo_db_user'||!url.hostname.startsWith('dpg-dchai7ou01pc738i2kqg'))throw Error('Guest preview is not connected to its dedicated database.')
 return true
}
function signature(id:string,secret:string){return createHmac('sha256',secret).update('lernio-guest-v1:'+id).digest('hex')}
export function mintGuest(secret:string){const id=randomUUID();return id+'.'+signature(id,secret)}
export function verifyGuest(token:string|undefined,secret:string):string|null{
 if(!token)return null
 const [id,sig,...rest]=token.split('.')
 if(rest.length||!id||!sig||!/^[a-f0-9-]{36}$/.test(id)||!/^[a-f0-9]{64}$/.test(sig))return null
 return timingSafeEqual(Buffer.from(sig,'hex'),Buffer.from(signature(id,secret),'hex'))?id:null
}
