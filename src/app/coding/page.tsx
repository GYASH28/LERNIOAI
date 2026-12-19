import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { codingLanguages, type CodingLanguage } from '@/components/learning/code-workshop-model'
import { CodePlayground } from '@/components/learning/code-playground'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'
import './workshop.css'

export const dynamic = 'force-dynamic'

export default async function CodingPage({ searchParams }: { searchParams: Promise<{ language?: string }> }) {
  const { language } = await searchParams
  const lang = codingLanguages.includes(language as CodingLanguage) ? language as CodingLanguage : 'c'
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=' + encodeURIComponent(lang === 'c' ? '/coding' : '/coding?language=' + lang))

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="coding-page">
          <p className="folio">Workshop / Programming</p>
          <h1>Coding Lab</h1>
          <CodePlayground language={lang} studentId={user.id} />
          <p className="mt-5 text-sm text-muted-foreground">Source drafts are saved in this browser for your account. Standard input stays in this tab only.</p>
        </div>
      </main>
      <Footer />
    </div>
  )
}
