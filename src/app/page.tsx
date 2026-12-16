import type { Metadata } from 'next'
import { getCurrentUser } from '@/lib/auth'
import { resolveRuntimeAuthUrl } from '@/lib/auth-policy'
import { QuestLanding } from '@/components/marketing/quest-landing'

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
  const authUser = await getCurrentUser().catch(() => null)
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationLd).replace(/</g, '\\u003c') }} />
    <QuestLanding isAuthenticated={Boolean(authUser)}/>
  </>
}
