import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { LabsView } from '@/components/views/labs'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'

export const dynamic = 'force-dynamic'

export default async function LabsPage({ searchParams }: { searchParams: Promise<{ lab?: string; experiment?: string }> }) {
  const { lab, experiment } = await searchParams
  const selected = lab && ['ds', 'mp8086', 'dc', 'schedule', 'vb-form', 'graphics-transform', 'project-path'].includes(lab) ? lab : undefined
  const initialExperiment = selected === 'dc' && experiment === 'sampling' ? 'sampling' : undefined
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=' + encodeURIComponent(selected ? '/labs?lab=' + selected + (initialExperiment ? '&experiment=' + initialExperiment : '') : '/labs'))

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="flex-1">
          <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
            <LabsView initialLab={selected} initialExperiment={initialExperiment} />
          </div>
        </div>
        <Footer />
      </main>
    </div>
  )
}
