import Link from 'next/link'
import { ArrowUpRight, ArrowRight } from 'lucide-react'

type Recent = { id: string; title: string; href: string; viewedAt: Date }
function mode(href: string) {
  const format = new URLSearchParams(href.split('?')[1]).get('mode')
  return format === 'videos' ? 'Video' : format === 'slides' ? 'Slides' : format === 'quick' ? 'Revision' : href.startsWith('/learn/') ? 'Course' : 'Notes'
}

export function ContinueLearningCard({ items }: { items: Recent[] }) {
  const [latest, ...rest] = items.filter(item => /^\/(learn|materials)\//.test(item.href))
  return (
    <section className="return-ticket" aria-label="Continue learning">
      <div className="ticket-cover">
        <div>
          <p>{latest ? 'Continue studying · '+mode(latest.href) : 'Start here'}</p>
          <h2>{latest?.title ?? 'Find your first lesson'}</h2>
          <Link href={latest?.href ?? '/materials'}>{latest ? 'Resume lesson' : 'Browse subjects'} <ArrowRight size={18}/></Link>
        </div>
      </div>
      {rest.length > 0 && <details>
        <summary>Recent lessons ({rest.length})</summary>
        {rest.map(item => <Link key={item.id} href={item.href}>
          <span>{mode(item.href)}</span><strong>{item.title}</strong>
          <time dateTime={item.viewedAt.toISOString()}>{item.viewedAt.toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'})}</time>
          <ArrowUpRight size={17}/>
        </Link>)}
      </details>}
    </section>
  )
}
