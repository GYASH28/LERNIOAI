# Lernio product upgrade / Implementation checkpoint

Base: GYASH28/LERNIOAI `dc8794ba4131511cc5c176f6eea7527bb16e6eab`
(`codex/lernio-study-redesign`). This contains the Semester 4 production work
and the earlier dark-mode hotfix. No authentication, execution backend, or
database migration changes are included in this checkpoint.

| Prompt area | This checkpoint | Still open |
| --- | --- | --- |
| Discovery | Compared live and latest Git revisions; inspected route, program placement, notes, practice pools, Labs, runner, revision, tutor, and profile. Ran the file-backed academic audit. | Signed-in production QA, deeper database/operational review. |
| Editorial design | Scoped workshop, lab notebook, profile scrapbook and achievement illustrations, using current tokens. | A whole-app visual pass, responsive screenshots, assistive-tech and animation checks. |
| Materials | Real student-marked completion in lesson reader and catalogue, stored on current browser. Semester 4 bundle preserved. | Server sync where appropriate; close syllabus, teaching-depth and video gaps below. |
| Practicals | Lernio-labelled starter catalogue for both programmes in each semester; separate official sources, steps, outputs, viva and device-local progress. | Verify exact college practicals individually; expand every applicable subject, handouts, lab records and visual evidence. |
| Virtual Labs | Three existing simulators retained; real CPU scheduling experiment added. Links open the intended lab. | Full upgrade and manual verification of all existing simulators, additional labs by applicable semester. |
| Coding Lab | Editable source with line numbers, syntax colouring, account-scoped local drafts, preserved stdin and remote compiler, keyboard run and actual example-output comparison. | Broader curriculum-linked exercises and test cases, cross-device drafts, live smoke of all five compiler languages. |
| Exams / practice | Exact subject and unit selection, semester mix, deduped and balanced questions, actual availability, answer review and missed-topic handoff. | Large editorial bank expansion and written/numerical/diagram question grading, verified prior papers, resumable sessions and persisted semester-mix results. |
| Revision | Due, unit and state filters, short sessions, weak-topic scheduling, study links. | Validate every revision lesson and improve spaced-repetition evidence; fuller cross-device QA. |
| AI Tutor | Study context becomes an editable draft without auto-submission; notes and revision links survive history failure. Existing provider preserved. | Full chat visual overhaul, live provider and streaming tests. |
| Profile | Scrapbook, actual calendar/level/streak information, illustrated achievement states and existing settings preserved. | New verified badge criteria, reconciled activity across additional tools, avatar customization, cross-device and account QA. |
| Technical integration | Practical→labs/coding, exams→notes/tutor, tutor→materials/revision, device-local completion. | Profile and achievement connection for newly tracked local events; performance measurements, full release regression suite. |
| Production | No deployment for this checkpoint. | Build and verify full release before rollout; confirm exact canonical revision afterward. |

## Checkpoint 2

See [Academic reconciliation](academic-reconciliation.md) for the new Basic Maths, Applied Maths and C++ materials and the updated browser-only study record. The baseline below predates that checkpoint.

## Checkpoint 3

See [Semester 3 course correction](semester-three-correction.md) for VB.NET UIP and 8086 materials, the sourced practical outline and the form simulator.

## Checkpoint 4

See [Courses, labs and timed continuity](checkpoint-four.md) for Data Communication, Animation Techniques, timed practice resume and scores, and the remaining release gates.

## Checkpoint 5

See [Semester 5 Software Engineering](checkpoint-five.md) for separate course maps, worked clips and guides, the practical outlines, and the Critical Path Bench. Advanced Java and wider Semester 5 coverage remain open.

## Academic baseline

Audit is an inventory, not syllabus certification. The existing catalogue has 86
course placements with at least some notes. The script reports 95 missing
manifest unit ordinals, 217 depth flags, 364 lesson placements without a mapped
video and no approved external video records. Some unit headings in old
manifests are partial PDF extraction and still require human interpretation.
The 84 Semester 4 unit placements and their PDFs/clips have a separate regression
test. Exact college practicals and past papers must not be inferred from generic
guides.

Regenerate the report with `node scripts/audit-study-content.mjs --json`.

| Programme | Semester | Courses | Lesson placements | Missing unit ordinals | Lessons without video |
| --- | ---: | ---: | ---: | ---: | ---: |
| DCOMP | 1 | 7 | 49 | 4 | 49 |
| DCOMP | 2 | 7 | 51 | 3 | 46 |
| DCOMP | 3 | 7 | 40 | 9 | 31 |
| DCOMP | 4 | 7 | 62 | 0 | 16 |
| DCOMP | 5 | 8 | 37 | 6 | 37 |
| DCOMP | 6 | 9 | 45 | 7 | 45 |
| DCIOT | 1 | 7 | 34 | 9 | 34 |
| DCIOT | 2 | 7 | 33 | 18 | 28 |
| DCIOT | 3 | 7 | 40 | 7 | 31 |
| DCIOT | 4 | 7 | 55 | 0 | 10 |
| DCIOT | 5 | 9 | 29 | 22 | 29 |
| DCIOT | 6 | 4 | 8 | 10 | 8 |

## Checkpoint verification

- 232 targeted tests passed across nine files (including Semester 4 regression,
  quiz selection, coding editor persistence, scheduling, practicals and tutor).
- TypeScript check passed on the integrated implementation; targeted lint and
  patch whitespace checks passed.
- Local demo-mode HTTP 200 checks: Coding, Practicals, the new scheduling lab,
  Materials, Practice, Exams, Revision, Profile and Tutor.
- The real local quiz endpoint returned 70 questions from 97 eligible in the
  DCIOT Semester 4 mix. The bank test checks distinct prompts, variety and
  correct answer indexes after shuffling.
- The local smoke run used no production database and no production mutations.
  Mocked compiler test verifies UI/request behavior, not a remote compiler run.
  Browser screenshot, production build, full accessibility and data/AI-provider
  verification are not claimed by this checkpoint.
