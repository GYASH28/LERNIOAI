import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lernio AI',
    short_name: 'Lernio',
    description:
      'An adaptive learning workspace for diploma engineering students. Learn, practise, revise and prepare for exams.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff8ea',
    theme_color: '#7950d4',
    // Make sure the app feels native on mobile — full screen, no selection UI
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/brand/lernio-app-icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/brand/lernio-app-icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
    categories: ['education', 'productivity'],
    shortcuts: [
      {
        name: 'Learn',
        url: '/learn',
        icons: [{ src: '/brand/lernio-app-icon.svg', sizes: 'any' }],
      },
      {
        name: 'Dashboard',
        url: '/dashboard',
        icons: [{ src: '/brand/lernio-app-icon.svg', sizes: 'any' }],
      },
      {
        name: 'AI Tutor',
        url: '/tutor',
        icons: [{ src: '/brand/lernio-app-icon.svg', sizes: 'any' }],
      },
    ],
  }
}
