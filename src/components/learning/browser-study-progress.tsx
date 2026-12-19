'use client'

import Link from 'next/link'
import { BookOpen, ClipboardCheck } from 'lucide-react'
import { practicals } from '@/app/practicals/catalogue'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useLessonCompletion } from './lesson-completion'
import { usePracticalCompletion } from './practical-completion'

export function LocalStudyProgress({ student }: { student?: string }) {
  const lessons = useLessonCompletion(student)
  const labs = usePracticalCompletion(student)
  if (!student) return null
  const practicalCount = practicals.filter(item => labs.isComplete(item.id)).length
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">This browser’s study record</CardTitle>
        <CardDescription>These checkmarks stay on this browser. They don’t change your sync, XP, or streak.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border p-3">
            <dt className="flex items-center gap-2 text-sm"><BookOpen className="size-4" aria-hidden="true" />Notes marked complete</dt>
            <dd className="my-2 text-xl font-semibold tabular-nums">{lessons.count}</dd>
            <Link href="/materials" className="inline-flex min-h-10 items-center text-sm font-semibold text-primary underline">Open materials</Link>
          </div>
          <div className="rounded-md border p-3">
            <dt className="flex items-center gap-2 text-sm"><ClipboardCheck className="size-4" aria-hidden="true" />Lernio practicals checked off</dt>
            <dd className="my-2 text-xl font-semibold tabular-nums">{practicalCount}</dd>
            <Link href="/practicals" className="inline-flex min-h-10 items-center text-sm font-semibold text-primary underline">Open the practical notebook</Link>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
