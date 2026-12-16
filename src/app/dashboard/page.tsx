import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import Link from 'next/link'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'
import {
  BookOpen, PlayCircle, Target, Flame, Zap, TrendingUp, ArrowRight,
  Calendar, Award, Crown, Mail, Clock, Users, GraduationCap,
  ClipboardList, ChevronRight, AlertTriangle, Database, RotateCw,
  BarChart3,
  Code2,
} from 'lucide-react'
import { getManifestSubjectsForSemester } from '@/lib/curriculum/manifest-data'
import { ContinueLearningCard } from '@/components/dashboard/continue-learning-card'
import { StreakHeatmap } from '@/components/dashboard/streak-heatmap'
import { ExamCountdown } from '@/components/dashboard/exam-countdown'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
import { Mascot } from '@/components/mascots/mascot'
import { getProgrammeByDepartmentCode } from '@/lib/campus-auth'
import { ClassAvatar } from '@/components/class/class-avatar'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/sign-in?callbackUrl=/dashboard')

  // Redirect admins to admin dashboard, CRs to CR dashboard
  if (user.role === 'admin') redirect('/admin')
  if (user.role === 'cr') redirect('/cr')

  // Fetch user's XP, streak, class info, and recent activity
  let xp = 0
  let streak = 0
  let level = 1
  let userSemester: number | null = null
  let userDept: string | null = null
  let userDivision: string | null = null
  let dailyMins = 120
  let examDate: string | null = null
  let recentlyViewed: { title: string; href: string; viewedAt: Date }[] = []
  let classInfo: {
    id: string; alias: string | null; avatarEmoji: string | null; avatarColor: string | null;
    departmentCode: string; semesterNumber: number; division: string; room: string | null;
    cr: { id: string; name: string; email: string; rollNumber: string | null } | null;
    _count: { members: number };
  } | null = null
  let todaySlots: Array<{ id: string; subjectName: string | null; startTime: string; endTime: string; room: string | null; isBreak: boolean }> = []
  let attendancePct: number | null = null

  try {
    const dbUser = await db.user.findUnique({
      where: { id: user.id },
      select: { xp: true, streak: true, level: true, semesterNumber: true, departmentCode: true, division: true, dailyMins: true, examDate: true },
    })
    if (dbUser) {
      xp = dbUser.xp
      streak = dbUser.streak
      level = dbUser.level
      userSemester = dbUser.semesterNumber
      userDept = dbUser.departmentCode
      userDivision = dbUser.division
      if (dbUser.dailyMins) dailyMins = dbUser.dailyMins
      if (dbUser.examDate) examDate = dbUser.examDate
    }

    recentlyViewed = await db.recentlyViewed.findMany({
      where: { userId: user.id },
      orderBy: { viewedAt: 'desc' },
      take: 3,
      select: { title: true, href: true, viewedAt: true },
    }).catch(() => [])

    // Fetch the user's class + today's timetable + attendance
    if (userDept && userSemester && userDivision) {
      const cls = await db.class.findUnique({
        where: {
          departmentCode_semesterNumber_division: {
            departmentCode: userDept, semesterNumber: userSemester, division: userDivision,
          },
        },
        include: {
          cr: { select: { id: true, name: true, email: true, rollNumber: true } },
          _count: { select: { members: true } },
        },
      }).catch(() => null)
      if (cls) {
        classInfo = cls
        const today = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata',weekday:'short'}).format(new Date()))
        todaySlots = await db.classTimetable.findMany({
          where: { classId: cls.id, dayOfWeek: today, isActive: true },
          orderBy: { periodIndex: 'asc' },
          select: { id: true, subjectName: true, startTime: true, endTime: true, room: true, isBreak: true },
        }).catch(() => [])

        // Attendance percentage (last 90 days)
        const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
        const sessions = await db.attendanceSession.findMany({
          where: { departmentCode: userDept, semesterNumber: userSemester, division: userDivision, date: { gte: since } },
          select: { id: true },
        }).catch(() => [])
        if (sessions.length > 0) {
          const records = await db.attendanceRecord.findMany({
            where: { sessionId: { in: sessions.map(s => s.id) }, userId: user.id },
            select: { status: true },
          }).catch(() => [])
          const total = records.length
          const present = records.filter(r => r.status === 'present' || r.status === 'late').length
          attendancePct = total > 0 ? Math.round((present / total) * 100) : null
        }
      }
    }
  } catch {
    // DB unavailable — use defaults
  }

  const programmeCode = userDept === 'DCIOT' ? 'DCIOT' : getProgrammeByDepartmentCode(userDept)?.programmeCode ?? 'DCOMP'
  const semesterNumber = userSemester && userSemester >= 1 && userSemester <= 6 ? userSemester : 1
  const subjects = getManifestSubjectsForSemester(programmeCode, semesterNumber)
  const alias = classInfo?.alias?.trim()
  const needsClassSetup = !userDept || !userSemester || !userDivision

  // Time-based greeting
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good evening'
  const firstName = user.name.trim().split(/\s+/)[0] || 'Student'


  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe">
      <div className="quest-workspace editorial-dashboard">
        {/* ─── Profile completion prompt ─── */}
        {needsClassSetup && (
          <section className="mb-5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-amber-600">Complete your profile</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Set your department, semester, and division to join a class, see classmates, and track attendance.
                </p>
                <Link href="/profile" className="mt-2 inline-block rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600">
                  Set up now →
                </Link>
              </div>
            </div>
          </section>
        )}

