export type Track = 'DCOMP' | 'DCIOT'
export type Practical = {
  id: string; semester: number; track: Track | 'both'; subject: string; title: string;
  tools: string; steps: readonly string[]; result: string; viva: readonly [string, string];
  launch?: string;
}

export const curriculum: Record<Track, string> = {
  DCOMP: 'https://cwit.mespune.org/wp-content/uploads/2021/07/COMPUTER-MPECS-23-CURRICULUM.pdf',
  DCIOT: 'https://cwit.mespune.org/wp-content/uploads/2023/07/IOTR23_ALL_Curriculam-FINALV.pdf',
}

export const uipPracticalOutline = [
  {title:'Set up the VB development tools and identify the IDE panels', unit:1, lesson:'vbnet-runtime-and-console'},
  {title:'Calculate simple interest with a console program', unit:2, lesson:'vbnet-types-input-and-branching'},
  {title:'Practise branching and iteration with a console program', unit:2, lesson:'vbnet-types-input-and-branching'},
  {title:'Use String operations and named Enum values', unit:3, lesson:'vbnet-arrays-strings-and-enums'},
  {title:'Create fixed-size and resizable array examples', unit:3, lesson:'vbnet-arrays-strings-and-enums'},
  {title:'Factor calculation into a function', unit:3, lesson:'vbnet-functions-and-exceptions'},
  {title:'Handle an expected runtime failure', unit:3, lesson:'vbnet-functions-and-exceptions'},
  {title:'Build a form with a button, text box and label', unit:4, lesson:'vbnet-winforms-controls'},
  {title:'Compare list, combo, check and radio controls', unit:4, lesson:'vbnet-winforms-controls'},
  {title:'Open an MDI child and test a modal dialog', unit:5, lesson:'vbnet-dialogs-mdi-and-events'},
  {title:'Wire event handlers and observe the UI response', unit:5, lesson:'vbnet-dialogs-mdi-and-events'},
  {title:'Organize document commands with a menu strip', unit:5, lesson:'vbnet-dialogs-mdi-and-events'},
  {title:'Draw and repaint a set of shapes', unit:6, lesson:'vbnet-gdi-paint-and-shapes'},
  {title:'Connect to a practice database and read back a record', unit:6, lesson:'vbnet-adonet-and-local-data'},
] as const

export function uipPracticalSource(track: Track) {
  return track === 'DCIOT'
    ? { code: 'R23CI2605', page: 150, pages: '150', url: curriculum.DCIOT + '#page=150' }
    : { code: 'R23CP2405', page: 149, pages: '149–150', url: curriculum.DCOMP + '#page=149' }
}

const seOutlines = {
  DCOMP: {
    code: 'R23CP2409', pages: '226–227', firstPage: 226,
    titles: [
      'Analyse requirements for a sample application',
      'Build a data dictionary',
      'Draw an entity–relationship diagram',
      'Convert the entity–relationship model into database tables',
      'Draw the application use-case diagram',
      'Decompose a data flow diagram through level 3',
      'Write test cases for the sample application',
      'Use a Jira board to track project work',
    ],
  },
  DCIOT: {
    code: 'R23CI2610', pages: '211', firstPage: 211,
    titles: [
      'Set a project title, problem and scope',
      'Select a process model and list its tasks',
      'Gather and analyse software requirements',
      'Write a software requirements specification',
      'Write use cases and draw a use-case diagram',
      'Model the workflow in an activity diagram',
      'Build data-flow, decision-table and entity–relationship models',
      'Build class, sequence and state-transition diagrams',
      'Prepare a decision table for key scenarios',
      'Derive test cases from the requirements specification',
      'Prepare black-box functional checks',
      'Draft a risk mitigation, monitoring and management plan',
    ],
  },
} as const

export function softwareEngineeringPracticalSource(track: Track) {
  const outline = seOutlines[track]
  return { ...outline, url: curriculum[track] + '#page=' + outline.firstPage }
}

