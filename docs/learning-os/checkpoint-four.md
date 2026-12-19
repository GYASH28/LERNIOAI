# Lernio checkpoint 4 / Courses, lab work and timed-exam continuity

Base: GYASH28/LERNIOAI dc8794ba4131511cc5c176f6eea7527bb16e6eab. Includes checkpoints 1–3 and preserves their fixes. No GitHub mutation, production deploy, database writes or migration.

## Learning materials and exercises

| Subject | Official R23 source (physical PDF pages) | New verified scope |
| --- | --- | --- |
| Data Communication, DCOMP R23CP2404 | COMP curriculum 141–146; content 142–144, practical outline 144–145, theory marks 145 | Six units, 10 lessons, 20 explained MCQs, six worked clips and one printable guide |
| Animation Techniques, DCOMP R23CP1402 and DCIoT R23CI1602 | COMP 152–156 and CIoT 25–29; content COMP 153–154, CIoT 26 | Six units, six lessons, 12 explained MCQs, six shared worked clips and one printable guide |

- Data Communication now separates the communication model, media, coding/modulation, switching/multiplexing, standards, and broadband/cellular/satellite units. Kept existing matching note URLs, moved the switching lesson to its correct unit, and report mark allocations as marks, not percentages. The source has conflicting teaching-hour and credit labels; no new credit/hour claim is made. This is not a full topic-by-topic coverage certification.
- Animation Techniques now covers graphics coordinates, OpenGL transforms and GLUT, Blender, timing/textures, and editing/correction instead of presenting CSS animation as required. The outline has no theory paper, so there are no invented unit weights. Historical examples and modern tools are clearly labelled.
- The Sampling & PCM bench computes sine samples, a folded alias frequency, quantization codes and raw bitrate from the actual inputs. The transformation bench renders the real order-dependent result for a triangle. Both have accessible controls and reset, route directly from practical exercises, and do not claim to execute a radio, OpenGL renderer or Blender project. Three authored Lernio practicals were added. Original 32-second clips are worked examples, not full lectures or copied videos.

## Timed practice, analytics and follow-through

- Subject, unit, and semester-mix rounds keep their exact question order, selected answers, and absolute deadline on the same browser, scoped to the current account and programme/semester. On return, students can resume, review an expired round, or explicitly discard it. A stale tab cannot overwrite a replacement draft. No browser-only value is written to authoritative attempts or profile XP.
- Mixed and subject results are idempotently stored by run ID in the browser's Recent Scores. Semester mix gets a real term link, not a fake subject code. The result view groups up to five missed units and reports wrong versus skipped separately, with direct notes and a validated unit-filtered exam link.
- Synced Analytics does not plot unfinished or invalid attempts as 0%; real completed 0% results remain valid. Browser-only recent scores and synced charts remain separate.

## What remains

Course-level work across the other semesters is not exhaustive. Reviewed external lectures, complete official lab-manual sourcing, non-MCQ grading, live AI and cloud execution integration tests, real-device mobile/A11y passes, cross-device resume, full profile/achievements redesign, and production release QA remain open. Checkpoint 4 must not be promoted as the finished master brief.

## Evidence at packaging

- TypeScript passed after generating the Prisma client from the existing schema. All 12 curriculum manifests validated. The file-backed audit reported no integrity errors, 120 distinct local worked clips total, and 71 flagged unfilled manifest ordinals (previously 74); those flags are not a count of verified missing official units.
- 354 focused checks passed, including exam refresh/resume with one completion record, mixed-scope isolation, truthful chart data, guided lab controls, and clip-to-lesson links.
- Local demo HTTP served both new lesson routes and both lab deep links with expected content. The Semester 3 timed-practice page was also observed returning HTTP 200. No real database or browser visual claims are made.
- Both revised PDFs and sampled video frames were rendered and visually checked. All 12 new clips probed as 32-second H.264 files.
