import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { guestPreviewEnabled, GUEST_COOKIE, mintGuest, verifyGuest } from '@/lib/guest-preview'
import { buildContentSecurityPolicy } from '@/lib/security/content-security-policy'

function createNonce() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return btoa(String.fromCharCode(...bytes))
}

function buildProxyContentSecurityPolicy(nonce: string) {
  return buildContentSecurityPolicy({
    nonce,
    nodeEnv: process.env.NODE_ENV,
    storagePublicBaseUrl: process.env.STORAGE_PUBLIC_BASE_URL,
  })
}

/**
 * Lightweight middleware — only adds CSP headers.
 * Auth is handled by getCurrentUser() in each page component.
 * No withAuth redirect (which caused the 'URL is malformed' error
 * because next-auth v4 uses relative URLs for redirects).
 */
export function proxy(req: NextRequest) {
  const guest=guestPreviewEnabled()
  const path=req.nextUrl.pathname
  if(path.startsWith('/api/')){
    if(!guest)return NextResponse.next()
    if(path.startsWith('/api/auth/')&&!['/api/auth/session','/api/auth/providers'].includes(path))return NextResponse.json({ok:false,error:{message:'Account changes are disabled in the guest preview.'}},{status:403})
    return NextResponse.next()
  }
  let minted:string|undefined
  if(guest&&!verifyGuest(req.cookies.get(GUEST_COOKIE)?.value,process.env.NEXTAUTH_SECRET!)){
    minted=mintGuest(process.env.NEXTAUTH_SECRET!)
    req.cookies.set(GUEST_COOKIE,minted)
  }
  if(guest&&['/sign-in','/sign-up','/forgot-password','/reset-password'].includes(path)){
    const response=NextResponse.redirect(new URL('/dashboard',req.url))
    if(minted)response.cookies.set(GUEST_COOKIE,minted,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:60*60*24*7})
    return response
  }
  const nonce = createNonce()
  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-nonce', nonce)
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
  response.headers.set('Content-Security-Policy', buildProxyContentSecurityPolicy(nonce))
  response.headers.set('x-nonce', nonce)
  if(guest){response.headers.set('X-Robots-Tag','noindex, nofollow');response.headers.set('Cache-Control','private, no-store')}
  if(minted)response.cookies.set(GUEST_COOKIE,minted,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:60*60*24*7})
  return response
}

export default proxy

export const config = {
  matcher: [
    // Exclude from middleware:
    // - api/*             (API routes handle their own auth)
    // - _next/static, _next/image, favicon.ico, brand/, etc. (static assets)
    '/((?!_next/static|_next/image|favicon.ico|brand/|theme-no-flash.js|sw.js|robots.txt|sitemap.xml|manifest.webmanifest|lesson-notes).*)',
  ],
}
