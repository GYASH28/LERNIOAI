'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { GraphicsTransformLab } from './labs/graphics-transform-lab'
import { ProjectPathLab } from './labs/project-path-lab'
import { VisualBasicFormLab } from './labs/visual-basic-form-lab'
import { SchedulingLab } from './labs/scheduling-lab'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, ArrowLeft, BookOpen, ChevronRight, Clock, Cpu, ExternalLink, FlaskConical, Loader2, Waves } from 'lucide-react'
import { Mascot } from '@/components/mascots/mascot'
import { DataStructuresLab } from '@/components/views/labs/data-structures-lab'
import { MicroprocessorLab } from '@/components/views/labs/microprocessor-lab'
import { DataCommunicationLab } from '@/components/views/labs/data-communication-lab'

type LabKey = 'ds' | 'mp8086' | 'dc' | 'schedule' | 'vb-form' | 'graphics-transform' | 'project-path' | null

interface LabMeta {
  key: Exclude<LabKey, null>
  title: string
  subtitle: string
  description: string
  mascot: 'byte' | 'pico' | 'nova'
  accent: string
  topics: string[]
  duration: string
  icon: typeof FlaskConical
}

interface OfficialLabExperiment {
  id: string
  title: string
  objective: string | null
  apparatus: string | null
  software: string | null
  safety: string | null
  order: number
  sourceEvidence: string | null
  subjectCode: string
  subjectName: string
  unitNumber: number | null
  unitTitle: string | null
  subjectHref: string
  unitHref: string | null
}

interface OfficialLabsState {
  status: 'loading' | 'ready' | 'blocked'
  experiments: OfficialLabExperiment[]
  blockers: string[]
  scope: {
    programmeCode: string
    semesterNumber: number
    subjectCount: number
  } | null
}

const LABS: LabMeta[] = [
  {
    key: 'ds',
    title: 'Data Structures Visualizer',
    subtitle: 'Sort & search algorithms',
    description: 'Watch Bubble, Selection, Insertion Sort and Linear / Binary Search run step-by-step on real arrays. Play, pause, scrub and read the pseudocode side-by-side.',
    mascot: 'byte',
    accent: '#06b6d4',
    topics: ['Bubble Sort', 'Selection Sort', 'Insertion Sort', 'Linear Search', 'Binary Search'],
    duration: '15–25 min',
    icon: FlaskConical,
  },
  {
    key: 'mp8086',
    title: '8086 Microprocessor Simulator',
    subtitle: 'Write & run assembly',
    description: 'A real 8086 interpreter in your browser. Type MOV / ADD / SUB / MUL / CMP / JMP and watch AX, BX, CX, DX, IP and the FLAGS change as each instruction executes.',
    mascot: 'pico',
    accent: '#ec4899',
    topics: ['Registers', 'Memory', 'Jumps & FLAGS', 'Loops', '5 guided examples'],
    duration: '20–30 min',
    icon: Cpu,
  },
  {
    key: 'dc',
    title: 'Data Communication Lab',
    subtitle: 'Signals, OSI, modulation',
    description: 'Compare analog and digital signals, sampling and PCM, OSI layers, AM/FM/PM, and switching.',
    mascot: 'nova',
    accent: '#10b981',
    topics: ['Signal types', 'OSI model', 'Modulation (AM/FM/PM)', 'Switching'],
    duration: '25–40 min',
    icon: Waves,
  },
  {
    key: 'schedule',
    title: 'CPU Scheduling Studio',
    subtitle: 'Semester 4 / Operating Systems',
    description: 'Enter arrival and burst times and compare first-come, first-served with round robin on a real queue trace.',
    mascot: 'byte',
    accent: '#399977',
    topics: ['FCFS', 'Round robin', 'Waiting time'],
    duration: '10–15 min',
    icon: Clock,
  },
  {
    key: 'vb-form',
    title: 'Visual Basic Form Trace',
    subtitle: 'Semester 3 / User Interface Programming',
    description: 'Predict what a Windows Forms button handler will do, test input boundaries and trace the change in focus and status.',
    mascot: 'byte',
    accent: '#957531',
    topics: ['Click event', 'Integer.TryParse', 'Validation feedback', 'Keyboard focus'],
    duration: '8–12 min',
    icon: FlaskConical,
  },
  {
    key: 'project-path',
    title: 'Critical Path Bench',
    subtitle: 'Semester 5 / Software Engineering',
    description: 'Change task durations or dependencies and watch the deadline and slack recalculate.',
    mascot: 'nova',
    accent: '#81603e',
    topics: ['Critical path', 'Forward pass', 'Backward pass', 'Slack'],
    duration: '8–12 min',
    icon: Clock,
  },
  {
    key: 'graphics-transform',
    title: 'Graphics Transformation Bench',
    subtitle: 'Semester 3 / Animation Techniques',
    description: 'Rotate and translate a triangle, swap the order, and inspect the coordinates.',
    mascot: 'nova',
    accent: '#81603e',
    topics: ['2D coordinates', 'Rotation', 'Translation', 'Operation order'],
    duration: '8–12 min',
    icon: FlaskConical,
  },
]

