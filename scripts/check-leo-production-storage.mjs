// Runs only in the explicitly opted-in production build, against the exact
// DATABASE_URL that the resulting application will use. Never mutate or log it.
import { PrismaClient } from '@prisma/client'

if (process.env.VERCEL_ENV === 'production' && process.env.LEO_STUDY_TOOLS_ENABLED === 'true') {
  const db = new PrismaClient({ errorFormat: 'minimal' })
  try {
    const rows = await db.$queryRaw`
      SELECT c.relname AS name, c.relrowsecurity AS rls,
        (has_table_privilege(current_user,c.oid,'SELECT')
          AND has_table_privilege(current_user,c.oid,'INSERT')
          AND has_table_privilege(current_user,c.oid,'UPDATE')
          AND has_table_privilege(current_user,c.oid,'DELETE')) AS app_access,
        NOT row_security_active(c.oid) AS server_only_access
      FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname IN ('TutorPreference','TutorMemoryState','TutorPlannerReceipt')
    `
    if (rows.length !== 3 || rows.some(r => !r.rls || !r.app_access || !r.server_only_access)) {
      throw new Error('LEO storage permissions are not ready')
    }
    // Validate the Prisma schema against the same database without reading rows.
    await db.tutorPreference.findMany({ take: 0 })
    await db.tutorMemoryState.findMany({ take: 0 })
    await db.tutorPlannerReceipt.findMany({ take: 0 })
    console.log('[leo-release] learner storage readiness verified')
  } catch {
    console.error('[leo-release] learner storage readiness check failed; refusing release.')
    process.exitCode = 1
  } finally {
    await db.$disconnect()
  }
}
