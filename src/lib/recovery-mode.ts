/** Fail closed on Render until the original database and auth secret are configured. */
export function isRecoveryMode(): boolean {
  return process.env.LERNIO_RECOVERY_MODE === 'true' ||
    (process.env.RENDER === 'true' && (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET))
}
