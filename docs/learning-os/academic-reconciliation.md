# Academic reconciliation / Lernio upgrade checkpoint 2

Base: `GYASH28/LERNIOAI` `dc8794ba4131511cc5c176f6eea7527bb16e6eab`, including the Semester 4 release and dark-mode fix. This continuation also includes the earlier product checkpoint. No schema migration, external video import, remote commit, or production change was made.

## What changed

| Course | Source evidence (physical PDF pages) | Materials in each programme |
| --- | --- | --- |
| Semester 1 Basic Mathematics | COMP 21–25; CIoT 2–7 | Six units, six lessons, 12 explained questions, six worked clips, shared PDF |
| Semester 2 Applied Mathematics | COMP 71–73; CIoT 10–13 | Six units, eight lessons, 14 explained questions, six worked clips, shared PDF |
| Semester 3 Object-Oriented Programming with C++ | COMP 125–129 and 132; CIoT 101–105 | Six units, 11 lessons, 26 explained questions, six worked clips, shared PDF |

- The Mathematics files presented contradictory or partial unit orders. Basic Maths now separates differentiation rules from tangents/normals/extrema and includes Statistics. Applied Maths now puts linear-system iterations in Unit 3, probability distributions in Unit 4, differential equations in Unit 5 and root-finding in Unit 6. Its practical tutorial labels conflict with the course-content headings; the notes follow the course-content table. Nonmatching topics were removed from the required sequence, not reassigned to unrelated units. Related older Basic Maths bookmarks still redirect to their correct replacements.
- C++ constructors, inheritance and polymorphism keep their original lesson URLs but land in the correct units. Notes distinguish virtual dispatch from virtual inheritance and explain that standard C++ constructors cannot be virtual.
- Both programmes resolve separate official codes to shared note content where the course outlines agree. The 18 short, silent worked examples have full text steps in the lesson, and are labelled as worked examples rather than full lectures. PDFs and practice are original Lernio material, not represented as college handouts, past papers or reviewed external lectures.
- Two practicals link to the material: Jacobi vs. Gauss–Seidel and virtual dispatch. The practical notebook defaults to the student's programme and valid semester. Profile shows genuinely saved browser-local lesson/practical checkmarks, without changing synced XP, streaks or achievements.
- File audit: missing manifest ordinals dropped from 95 to 77; 36 new clip placements correspond to 18 distinct files. Across the full catalogue, 356 lesson placements still have no validated video mapping. An ordinal with notes is not evidence of subtopic-level depth, and the remaining extracted ordinals may contain PDF artefacts.

## Verification boundary

- The new C++ examples were built with `g++ -std=c++17 -Wall -Wextra -Werror` and all seven exact outputs matched. Math examples were checked against the stated computations.
- Three PDF guides and the 18 clips were rendered and reviewed. Clip manifests and the quiz bank are exercised by regression tests. The six updated course routes, Materials, Practicals and Coding served HTTP 200 in local demo mode. The Applied Maths Unit 3 quiz returned only its two eligible questions.
- This run does not certify signed-in database, a real AI provider, five-language remote execution, cross-device sync, or desktop/mobile browser interaction. Browser installation was unavailable in this environment. Course coverage, practical and visual redesign work for the rest of the master prompt remains open. Do not mark the overall upgrade or release complete on this evidence.
