import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'

if (!process.env.LEO_PGLITE_TEST_ROOT) throw new Error('Point LEO_PGLITE_TEST_ROOT to an isolated directory with @electric-sql/pglite installed.')
const require = createRequire(process.env.LEO_PGLITE_TEST_ROOT + '/package.json')
const { PGlite } = require('@electric-sql/pglite')
const db = new PGlite()
try {
  await db.exec(`CREATE TABLE "User" (id TEXT PRIMARY KEY); INSERT INTO "User" VALUES ('ada'),('lin');`)
  const migration=await readFile(new URL('../prisma/migrations/20261219000000_add_tutor_preferences/migration.sql',import.meta.url),'utf8')
  await db.exec(migration)
  assert.equal((await db.query('SELECT id FROM "User" ORDER BY id')).rows.length,2)
  await db.query('INSERT INTO "TutorPreference" ("userId","updatedAt") VALUES ($1,NOW())',['ada'])
  assert.deepEqual((await db.query('SELECT "language","useProgress" FROM "TutorPreference" WHERE "userId"=$1',['ada'])).rows,[{language:'default',useProgress:false}])
  await assert.rejects(db.query('INSERT INTO "TutorPreference" ("userId","language","updatedAt") VALUES ($1,$2,NOW())',['lin','not-a-language']))
  await assert.rejects(db.query('INSERT INTO "TutorPreference" ("userId","updatedAt") VALUES ($1,NOW())',['missing-account']))
  await assert.rejects(db.query('INSERT INTO "TutorPreference" ("userId","updatedAt") VALUES ($1,NOW())',['ada']))
  await db.query('DELETE FROM "User" WHERE id=$1',['ada'])
  assert.equal((await db.query('SELECT "userId" FROM "TutorPreference"')).rows.length,0)
  assert.equal((await db.query('SELECT id FROM "User"')).rows.length,1)
  process.stdout.write('LEO migration: existing rows preserved, defaults, enums, identity FK, one preference row per student, and cascade deletion passed.\n')
} finally {
  await db.close()
}
