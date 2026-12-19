import { studyProgramme } from '@/lib/curriculum/programme-courses'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { db } from '@/lib/db'
import Link from 'next/link'
import { TopBar } from '@/components/layout/top-bar'
import { Footer } from '@/components/layout/footer'
import {
  BookOpen, PlayCircle, Target, Flame, Zap, ArrowRight,
  Crown, Clock, Users, GraduationCap,
  ClipboardList, ChevronRight, AlertTriangle, Database, RotateCw,
  BarChart3,
  Code2,
} from 'lucide-react'
import { getManifestSubjectsForSemester } from '@/lib/curriculum/manifest-data'
import { ContinueLearningCard } from '@/components/dashboard/continue-learning-card'
import { StreakHeatmap } from '@/components/dashboard/streak-heatmap'
import { ExamCountdown } from '@/components/dashboard/exam-countdown'
import { getSubjectNotes } from '@/lib/curriculum/lesson-notes-loader'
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
  let recentlyViewed: { id: string; title: string; href: string; viewedAt: Date }[] = []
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
      take: 10,
      select: { id: true, title: true, href: true, viewedAt: true },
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
        const today = new Date().getDay()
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

  const programmeCode = studyProgramme(userDept)
  const semesterNumber = userSemester || 3
  const subjects = getManifestSubjectsForSemester(programmeCode, semesterNumber)
  const alias = classInfo?.alias?.trim()
  const needsClassSetup = !userDept || !userSemester || !userDivision

  // Time-based greeting
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit' }).format(new Date()))
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Welcome back'
  const firstName = user.name.split(' ')[0]

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <TopBar />
      <main className="flex-1 page-wipe">
      <div className="student-desk">
        <header className="desk-greeting">
          <div>
            <p className="folio">{programmeCode} · Semester {semesterNumber}{userDivision && ' · Division '+userDivision} <Link className="inline-block ml-2 underline underline-offset-4" href="/settings#semester">Change semester</Link></p>
            <h1>{greeting}, {firstName}.</h1>
          </div>
          <div className="desk-record"><Flame size={19}/> {streak} day streak <Zap size={17}/> {xp} XP · Level {level}</div>
        </header>
        <div className="desk-split">
          <div className="min-w-0">
            <ContinueLearningCard items={recentlyViewed}/>
            <div className="course-manifest">
              <header><h2>My subjects</h2><Link href="/learn">Semester overview <ArrowRight size={16}/></Link></header>
              {subjects.map((subject, i) => {
                const notes = getSubjectNotes(subject.code)
                const count = notes?.units.reduce((sum,u)=>sum+u.lessons.length,0) ?? 0
                return (
                  <Link key={subject.code} prefetch={false} href={count ? '/materials?subject='+subject.code : `/learn/${programmeCode}/semester/${semesterNumber}/subject/${subject.code}`}>
                    <span>{String(i+1).padStart(2,'0')}</span>
                    <div><small>{subject.code} · {subject.credits} credits</small><h3>{subject.name}</h3></div>
                    <small>{count ? count+' lessons' : 'Course guide'}</small>
                    <ChevronRight size={19}/>
                  </Link>
                )
              })}
              {!subjects.length && <Link href="/materials">Browse all study materials</Link>}
            </div>
          </div>
          <aside className="daily-desk">
            <div className="daily-plan">
              <p className="folio">Today’s study target</p>
              <h2>{dailyMins} min</h2>
              <Link href="/planner">Plan my time <ArrowRight size={16}/></Link>
            </div>
            <nav aria-label="Study shortcuts">
              <Link href="/materials?kind=videos"><PlayCircle/>Watch an example</Link>
              <Link href="/practice"><Target/>Quick practice</Link>
              <Link href="/revision"><RotateCw/>Revision queue</Link>
            </nav>
            <ExamCountdown examDate={examDate} />
            <StreakHeatmap />
          </aside>
        </div>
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

        {/* ─── All tools as Game Menu ─── */}
        <section className="desk-tools">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">All tools</h2>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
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
                  className="quest-card flex flex-col items-center gap-1.5 rounded-xl border border-border bg-card p-3 text-center sm:p-4"
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.color} subject-badge`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium sm:text-sm">{item.label}</span>
                </Link>
              )
            })}
          </div>
        </section>

      </div>
      </main>
      <Footer />
    </div>
  )
}
