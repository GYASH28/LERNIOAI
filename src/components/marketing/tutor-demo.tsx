import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export function TutorDemo() {
  return (
    <section id="ai-tutor" className="leo-study" aria-labelledby="tutor-heading">
      <div className="leo-window" aria-hidden="true"/>
      <div>
        <p className="folio">Meet LEO · AI tutor</p>
        <h2 id="tutor-heading">Stuck on a step?</h2>
        <p>Bring LEO a question from your lesson. Ask for a simpler explanation, a code example or another problem to solve.</p>
        <details>
          <summary>Example question · Why do trees use recursion?</summary>
          <p>Each branch is itself a smaller tree. For a pre-order traversal, visit the root, then repeat the same steps for each child. Stop when there’s no node left to visit.</p>
        </details>
        <Link href="/tutor">Open the tutor <ArrowRight size={18}/></Link>
        <small>Live replies require a connected AI provider. Check answers against your course material.</small>
      </div>
    </section>
  )
}
