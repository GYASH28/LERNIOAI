# Design
## Source of truth
Active · 17 December 2026. README, src/app routes, src/styles, content/curriculum, Materials reader, public/brand and tests/e2e. No supplied screenshot baseline.
## Brand
An engineering notebook for CWIT. Demonstrate a concept before asking for an account. Preserve Lernio’s mark and LEO.
## Product goals
Reach a specific lesson, compare explanations and return to the same subject. Measure with keyboard and mobile journeys. Preserve access boundaries.
## Personas and jobs
Students study between classes. Staff manage cohorts and review resources on denser screens.
## Information architecture
Public lab and tour → account → dashboard → Learn or Materials → study modes. Keep tools and staff queues directly addressable.
## Design principles
|Direction|Originality|Fit|Impact|Usability|
|---|---|---|---|---|
|Engineering notebook with live circuit|High|High|High|Immediate practice, quiet reading|
|Campus photo essay|Medium|High|High|Heavy on mobile|
|Command console|Medium|Medium|High|Unfamiliar to first years|
|Library catalogue|Medium|High|Medium|Great retrieval, weak teaching|
|Illustrated quest map|High|Medium|High|Slow for returning students|

Choose the notebook. Keep its diagrams functional and reserve dense ornament for the opening exercise.
## Visual language
Ink and cobalt on warm paper, yellow output indicators, serif display, Geist controls, ruled lists and compact labels. Motion indicates state changes.
## Components
Use semantic tokens, studio.css, TopBar, AuthShell and existing controls. Preserve alternate palettes and high contrast.
## Accessibility
Target WCAG AA. Visible focus, labelled toggles, keyboard tabs, text equivalents, reduced motion.
## Responsive behavior
Stack the lab and filters on phones. Keep long code and tables scrollable within their panels.
## Interaction states
Show a clear reset for empty results. Keep text available during media failures. Distinguish reviewed lectures and personal links.
## Content voice
Use course names, concrete actions and honest coverage.
## Implementation constraints
Next App Router. Preserve server authorization and published resource policy. Check production rendering and mobile overflow.
## Open questions
- [ ] Faculty reviewers own approval of pending lecture candidates.

## Replacement brief · 17 December
The notebook was rejected for simplicity and layout. Reconsider the whole composition.

| Approach | Originality | Brand fit | Impact | Usability |
|---|---|---|---|---|
| A flying engineering campus with clickable buildings, transit signs and a study directory | High | High | High | Direct course search and explicit action labels |
| A radio desk of narrated lectures with a station dial | High | Medium | High | Hard to navigate without audio |
| A publication led by rotating student projects | Medium | High | High | Requires current project photography |
| An interactive exploded mainboard linking to tools | High | Medium | High | Dense and difficult to scale to phones |
| A live weekly desk calendar with planner entries as the main navigation | Medium | High | Medium | Best for returning students with data |

Choose the flying campus. Compose a panoramic, illustrated sky with a huge compact type lockup, search at the point of entry, a deep ink directory for the lessons and tools, and a working lab below. Use graphic architecture as wayfinding. Keep active learning surfaces quieter, with persistent context and a short path to the next task. Move history and study actions above statistics. Preserve authenticated workflows and the brand symbol.
