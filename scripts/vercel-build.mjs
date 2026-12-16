import { spawnSync } from 'node:child_process'

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit', env: process.env, shell: process.platform === 'win32' })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}
const production = process.env.VERCEL_ENV === 'production'
if (production && process.env.LERNIO_DEMO_MODE === 'true') {
  throw new Error('Demo mode must not be enabled in production.')
}
if (production && (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET)) {
  throw new Error('Configure the existing DATABASE_URL and NEXTAUTH_SECRET before releasing production.')
}
run('npx', ['prisma', 'generate'])
// Database migrations and seed operations are deliberately separate from builds.
// Deploy reviewed migrations against the intended database using npm run db:migrate:deploy.
// Never run prisma db push --accept-data-loss from CI or a hosting build.
run('npx', ['next', 'build'])
