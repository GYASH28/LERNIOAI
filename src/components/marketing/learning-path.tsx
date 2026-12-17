import { LearningModesDemo } from './learning-modes-demo'
import { ExamRevisionDemo } from './exam-revision-demo'

export function LearningPath() {
  return (
    <section id="how-it-works" className="mini-lesson" aria-labelledby="how-heading">
      <div className="mini-intro">
        <p className="folio">Sample lesson · Data structures</p>
        <h2 id="how-heading">How does<br/>Undo work?</h2>
        <p>Type a word. Undo your last edit. You’ve just used a stack, a way of storing items that lets you remove the newest one first.</p>
        <ExamRevisionDemo/>
      </div>
      <LearningModesDemo/>
    </section>
  )
}
