import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import { DEMO_USER } from '@/lib/demo-fixtures'
import { notebookScope } from './catalogue'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'
import { PracticalsNotebook } from './notebook'

export const dynamic = 'force-dynamic'

export default async function PracticalsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=%2Fpracticals')
  const profile = process.env.LERNIO_DEMO_MODE === 'true' && user.id === DEMO_USER.id
    ? DEMO_USER
    : await db.user.findUnique({ where: { id: user.id }, select: { departmentCode: true, semesterNumber: true } }).catch(() => null)
  const scope = notebookScope(profile)
  return <div className="min-h-screen bg-background text-foreground">
    <TopBar/>
    <PracticalsNotebook student={user.id} initialTrack={scope.track} initialSemester={scope.semester}/>
    <Footer/>
  </div>
}
