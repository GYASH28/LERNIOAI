/** Build artifacts only. Database migrations and seeds are explicit release operations.
 * Run npm run db:deploy against an approved database after backup and before promotion.
 * Preview builds must never mutate a shared production database.
 */
import { spawnSync } from 'node:child_process'

if (process.env.LERNIO_DEMO_MODE === 'true' && process.env.VERCEL_ENV === 'production') {
  console.error('[vercel-build] Refusing production build with demo mode enabled.')
  process.exit(1)
}

if (process.env.VERCEL_ENV === 'production' && !process.env.DATABASE_URL) {
  console.error('[vercel-build] Production requires DATABASE_URL.')
  process.exit(1)
}

function run(args) {
  const result = spawnSync('npx', args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

run(['prisma', 'generate'])
run(['next', 'build'])
