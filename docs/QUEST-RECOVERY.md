# Quest Studio recovery
This branch preserves the original database schema and learning routes. It updates the public landing page, shared Aurora palette, dashboard hero, and study navigation. The three existing study hubs are separate external sites; their progress is not synchronized with Lernio.
## Release checklist
1. Restore access to the original Vercel project and database; do not create a replacement database or overwrite credentials.
2. Configure DATABASE_URL, NEXTAUTH_SECRET and NEXTAUTH_URL to the actual production origin, plus GROQ_API_KEY if AI is required.
3. Back up the existing database, review pending migrations and apply with npm run db:migrate:deploy. Only seed an explicitly verified empty database.
4. Run npm ci, npm run check, npm run build and production browser smoke tests (signup, login, signout, notes, quiz, tutor, persistence and mobile navigation).
5. Deploy the validated commit, then verify production HTTP responses and runtime logs. If validation fails, leave main untouched.

## Render recovery deployment
Run as a Node web service, not a static export. Build: npm ci && npm run build. Start: npx next start -H 0.0.0.0 -p "$PORT". Set LERNIO_RECOVERY_MODE=true and LERNIO_DEMO_MODE=false while account infrastructure is unavailable. Set NEXTAUTH_URL and LERNIO_APP_URL to the assigned Render origin. After adding the original database connection and a strong NEXTAUTH_SECRET securely in the Render dashboard, verify the database and review migrations, then set LERNIO_RECOVERY_MODE=false. The application also automatically fails closed on Render if either required credential is missing. GROQ_API_KEY is needed for AI. Desktop navigation now uses a floating macOS-inspired dock and accessible all-apps launchpad instead of a sidebar.

## Existing data verification (2026-11-28)
The existing LERNIOAI Supabase project contains 12 accounts, 90 subject rows, 424 unit rows, 11 lesson rows, 8 resource rows and 55 question rows. The repository also includes static curriculum manifests and lesson notes/PDFs. These counts do not establish full historical completeness. The existing database migration history contains two applied August migrations absent from the current repository migration directory; reconcile them before any production migration. Do not run seed/reset or db push to repair this discrepancy. While recovery mode is enabled, GET /api/ready returns only aggregate readiness and recovery status, allowing credentials to be checked before opening account routes.
