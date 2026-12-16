/** Fail closed on Render until the original database and auth secret are configured. */
export function isRecoveryMode(env: { LERNIO_RECOVERY_MODE?: string; RENDER?: string; DATABASE_URL?: string; NEXTAUTH_SECRET?: string } = process.env): boolean {
  return env.LERNIO_RECOVERY_MODE === 'true' ||
    (env.RENDER === 'true' && (!env.DATABASE_URL?.trim() || !env.NEXTAUTH_SECRET?.trim()))
}

/** Only these read-only probes are intentionally exposed during recovery. */
export function isRecoveryProbe(path: string, method: string): boolean {
  return (method === 'GET' || method === 'HEAD') && (path === '/api/health' || path === '/api/release' || path === '/api/ready')
}
