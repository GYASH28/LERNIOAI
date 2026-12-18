import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { CodePlayground } from '@/components/learning/code-playground'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'
import './workshop.css'

export const dynamic = 'force-dynamic'

export default async function CodingPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=/coding')

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="coding-page">
          <p className="folio">Workshop / Programming</p>
          <h1>Coding Lab</h1>
          <CodePlayground language="c" />
          <p className="mt-5 text-sm text-muted-foreground">Each language and example keeps its own draft until you leave or refresh this page. Copy your work before leaving.</p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