export function LabsView({ initialLab, initialExperiment }: { initialLab?: string; initialExperiment?: string } = {}) {
  const [activeLab, setActiveLab] = useState<LabKey>(() => LABS.find(lab => lab.key === initialLab)?.key ?? null)
  const [officialLabs, setOfficialLabs] = useState<OfficialLabsState>({
    status: 'loading',
    experiments: [],
    blockers: [],
    scope: null,
  })

  useEffect(() => {
    if (activeLab) return
    let mounted = true
    async function loadOfficialLabs() {
      try {
        const response = await fetch('/api/labs', { cache: 'no-store' })
        const payload = await response.json()
        if (!mounted) return
        if (!response.ok || !payload.ok) {
          setOfficialLabs({
            status: 'blocked',
            experiments: [],
            blockers: [payload?.error?.message ?? 'Official practical experiments are unavailable.'],
            scope: null,
          })
          return
        }
        const data = payload.data as Omit<OfficialLabsState, 'status'>
        setOfficialLabs({
          ...data,
          status: data.experiments.length > 0 ? 'ready' : 'blocked',
        })
      } catch {
        if (!mounted) return
        setOfficialLabs({
          status: 'blocked',
          experiments: [],
          blockers: ['Official practical experiments are unavailable.'],
          scope: null,
        })
      }
    }
    void loadOfficialLabs()
    return () => {
      mounted = false
    }
  }, [activeLab])

  if (activeLab) {
    const meta = LABS.find((l) => l.key === activeLab)!
    return (
      <div className="space-y-4">
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-2 flex-wrap"
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveLab(null)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            All Labs
          </Button>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="gap-1 text-meta">
              <Clock className="h-3 w-3" />
              {meta.duration}
            </Badge>
            <Badge
              variant="outline"
              className="text-meta border-current/30"
              style={{ color: meta.accent }}
            >
              {meta.subtitle}
            </Badge>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border p-4 flex items-center gap-3"
          style={{ backgroundColor: `${meta.accent}0d`, borderColor: `${meta.accent}33` }}
        >
          <Mascot mascot={meta.mascot} state="greeting" size={48} />
          <div className="flex-1 min-w-0">
            <h2 className="text-base md:text-lg font-bold leading-tight" style={{ color: meta.accent }}>
              {meta.title}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{meta.description}</p>
          </div>
        </motion.div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeLab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {activeLab === 'ds' && <DataStructuresLab />}
            {activeLab === 'mp8086' && <MicroprocessorLab />}
            {activeLab === 'dc' && <DataCommunicationLab initialExperiment={initialExperiment} />}
            {activeLab === 'schedule' && <SchedulingLab />}
            {activeLab === 'vb-form' && <VisualBasicFormLab />}
            {activeLab === 'graphics-transform' && <GraphicsTransformLab />}
            {activeLab === 'project-path' && <ProjectPathLab />}
          </motion.div>
        </AnimatePresence>
      </div>
    )
  }

  return <LabsHub officialLabs={officialLabs} onOpen={(k) => setActiveLab(k)} />
}

