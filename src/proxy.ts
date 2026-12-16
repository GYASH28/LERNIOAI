import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { buildContentSecurityPolicy } from '@/lib/security/content-security-policy'
import { isRecoveryMode, isRecoveryProbe } from '@/lib/recovery-mode'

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
  const path = req.nextUrl.pathname
  if (isRecoveryMode()) {
    if (isRecoveryProbe(path, req.method)) return NextResponse.next()
    if (path.startsWith('/api/') || path === '/api') return NextResponse.json({ error: 'Lernio accounts are temporarily unavailable during recovery.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
    if (!['/', '/privacy', '/terms', '/support'].includes(path) && !/\.(?:svg|png|jpe?g|webp|ico|woff2?|css|js)$/i.test(path)) return NextResponse.redirect(new URL('/#workspace', req.url))
  }
  if (path.startsWith('/api/') || path === '/api') return NextResponse.next()
  const nonce = createNonce()
  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-nonce', nonce)
  // Next.js reads the request CSP to attach the nonce to its hydration scripts.
  const policy = buildProxyContentSecurityPolicy(nonce)
  requestHeaders.set('Content-Security-Policy', policy)
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })
  response.headers.set('Content-Security-Policy', policy)
  response.headers.set('x-nonce', nonce)
  return response
}

export default proxy

export const config = {
  matcher: [
    '/api/:path*',
    // Exclude from middleware:
    // - api/*             (API routes handle their own auth)
    // - _next/static, _next/image, favicon.ico, brand/, etc. (static assets)
    '/((?!api|_next/static|_next/image|favicon.ico|brand/|theme-no-flash.js|sw.js|robots.txt|sitemap.xml|manifest.webmanifest|lesson-notes).*)',
  ],
}
