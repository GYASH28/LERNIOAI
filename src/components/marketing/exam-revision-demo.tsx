import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'

export function ExamRevisionDemo() {
  return (
    <nav id="exam-revision" aria-label="Practise and revise">
      <Link href="/practice?subject=R23CP2402">Try a practice round <ArrowUpRight size={18}/></Link>
      <Link href="/exams">Take a timed test <ArrowUpRight size={18}/></Link>
      <Link href="/revision">Open revision cards <ArrowUpRight size={18}/></Link>
    </nav>
  )
}
