# Semester 3 course correction / Lernio checkpoint 3

This patch targets GitHub base dc8794ba4131511cc5c176f6eea7527bb16e6eab and includes both previous checkpoints. Production, GitHub and the database are unchanged.

| Corrected course | Official source (physical PDF pages) | In Lernio |
| --- | --- | --- |
| UIP: R23CP2405 and R23CI2605 | COMP 147–150; CIoT 148–151. Course content COMP 148–149 and CIoT 149; practical list COMP 149–150 and CIoT 150. | Six units, eight lessons, 20 explained practice questions, six text-led worked clips and one shared printable guide. |
| Microprocessors: R23CP2403 | COMP 134–138. Course content on 135–136, practical list on 136–137 and suggested theory weightage on 138. | Six units, seven lessons, 14 explained questions, six text-led worked clips and a printable guide. |

- UIP now teaches the actual VB.NET module: .NET, the language, arrays/functions, Windows Forms and events, graphics, and ADO.NET. The former HTML/CSS notes do not count toward the UIP outline. The course's 14 official practical outline entries link to supporting Lernio notes and the original PDF pages. They are not individual official manuals.
- Form Trace simulates one validation handler, including focus and boundary cases. It does not run VB.NET. Windows Forms and GDI+ samples require Windows; modern VB console examples are labelled separately. Technical references: [Visual Basic Windows Forms](https://learn.microsoft.com/en-us/dotnet/visual-basic/developing-apps/windows-forms/), [ReDim](https://learn.microsoft.com/en-us/dotnet/visual-basic/language-reference/statements/redim-statement), [ADO.NET readers and adapters](https://learn.microsoft.com/en-us/dotnet/framework/data/adonet/dataadapters-and-datareaders), and [SQLite in-memory databases](https://learn.microsoft.com/en-us/dotnet/standard/data/sqlite/in-memory-databases).
- Microprocessors now emphasizes 8086 rather than 8085 and covers assembly techniques, 80386/Pentium, the 8086 interrupt table, and banking and support chips. Theory marks are displayed as marks, not percentages. The printed practical hour total conflicts with the rows; no separate practical-hour total was inferred.
- The count-and-add exercise uses DEC/JNZ, instructions the existing web simulator supports. The notes distinguish their flag behaviour from LOOP. Paging, memory banking and interrupt-table notes are paper traces, not fully simulated operations.
- Four authored VB.NET practicals and one 8086 experiment were added. Fixed the practical profile nullability type error found in the previous checkpoint's attempted build.
- The audit checks unit and resource coverage, not every subtopic. Native Windows execution, live database/auth, mobile-browser interaction, and the rest of the master upgrade are not certified.

## Verification

- Local demo HTTP returned 200 with the expected headings for both UIP programme routes, the corrected Microprocessors note, the form lab and the 8086 editor. The practical exercise rendered and the UIP download matched the generated PDF byte for byte.
- The Unit 4 quiz returned three eligible questions for each UIP code. The 12 new MP4s are 32-second H.264 clips; slide previews and both PDFs were rendered and inspected.
- All 12 curriculum manifests validated. The catalogue audit reported no integrity errors and 74 unfilled manifest ordinals, down from 77. The remaining ordinals are still audit signals, not a claim that exactly 74 official units are missing.
- 323 focused checks passed on the final course changes, including a rendered component test that assembles the actual student-facing 8086 program and steps it to AX=6 and CX=0.