function LabsHub({
  officialLabs,
  onOpen,
}: {
  officialLabs: OfficialLabsState
  onOpen: (k: Exclude<LabKey, null>) => void
}) {
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-cyan-500/5 to-pink-500/10 p-5 md:p-6"
      >
        <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
        <div className="relative flex items-start gap-4">
          <Mascot mascot="leo" state="explaining" size={56} />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl md:text-2xl font-bold">Interactive Labs</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
              Trace an algorithm, explore 8086 and signals, schedule a job or test a Visual Basic form. Change the inputs and see what happens.
            </p>
          </div>
        </div>
      </motion.div>

      <Link href="/practicals" className="inline-flex min-h-11 items-center rounded-md border border-primary px-4 font-semibold text-primary">Open the practical notebook</Link>
      <OfficialPracticalsPanel state={officialLabs} />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {LABS.map((lab, idx) => {
          const Icon = lab.icon
          return (
            <motion.div
              key={lab.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08 }}
            >
              <Card
                className="h-full cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 group overflow-hidden relative"
                onClick={() => onOpen(lab.key)}
                style={{ borderColor: `${lab.accent}33` }}
              >
                <div
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: lab.accent }}
                />
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${lab.accent}15` }}
                    >
                      <Icon className="h-5 w-5" style={{ color: lab.accent }} />
                    </div>
                    <Mascot mascot={lab.mascot} state="idle" size={44} animated={false} />
                  </div>
                  <CardTitle className="text-base mt-2" style={{ color: lab.accent }}>
                    {lab.title}
                  </CardTitle>
                  <CardDescription className="text-xs">{lab.subtitle}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                    {lab.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {lab.topics.map((t) => (
                      <Badge
                        key={t}
                        variant="outline"
                        className="text-meta font-medium"
                        style={{ color: lab.accent, borderColor: `${lab.accent}40` }}
                      >
                        {t}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
                <CardFooter className="justify-between">
                  <span className="text-meta text-muted-foreground flex items-center gap-1">
                    <BookOpen className="h-3 w-3" />
                    {lab.duration}
                  </span>
                  <Button
                    size="sm"
                    className="gap-1.5 group-hover:gap-2 transition-all"
                    style={{ backgroundColor: lab.accent, color: 'white' }}
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpen(lab.key)
                    }}
                  >
                    Open Lab
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="rounded-xl border border-border bg-muted/20 p-4"
      >
        <div className="flex items-center gap-2 mb-2">
          <FlaskConical className="h-4 w-4 text-emerald-500" />
          <h3 className="text-sm font-semibold">How to use these labs</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-muted-foreground">
          <div>
            <p className="font-medium text-foreground mb-1">1. Pick a lab</p>
            <p>Each card opens a self-contained simulator with its own mascot guide.</p>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">2. Experiment</p>
            <p>Adjust inputs, run algorithms, write assembly, watch signals change.</p>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">3. Read the mascot</p>
            <p>Your mascot companion explains what's happening at every step.</p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function OfficialPracticalsPanel({ state }: { state: OfficialLabsState }) {
  const scopeLabel = state.scope
    ? `${state.scope.programmeCode} Semester ${state.scope.semesterNumber}`
    : 'Current learning scope'

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold">
            <FlaskConical className="h-4 w-4 text-emerald-500" />
            Official practicals
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{scopeLabel}</p>
        </div>
        {state.status === 'loading' ? (
          <Badge variant="outline" className="gap-1">
            <Loader2 className="h-3 w-3 animate-spin" />
            Loading
          </Badge>
        ) : (
          <Badge variant={state.status === 'ready' ? 'default' : 'secondary'}>
            {state.experiments.length} published
          </Badge>
        )}
      </div>

      {state.status === 'ready' ? (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {state.experiments.map((experiment) => (
            <article key={experiment.id} className="rounded-lg border border-border/70 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline">{experiment.subjectCode}</Badge>
                {experiment.unitNumber ? <Badge variant="secondary">Unit {experiment.unitNumber}</Badge> : null}
              </div>
              <h3 className="mt-2 text-sm font-semibold">{experiment.title}</h3>
              {experiment.objective ? (
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{experiment.objective}</p>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                <Button asChild size="sm" variant="outline">
                  <a href={experiment.unitHref ?? experiment.subjectHref}>
                    Open curriculum
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : state.status === 'blocked' ? (
        <div className="mt-4 flex gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Official practical mapping is not published yet.</p>
            <p className="mt-1 text-xs">
              {state.blockers[0] ?? 'Reviewed lab manual data is required before these labs can be marked curriculum-complete.'}
            </p>
          </div>
        </div>
      ) : null}
    </section>
  )
}