export const practicals: readonly Practical[] = [
  {id:'sheet-bounds',semester:1,track:'both',subject:'Fundamentals of ICT',title:'Distinguish a missing mark from zero',tools:'Spreadsheet app',steps:['Enter 18, 0, blank and 14 in B2:B5.','Compare SUM(B2:B5), COUNT(B2:B5) and AVERAGE(B2:B5).','Replace the blank with numeric zero. Recalculate, record the difference, and undo.'],result:'Both sums are 32. Counts are 3 then 4; averages are 10.67 and 8.',viva:['Why does an absent mark change the denominator?','AVERAGE skips empty cells but counts a recorded zero.']},
  {id:'c-negative-count',semester:2,track:'both',subject:'Programming in C',title:'Count negatives without reading past the array',tools:'Lernio Coding Lab or a C compiler',steps:['Declare int values[] = {4, -1, 0, -7, 2}. Find its length with sizeof values / sizeof values[0].','Set count to zero. Loop while i is less than the length; increment count when values[i] < 0.','Try an all-nonnegative array and a one-element negative array.'],result:'Expected counts: 2, 0, 1. If zero was counted, inspect the comparison.',viva:['Why is i <= length wrong?','It reads one position past the array.'],launch:'/coding'},
  {id:'math-latest-values',semester:2,track:'both',subject:'Applied Mathematics',title:'Compare two iteration sheets',tools:'Spreadsheet or paper',steps:['Start with x=y=z=0 and the equations 4x+y=5, x+5y+z=7, y+4z=5.','Make one Jacobi row using only the previous row, then one Gauss–Seidel row using the latest values.','Compute b−Ax for both rows. Explain why your row is an approximation rather than the exact solution.'],result:'Jacobi: (1.25, 1.4, 1.25). Gauss–Seidel: (1.25, 1.15, 0.9625). The exact solution is (1,1,1).',viva:['Which row can use its newly computed x for y?','Gauss–Seidel. Jacobi uses a snapshot of the preceding row.']},
  {id:'cpp-probe-dispatch',semester:3,track:'both',subject:'Object-Oriented Programming with C++',title:'Route the same read command to two sensors',tools:'C++17 compiler or Lernio Coding Lab',steps:['Define a base Probe with pure virtual int read() const and a virtual destructor.','Make two derived types: a fixed sensor reading 10 and an offset sensor reading 10+3.','Pass both to one print(const Probe&) function. Change the offset to −2 and repeat.'],result:'The initial reads are 10 and 13; after changing the offset, they are 10 and 8. The print function does not change.',viva:['What would happen if Probe were passed by value?','A pure virtual method makes Probe abstract, so passing it by value is not allowed.'],launch:'/coding?language=cpp'},
  {id:'vb-console-check',semester:3,track:'both',subject:'User Interface Programming',title:'Separate a build error from a bad input',tools:'A VB console project in Visual Studio on Windows, or modern .NET console SDK',steps:['Run the console example from Unit 1 and record its two output lines.','Temporarily misspell Console and build again. Restore the original line.','In Unit 2 run the sample twice, with 2000 then with abc. Compare the program output and compiler output.'],result:'Lab ready and 5 print first. The misspelling prevents compilation. A valid principal prints 200.00 and 6; ordinary bad text gets a validation message.',viva:['Why does abc not produce a build error?','The text is supplied at runtime. TryParse allows the program to report it as validation feedback.']},
  {id:'vb-form-boundaries',semester:3,track:'both',subject:'User Interface Programming',title:'Trace an Add button across valid and invalid inputs',tools:'Lernio Form Trace; optional VB Windows Forms project on Windows',steps:['Predict branch, label and focus for quantity 1, 99, 0, 100, 3.5 and abc.','Test each input in the simulator and record the trace.','Enter 3 followed by invalid text; check that the old success message is replaced. In the Windows IDE recreate the handler if available.'],result:'1 and 99 are accepted. Invalid values replace the status with an error and return focus to the text box.',viva:['Why not leave the previous success visible?','It now refers to an earlier submission and can mislead the user about the current input.'],launch:'/labs?lab=vb-form'},
  {id:'vb-modal-cancel',semester:3,track:'both',subject:'User Interface Programming',title:'Design a cancellable colour picker',tools:'VB Windows Forms project on Windows',steps:['Add ChooseColorButton and PreviewPanel to Form1. Open a ColorDialog on click.','Test a new colour with OK and a different visible choice followed by Cancel.','Close the dialog using the window close control, then repeat and test again with keyboard shortcuts.'],result:'Only OK changes the background. Closing or cancelling keeps the last confirmed colour.',viva:['Does opening a dialog immediately apply the result?','No. Apply the value after checking for DialogResult.OK.']},
  {id:'vb-paint-state',semester:3,track:'both',subject:'User Interface Programming',title:'Keep a diagram visible after repaint',tools:'VB Windows Forms project on Windows',steps:['Draw a rectangle and a circle inside Paint. Give the circle a 60×60 bounding box.','Cover and uncover the window or resize it. Confirm the shapes are drawn again.','Store an adjustable colour as field state. Change it in a button handler and call Invalidate.'],result:'Each repaint redraws from the current state. No drawing disappears when the view is uncovered.',viva:['Which graphics objects can your handler dispose?','Only those it created and owns, not e.Graphics or shared stock brushes.']},
  {id:'dc-compare-sampling',semester:3,track:'DCOMP',subject:'Data Communication',title:'See what undersampling hides',tools:'Lernio Sampling & PCM bench',steps:['Set the signal to 4 Hz and sample at 16 samples/second. Sketch the circle and square markers.','Choose Try undersampling, then compare a 9 Hz wave sampled at 12 samples/second with the computed alias.','Increase PCM word length from 3 to 5 without changing sampling rate. Record the word length and payload rate.'],result:'The 9 Hz tone aliases to 3 Hz; at 12 samples/s, 3-bit words carry 36 raw bits/s and 5-bit words carry 60 raw bits/s.',viva:['Can using more bits per sample undo aliasing?','No. Quantization resolution and time sampling are independent; an aliased signal needs adequate sampling and input filtering.'],launch:'/labs?lab=dc&experiment=sampling'},
  {id:'graphics-transform-order',semester:3,track:'both',subject:'Animation Techniques',title:'Rotate and translate the same triangle in two orders',tools:'Lernio Transformation Bench or graph paper',steps:['Set angle to 90° and x shift to 3. Mark vertex A at (1,0) on paper.','Choose Rotate → translate and compare the result with your drawing.','Swap the order. Reset offsets and see when these two operations happen to match.'],result:'Vertex A ends at (3,1) when rotated first and (0,4) when translated first. With a zero translation the two orders match.',viva:['Which matrix acts first in T·R·v?', 'R acts on v first under the column-vector convention.'],launch:'/labs?lab=graphics-transform'},
  {id:'animation-bounce-and-edit',semester:3,track:'both',subject:'Animation Techniques',title:'Animate a bounce and check the final export',tools:'Blender or a frame sketch; any editor for export',steps:['Use 24 frames per second. Plan start at frame 1, contact at frame 21 and rebound at frame 25.','Keyframe vertical position and add squash at contact with horizontal compensation. Compare a linear pass with your revised spacing.','Export a short clip, check that contact occurs at the intended frame and that the floor does not intersect the ball.'],result:'Falling positions spread near impact. A readable contact pose compresses the ball without losing its visual mass. The project remains a practice clip, not a college submission.',viva:['Why check the rendered clip?', 'Timeline previews do not prove proper timing, camera view or output encoding.']},
  {id:'sort-prefix',semester:3,track:'both',subject:'Data Structures',title:'Trace an insertion sort',tools:'Lernio Data Structures Visualizer or paper',steps:['Use the values 7, 3, 5 and 3. Label the two 3s A and B.','Insert each new item into the sorted prefix, shifting only values strictly greater than the key.','Record the prefix after each pass and check the two equal entries.'],result:'Prefixes start 3,7 and 3,5,7. The final order is 3A,3B,5,7.',viva:['What makes this version stable?','It never moves a later equal item ahead of an earlier one.'],launch:'/labs?lab=ds'},
  {id:'ax-zero',semester:3,track:'DCOMP',subject:'Microprocessors & Its Programming',title:'Observe AX and the zero flag',tools:'Lernio 8086 simulator',steps:['Enter MOV AX, 5; ADD AX, 3; SUB AX, 8; HLT, with each instruction on its own line.','Single-step and record AX and the zero flag.','Replace 8 with 7 in SUB and compare.'],result:'AX moves through 5, 8 and 0; SUB sets the zero flag. With 7, AX becomes 1.',viva:['Does MOV update the 8086 zero flag?','No. Inspect the result of arithmetic instructions instead.'],launch:'/labs?lab=mp8086'},
  {id:'8086-counted-sum',semester:3,track:'DCOMP',subject:'Microprocessors & Its Programming',title:'Add the same word three times',tools:'Lernio 8086 subset simulator',steps:['Set AX=0, BX=2 and CX=3. Label an ADD AX, BX instruction as sum.','Follow it with DEC CX, JNZ sum and HLT. Assemble and step through each instruction.','Observe the sum and zero flag. Repeat from reset after changing BX to 4.'],result:'AX ends at 6 or 12 respectively; CX becomes zero. DEC sets ZF when the count reaches zero, so the final JNZ falls through.',viva:['Are DEC/JNZ and LOOP identical?', 'They can implement the same count here, but DEC changes flags while LOOP does not.'],launch:'/labs?lab=mp8086'},
  {id:'sensor-thresholds',semester:3,track:'DCIOT',subject:'Internet of Things and Applications',title:'Keep a noisy threshold from flickering',tools:'Paper, spreadsheet or Coding Lab',steps:['Start OFF and feed readings 49,51,50,52,49,47.','First switch ON at 50 or higher and OFF below 50.','Next switch ON at 52, OFF at 48, and retain the previous state between them.'],result:'Single threshold: off,on,on,on,off,off. Two thresholds: off,off,off,on,on,off.',viva:['What is the tradeoff?','Fewer unnecessary switches, but larger changes are needed to change state.'],launch:'/coding'},
  {id:'sql-absent-row',semester:4,track:'both',subject:'Database Management Systems',title:'Count loans without dropping members',tools:'SQLite or DB Browser for SQLite',steps:['Create Member(id) rows 1,2,3 and Loan(id,member_id) rows (1,1),(2,1),(3,2).','LEFT JOIN Member m to Loan l ON m.id = l.member_id; select m.id and COUNT(l.id), ordered and grouped by m.id.','Compare with COUNT(*) and with INNER JOIN.'],result:'LEFT JOIN with COUNT(l.id) returns (1,2),(2,1),(3,0). INNER JOIN omits member 3.',viva:['Why not use COUNT(*)?','It also counts the unmatched row supplied by the LEFT JOIN.']},
  {id:'schedule-first',semester:4,track:'DCOMP',subject:'Operating System',title:'Compare two scheduling policies',tools:'Lernio scheduling simulator',steps:['Load the example jobs in the simulator and note their arrival and burst times.','Run first-come, first-served. Record each waiting time.','Use round-robin with quantum 2, then change it to 4 and compare the trace.'],result:'The trace and waiting times recalculate; a smaller quantum lets ready jobs get a turn sooner but adds more switching.',viva:['What is turnaround time?','Completion time minus arrival time.'],launch:'/labs?lab=schedule'},
  {id:'python-readings',semester:4,track:'both',subject:'Python Programming',title:'Reject non-numeric and non-finite readings',tools:'Python 3 or Lernio Coding Lab',steps:['Use input strings 12.5, bad, 9.5 and nan.','Convert with float in try/except ValueError, then accept a value only if math.isfinite returns True.','Average accepted numbers if there are any. Run again with entirely bad data.'],result:'2 accepted, 2 rejected, mean 11.0. Empty output set should produce a clear message instead of dividing by zero.',viva:['Why is catching ValueError not enough?','float("nan") succeeds, so it must be filtered explicitly.'],launch:'/coding?language=python'},
  {id:'se-critical-path',semester:5,track:'both',subject:'Software Engineering',title:'Find which task controls your delivery date',tools:'Lernio Critical Path Bench or paper',steps:['Use A=2, B=4, C=3 and D=2. B and C follow A; D follows both. Find earliest finish and slack.','Enable Make C wait for B and rerun. Explain the change without increasing any duration.','Reset, increase C to 5 days, and record which branch becomes critical.'],result:'Baseline finish is day 8 with 1 day slack for C. Making C wait for B moves finish to day 11; resetting and changing C to 5 moves it to day 9.',viva:['Why is the maximum predecessor finish used?','A task cannot start until every incoming dependency finishes.'],launch:'/labs?lab=project-path'},
  {id:'se-trace-srs',semester:5,track:'both',subject:'Software Engineering',title:'Trace one requirement from story to evidence',tools:'Paper, spreadsheet or text editor',steps:['Write R-03 for recording completion and specify what happens on refresh or failed save.','Add columns for the normal, blocked and already-completed cases. Define the response and data change for each.','Simulate the three cases with a partner. Mark untested outcomes rather than claiming they pass.'],result:'Each requirement has at least one case. Failed saves are not shown as confirmed and a repeated save does not create another record.',viva:['What does a missing trace link indicate?','The requirement may lack evidence, or a case may have no requirement rationale.']},
  {id:'acceptance-booking',semester:5,track:'both',subject:'Software Engineering',title:'Turn a booking story into acceptance tests',tools:'Text editor or notebook',steps:['Set a test room capacity of 2 and decide how duplicate sign-ups count.','Write Given/When/Then checks for the second booking, a duplicate, and a full room.','Trace Ada, Noor, Noor again, then Sam.'],result:'Ada and Noor are accepted. The duplicate and the over-capacity request do not increase the count.',viva:['What does an acceptance test describe?','Observable behavior, not the internal database design.']},
  {id:'telemetry-dedup',semester:5,track:'DCIOT',subject:'IoT Architecture and Protocols',title:'Deduplicate synthetic telemetry',tools:'Paper or Python using synthetic packets',steps:['List (A,1,24), (A,2,24), (A,2,24), (B,2,18) as device, sequence and reading.','Accept only the first occurrence of each device/sequence pair.','Repeat deduplicating by reading alone and explain which valid item is lost.'],result:'Three samples are accepted; only the repeated (A,2,24) is discarded.',viva:['Why use both fields as the key?','Different devices can use the same sequence and different events can have equal values.'],launch:'/coding?language=python'},
  {id:'test-boundary',semester:6,track:'both',subject:'Software Testing Tools and Automation',title:'Test both edges of a valid range',tools:'Text editor and an optional local test runner',steps:['Specify integer values 1 through 10 inclusive.','Define expected results for 0,1,2,9,10,11 and 5.5.','Trace against a predicate, then temporarily change <= 10 to < 10; restore after testing.'],result:'1,2,9,10 pass. The changed predicate breaks the 10 case.',viva:['Does this prove every defect is caught?','No. It shows that the boundary assertion detects that particular regression.'],launch:'/coding'},
]

export function filterPracticals(track: Track, semester: number) {
  return practicals.filter(item => item.semester === semester && (item.track === 'both' || item.track === track))
}

export function notebookScope(profile?: { departmentCode?: string | null; semesterNumber?: number | null } | null): {
  track: Track; semester: number
} {
  const semester = profile?.semesterNumber
  return {
    track: profile?.departmentCode === 'CIOT' ? 'DCIOT' : 'DCOMP',
    semester: semester != null && Number.isInteger(semester) && semester >= 1 && semester <= 6 ? semester : 1,
  }
}
