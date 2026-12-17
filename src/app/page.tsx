import type { Metadata } from 'next'
import { getCurrentUser } from '@/lib/auth'
import { resolveRuntimeAuthUrl } from '@/lib/auth-policy'
import { CinematicIntro } from '@/components/marketing/cinematic-intro'
import { LandingMotionController } from '@/components/marketing/landing-motion-controller'
import { PublicHeader } from '@/components/marketing/public-header'
import { getAvailableSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { Hero } from '@/components/marketing/hero'
import { AcademicIntelligenceOS } from '@/components/marketing/academic-intelligence-os'
import { LearningPath } from '@/components/marketing/learning-path'
import { TutorDemo } from '@/components/marketing/tutor-demo'
import { LabsSection } from '@/components/marketing/labs-section'
import { CampusSection } from '@/components/marketing/campus-section'
import { RolesSection } from '@/components/marketing/roles-section'
import { TrustSection } from '@/components/marketing/trust-section'
import { FAQ } from '@/components/marketing/faq'
import { FinalCTA } from '@/components/marketing/final-cta'
import { PublicFooter } from '@/components/marketing/public-footer'

const SITE_URL =
  resolveRuntimeAuthUrl({
    configuredUrl: process.env.NEXTAUTH_URL,
    appUrl: process.env.LERNIO_APP_URL,
    vercelEnv: process.env.VERCEL_ENV,
    vercelUrl: process.env.VERCEL_URL,
    vercelProjectProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  }) ?? 'https://lernioai.vercel.app'

// Landing page — force-dynamic is safer for client components (CinematicIntro
// uses sessionStorage/window). The page is fast enough without static caching.
export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
  alternates: {
    canonical: '/',
  },
}

const softwareApplicationLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Lernio AI',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  description:
    'An adaptive learning workspace for diploma engineering students. Learn, practise, revise and prepare for exams from one personalised workspace.',
  url: SITE_URL,
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'INR',
  },
  publisher: {
    '@type': 'Organization',
    name: 'Lernio AI',
  },
}

export default async function LandingPage() {
  // Check if user is authenticated to show personalized CTA
  const authUser = await getCurrentUser().catch(() => null)
  const isAuthenticated = !!authUser

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationLd) }}
      />


      <LandingMotionController />
      <PublicHeader isAuthenticated={isAuthenticated} />

      <main className="sky-campus flex-1">
        <Hero isAuthenticated={isAuthenticated} courses={getAvailableSubjectNotes().map(s => ({
          name: s.subjectName, code: s.subjectCode, semester: s.semester,
          lessons: s.units.flatMap(u => u.lessons.map(l => ({title:l.title, slug:l.slug}))),
        }))} />
        <LearningPath />
        <TutorDemo />
        <LabsSection />
        <div className="campus-index marketing-container">
          <h2 className="marketing-h2">Around campus</h2>
          <details id="academic-os"><summary>Courses by branch and semester</summary><AcademicIntelligenceOS /></details>
          <details id="campus"><summary>Classes and attendance</summary><CampusSection /></details>
          <details><summary>Student and staff tools</summary><RolesSection /></details>
          <details><summary>Privacy and access</summary><TrustSection /></details>
        </div>
        <FAQ />
        <FinalCTA isAuthenticated={isAuthenticated} />
      </main>

      <div className="intro-slot"><CinematicIntro /></div>
      <PublicFooter />
    </div>
  )
}
