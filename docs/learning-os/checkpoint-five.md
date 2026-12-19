# Checkpoint 5 · Semester 5 Software Engineering

Cumulative base: `dc8794ba4131511cc5c176f6eea7527bb16e6eab` on
`codex/lernio-study-redesign`. Apply only the checkpoint 5 patch to a clean
checkout of that revision; do not apply checkpoints 1–4 ahead of it.

## What students can use

- Materials: six numbered units for each programme, with distinct theory
  maps from Unit 4 onward, two six-page PDF guides, a text-led worked
  clip for each unit, and explained practice and flashcards. The clips
  are short worked walkthroughs, not full classroom lectures.
- Computer Engineering, R23CP2409: the final three units cover testing,
  estimation/metrics, and risk/scheduling/configuration. Suggested theory
  marks are 10/15/10/15/10/10.
- Computer Engineering & IoT, R23CI2610: the final three units cover
  cost/risk, project management, and software quality assurance.
  The official summative marks table lists 10/10/15/10/15/10; the formative
  column in the teaching sequence is not the same table.
- Practicals: 8 and 12 paraphrased official-outline entries under
  Official sources, separate from the original Lernio requirements-trace
  and critical-path activities. These are not college-issued manuals.
- Virtual Labs: the Critical Path Bench at `/labs?lab=project-path`
  calculates early and late dates and slack, supports prescribed
  dependency and duration changes, and has a reset. Baseline finishes at
  day 8; requiring C to wait for B changes it to day 11. It is a
  constrained CPM classroom demo, not a scheduler with resource levelling.

## Sources consulted in the repository

- CWIT Computer Engineering R23 curriculum, physical PDF pp. 224–229;
  practical outline pp. 226–227.
- CWIT Computer Engineering & IoT R23 curriculum, physical PDF pp. 208–214;
  practical outline p. 211. The general note refers to starred practicals,
  but this release does not claim which entries are compulsory.
- Original instructional examples and questions, not prior exam questions.

## Release boundaries

No branch push, published preview, live data, migration or production
deployment. Advanced Java and remaining subjects, end-to-end signed-in
checks, real device and accessibility verification, and the final release
gates are outside this checkpoint.

## Verification

- 711 Vitest tests passed in 86 files. The one provisioned-database
  student-scope integration suite was excluded because this run had no safe
  disposable database.
- All 12 official manifests validated. Inventory: 132 unique local clips,
  66 flagged syllabus unit ordinals without corresponding notes across the
  wider catalogue, and no audit-format errors. This is a file-backed
  inventory, not certification of the full curriculum.
- Both PDFs (six pages each) and the worked-clip contact sheet were reviewed
  visually. FFprobe confirmed 12 local H.264 clips, 960×540, about 32 seconds
  each. The rendered lab regression exercises normal inputs, recalculation,
  reset, and invalid durations.
- TypeScript, targeted ESLint and Git whitespace checks passed.
- A local Next.js production build passed with demo mode off and a dummy
  database configuration. It reported an existing output-tracing warning
  in the unchanged admin note-file loader; deployment bundle size has not
  been measured.
- The locally built server served the tested guide and clip byte-for-byte.
  A signed-out Critical Path Bench link returned the app's streamed
  redirect to sign-in with the original lab callback preserved.