<div className="spread-dashboard-heading"><div><p className="quest-eyebrow">YOUR LEARNING SPACE</p><p className="spread-dashboard-title">The study desk<span>.</span></p></div><span>{new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",weekday:"long",day:"numeric",month:"short"}).format(new Date())}</span></div><div className="editorial-dashboard-grid"><div className="editorial-dashboard-center">        <section className="quest-hero editorial-welcome" aria-labelledby="quest-greeting">
          <div>
            <p className="quest-eyebrow">{programmeCode} / R23 / SEM {semesterNumber}{userDivision && ' / DIV ' + userDivision}</p>
            <h1 id="quest-greeting" className="quest-hero__title">{greeting},<br/><em>{firstName}!</em></h1>
            <p className="quest-hero__copy">Your study desk is ready. A little progress today goes a long way.</p>
            <div className="quest-hero__actions">
              <Link href="/learn" className="quest-hero__button">Open study studio <ArrowRight size={17}/></Link>
              <Link href="/practice" className="quest-hero__button quest-hero__button--secondary">Quick practice <Zap size={16}/></Link>
            </div>
          </div>
          <div className="quest-hero__side">
            <img className="editorial-welcome-art" src="/brand/study-companion.svg" width="620" height="410" alt="" fetchPriority="high"/>
            <div className="quest-hero__stats editorial-hero-stats">
              <div className="quest-hero__stat"><strong>{streak}</strong>Day streak</div>
              <div className="quest-hero__stat"><strong>{xp}</strong>XP · Level {level}</div>
            </div>
          </div>
        </section>

        {/* ─── Continue Where You Left Off ─── */}
        <section className="editorial-resume">
          <ContinueLearningCard />
        </section>

        <section className="editorial-subject-section">
          <div className="quest-section-title">
            <div><p className="quest-eyebrow text-muted-foreground">YOUR CURRICULUM</p><h2>Your subjects</h2></div>
            <Link href="/learn" className="text-sm font-semibold hover:text-primary">View all <ArrowRight size={15} className="inline"/></Link>
          </div>
          <div className="quest-subject-grid">
            {subjects.map((subject, i) => {
              const notes = getSubjectNotes(subject.code)
              const lessonCount = notes?.units.reduce((sum, unit) => sum + unit.lessons.length, 0) ?? 0
              const symbol = /data structure/i.test(subject.name) ? 'DS' : /object.oriented/i.test(subject.name) ? 'C++' : /digital|microcontroller|microprocessor/i.test(subject.name) ? '01' : /internet of things/i.test(subject.name) ? 'IoT' : /animation/i.test(subject.name) ? '▶' : /interface|web/i.test(subject.name) ? '</>' : String(i + 1).padStart(2, '0')
              return <Link key={subject.code} href={`/learn/${programmeCode}/semester/${semesterNumber}/subject/${subject.code}`} className="quest-subject" data-subject={symbol}>
                <div className="quest-subject__art">
                  <div><p className="quest-eyebrow">{subject.code}</p></div>
                  <span className="quest-subject__symbol" aria-hidden="true">{symbol}</span>
                </div>
                <div className="quest-subject__body">
                  <h3>{subject.name}</h3>
                  <div className="quest-subject__meta"><span><BookOpen size={14}/>{lessonCount} notes</span><span><GraduationCap size={14}/>{subject.credits} credits</span></div>
                  <span className="quest-subject__cta">Open subject <ArrowRight size={17}/></span>
                </div>
              </Link>
            })}
          </div>
        </section>

<div className="editorial-dashboard-bottom"><section className="editorial-widget"><div className="editorial-widget-heading"><BarChart3 size={21}/><h2>Your progress</h2></div><div className="editorial-stat-pair"><div><strong>{xp}</strong><span>XP earned</span></div><div><strong>{level}</strong><span>Current level</span></div></div><Link className="editorial-inline-link" href="/analytics">View learning analytics <ArrowRight size={15}/></Link></section><section className="editorial-widget"><div className="editorial-widget-heading"><Clock size={21}/><h2>Recent activity</h2></div>{recentlyViewed.length?recentlyViewed.map(item=><Link key={item.href} className="editorial-activity-row" href={item.href}><BookOpen size={17}/><span>{item.title}</span><ArrowRight size={15}/></Link>):<p>No recent lessons yet. Open a subject to begin.</p>}</section></div>        {/* ─── My Class + Attendance strip ─── */}
        {classInfo && (
          <section className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link
              href="/class"
              className="quest-card block rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-transparent p-4"
            >
              <div className="flex items-center gap-3">
                <ClassAvatar
                  emoji={classInfo.avatarEmoji || undefined}
                  color={classInfo.avatarColor || undefined}
                  division={classInfo.division}
                  semesterNumber={classInfo.semesterNumber}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-amber-500">Your Class</p>
                  <h2 className="truncate text-base font-bold">{alias || `Division ${classInfo.division}`}</h2>
                  <p className="text-xs text-muted-foreground">
                    {classInfo._count.members} students
                    {classInfo.cr && ` · CR: ${classInfo.cr.name}`}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </div>
              {todaySlots.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-amber-500/20 pt-2">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  {todaySlots.slice(0, 3).map((s) => (
                    <span key={s.id} className="inline-flex items-center gap-1 rounded-full bg-background/60 px-2 py-0.5 text-[10px]">
                      <span className="font-mono text-muted-foreground">{s.startTime}</span>
                      <span className="font-medium">{s.isBreak ? 'Break' : (s.subjectName || '—')}</span>
                    </span>
                  ))}
                </div>
              )}
            </Link>

            <Link
              href="/attendance"
              className="quest-card block rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <ClipboardList className="h-6 w-6 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-primary">Attendance</p>
                  <h2 className="truncate text-base font-bold">
                    {attendancePct !== null ? `${attendancePct}%` : 'View records'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {attendancePct !== null
                      ? attendancePct >= 75 ? '✅ Good standing' : '⚠️ Below 75% — at risk'
                      : 'No sessions yet'}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
              </div>
            </Link>
          </section>
        )}

        {/* ─── Quick Actions as Game Menu ─── */}
        <section className="spread-quick-actions">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">More study tools</h2>
          </div>
          <div className="spread-tool-grid">
            {[
              { href: '/learn', icon: BookOpen, label: 'Learn', color: 'bg-blue-500/10 text-blue-500' },
              { href: '/class', icon: Users, label: 'My Class', color: 'bg-amber-500/10 text-amber-500' },
              { href: '/attendance', icon: ClipboardList, label: 'Attendance', color: 'bg-emerald-500/10 text-emerald-600' },
              { href: '/practice', icon: Target, label: 'Practice', color: 'bg-violet-500/10 text-violet-500' },
              { href: '/tutor', icon: PlayCircle, label: 'Ask LEO', color: 'bg-cyan-500/10 text-cyan-500' },
              { href: '/materials', icon: BookOpen, label: 'Materials', color: 'bg-rose-500/10 text-rose-500' },
              { href: '/exams', icon: GraduationCap, label: 'Exams', color: 'bg-orange-500/10 text-orange-500' },
              { href: '/revision', icon: RotateCw, label: 'Revision', color: 'bg-teal-500/10 text-teal-500' },
              { href: '/coding', icon: Code2, label: 'Coding Lab', color: 'bg-indigo-500/10 text-indigo-500' },
              { href: '/labs', icon: Database, label: 'Labs', color: 'bg-purple-500/10 text-purple-500' },
              { href: '/analytics', icon: BarChart3, label: 'Analytics', color: 'bg-pink-500/10 text-pink-500' },
              { href: '/leaderboard', icon: Crown, label: 'Leaderboard', color: 'bg-yellow-500/10 text-yellow-500' },
            ].map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  prefetch={false}
                  className="spread-tool-link"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.color} subject-badge`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-semibold">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </section>

</div><aside className="editorial-dashboard-aside"><section className="editorial-widget editorial-streak"><div className="editorial-widget-heading"><Flame size={22}/><h2>{streak}-day streak</h2></div><p>{streak ? 'Keep your momentum going.' : 'Start a study session to build your streak.'}</p><StreakHeatmap/></section><section className="editorial-widget editorial-exam"><ExamCountdown examDate={examDate}/><Link href="/planner" className="editorial-inline-link">Open study plan <ArrowRight size={15}/></Link></section><section className="editorial-widget editorial-tutor"><div className="editorial-widget-heading"><h2>Meet <mark>LEO.</mark></h2></div><div className="editorial-leo-speech"><p>Stuck on a concept? Let’s untangle it.</p><Mascot mascot="leo" state="greeting" size={86}/></div><div className="editorial-tutor-options">{['Explain a concept','Give me practice','Help me plan','Revise a topic'].map((q,i)=><Link href={i===1?'/practice':i===2?'/planner':i===3?'/revision':'/tutor'} key={q}>{q}</Link>)}</div><Link className="editorial-tutor-input" href="/tutor">Ask LEO anything… <ArrowRight size={18}/></Link></section>        {/* ─── Today's Goal ─── */}
        <section className="mt-5">
          <div className="quest-card rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <h3 className="text-sm font-semibold">Today&apos;s Goal</h3>
            </div>
            <p className="mt-3 text-3xl font-bold count-up">{dailyMins} min</p>
            <p className="text-xs text-muted-foreground">Your configured daily study target</p>
            <Link href="/planner" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">Open your study plan <ArrowRight size={16}/></Link>
          </div>
        </section>
</aside></div>
      </div>
      </main>
      <Footer />
    </div>
  )
}
