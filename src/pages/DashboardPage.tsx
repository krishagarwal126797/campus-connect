import React from 'react';
import {
  ArrowRight,
  AlertTriangle,
  Calendar,
  FileText,
  GraduationCap,
  MessageSquareWarning,
  Search,
  Users,
  ClipboardCheck,
  Plus,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  computeAverageScorePercentage,
  computeCgpa,
  computeCourseAggregateAttendance,
  computeOverallAttendance,
  computeStudentCourseAttendance,
  formatShortDate,
} from '../services/campusService';
import { getComplaintStatusTone, StatusTag } from '../components/StatusTag';

export function DashboardPage() {
  const { currentUser } = useCampus();
  if (!currentUser) return null;

  if (currentUser.role === 'student') return <StudentDashboard />;
  if (currentUser.role === 'faculty') return <FacultyDashboard />;
  return <AdminDashboard />;
}

/* ============================================================================
   1. STUDENT DASHBOARD
   ============================================================================ */
function StudentDashboard() {
  const {
    currentUser,
    courses,
    attendanceSessions,
    results,
    notices,
    events,
    complaints,
    setActivePage,
    navigateToAcademics,
  } = useCampus();

  if (!currentUser) return null;

  const courseAttendance = computeStudentCourseAttendance(
    currentUser.id,
    courses,
    attendanceSessions
  );
  const overall = computeOverallAttendance(courseAttendance);
  const lowCourses = courseAttendance.filter((c) => c.isLow);

  const studentResults = results.filter((r) => r.studentId === currentUser.id);
  const currentSemResults = studentResults.filter((r) => r.semester === (currentUser.semester ?? 6));
  const avgPct = computeAverageScorePercentage(currentSemResults);
  const cgpa = computeCgpa(studentResults);

  const visibleNotices = notices
    .filter((n) => n.audience === 'All' || n.audience === 'Students')
    .slice(0, 4);

  const upcomingEvents = events
    .filter((e) => e.audience === 'All' || e.audience === 'Students')
    .slice(0, 3);

  const myComplaints = complaints.filter((c) => c.submittedById === currentUser.id);
  const activeComplaints = myComplaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  );

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Links */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Welcome back, {currentUser.name}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {currentUser.department} · Semester {currentUser.semester} ({currentUser.batch}) ·{' '}
            <span className="font-mono text-slate-600">{currentUser.identifier}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigateToAcademics({ tab: 'attendance' })}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            View Attendance
          </button>
          <button
            type="button"
            onClick={() => setActivePage('complaints')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
          >
            Submit Complaint
          </button>
        </div>
      </div>

      {/* 4-Column KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Overall Attendance</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {overall.percentage.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {overall.present}/{overall.total} classes
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {lowCourses.length > 0 ? (
              <span className="text-[#B42318] font-medium">
                {lowCourses.length} course below 75% threshold
              </span>
            ) : (
              <span className="text-[#1F6E4A] font-medium">All courses meet 75% requirement</span>
            )}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Sem {currentUser.semester} Average</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {avgPct.toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              GPA {cgpa.toFixed(2)}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {currentSemResults.length} assessments published this term
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Active Complaints</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {activeComplaints.length}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {myComplaints.length} total filed
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {activeComplaints.length > 0
              ? `Latest: ${activeComplaints[0].status}`
              : 'No pending complaints'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Upcoming Events</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {upcomingEvents.length}
            </span>
            <span className="text-xs text-slate-500">Next 14 days</span>
          </div>
          <div className="mt-2 text-xs text-slate-500 truncate">
            {upcomingEvents[0] ? `Next: ${formatShortDate(upcomingEvents[0].date)}` : 'No events'}
          </div>
        </div>
      </div>

      {/* Main 2-column content grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 7 cols: Course Attendance & Recent Results */}
        <div className="xl:col-span-7 space-y-6">
          {/* Attendance Summary */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Course Attendance Summary</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Minimum 75% attendance required for End-Semester examination eligibility
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateToAcademics({ tab: 'attendance' })}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4E89] hover:text-[#163B68] whitespace-nowrap shrink-0"
              >
                Full breakdown <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-5">Course</th>
                    <th className="py-2.5 px-4 text-right">Attended</th>
                    <th className="py-2.5 px-4 text-right">Percentage</th>
                    <th className="py-2.5 px-5 text-right">Standing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {courseAttendance.map((item) => (
                    <tr key={item.course.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">{item.course.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {item.course.code} · {item.course.facultyName}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                        {item.present}/{item.total}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                        {item.percentage.toFixed(1)}%
                      </td>
                      <td className="py-3 px-5 text-right">
                        {item.isLow ? (
                          <StatusTag label="Low (<75%)" tone="danger" />
                        ) : (
                          <StatusTag label="On Track" tone="success" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Assessment Results */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Recent Assessment Results</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Latest published mid-semester, quiz, and laboratory scores
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateToAcademics({ tab: 'results' })}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4E89] hover:text-[#163B68] whitespace-nowrap shrink-0"
              >
                All results <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {currentSemResults.slice(0, 4).map((res) => (
                <div
                  key={res.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/60"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">
                      {res.courseCode} · {res.courseName}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {res.examType} · Published {formatShortDate(res.publishedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono tabular-nums text-sm font-medium text-slate-900">
                      {res.marksObtained}/{res.maxMarks}
                    </span>
                    <StatusTag
                      label={`Grade ${res.grade}`}
                      tone={res.grade.startsWith('A') ? 'success' : 'info'}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 cols: Latest Notices, Upcoming Events, Active Complaints */}
        <div className="xl:col-span-5 space-y-6">
          {/* Latest Notices */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Latest Campus Notices</h3>
              <button
                type="button"
                onClick={() => setActivePage('notices')}
                className="text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {visibleNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => setActivePage('notices')}
                  className="w-full text-left px-5 py-3.5 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="text-xs text-slate-500 flex items-center gap-1.5">
                    <span className="font-medium text-[#1D4E89]">{notice.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatShortDate(notice.publishedAt)}</span>
                    {notice.courseCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{notice.courseCode}</span>
                      </>
                    )}
                  </div>
                  <div className="text-sm font-medium text-slate-900 mt-1 leading-snug">
                    {notice.title}
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Upcoming Events */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Upcoming Campus Events</h3>
              <button
                type="button"
                onClick={() => setActivePage('notices')}
                className="text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
              >
                Calendar
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingEvents.map((ev) => (
                <div key={ev.id} className="px-5 py-3.5">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {formatShortDate(ev.date)} · {ev.time}
                  </div>
                  <div className="text-sm font-medium text-slate-900 mt-0.5">{ev.title}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {ev.venue} · {ev.organizer}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Active Complaints */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">My Complaints</h3>
              <button
                type="button"
                onClick={() => setActivePage('complaints')}
                className="text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
              >
                Manage
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {myComplaints.slice(0, 3).map((cmp) => (
                <div key={cmp.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 font-mono">
                      {cmp.ticketNumber} · {cmp.category}
                    </div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5 truncate">
                      {cmp.title}
                    </div>
                  </div>
                  <StatusTag label={cmp.status} tone={getComplaintStatusTone(cmp.status)} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Quick Links Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'Attendance & Results',
            sub: 'Track courses and marks',
            icon: GraduationCap,
            action: () => navigateToAcademics({ tab: 'attendance' }),
          },
          {
            label: 'Notices & Events',
            sub: 'Exam circulars & RSVPs',
            icon: Calendar,
            action: () => setActivePage('notices'),
          },
          {
            label: 'Complaints Desk',
            sub: 'File or track a ticket',
            icon: MessageSquareWarning,
            action: () => setActivePage('complaints'),
          },
          {
            label: 'Lost & Found',
            sub: 'Report or claim items',
            icon: Search,
            action: () => setActivePage('lostfound'),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className="flex items-center gap-3 p-4 bg-white border border-slate-200 rounded-lg hover:border-[#BFD6EC] hover:bg-[#F9FBFD] text-left transition-colors"
            >
              <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{item.label}</div>
                <div className="text-xs text-slate-500 truncate">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}

/* ============================================================================
   2. FACULTY DASHBOARD
   ============================================================================ */
function FacultyDashboard() {
  const {
    currentUser,
    courses,
    attendanceSessions,
    complaints,
    notices,
    setActivePage,
    navigateToAcademics,
  } = useCampus();

  if (!currentUser) return null;

  const assignedCourses = courses.filter((c) => c.facultyId === currentUser.id);
  const uniqueStudents = new Set(assignedCourses.flatMap((c) => c.enrolledStudentIds));

  const courseStats = assignedCourses.map((course) => ({
    course,
    ...computeCourseAggregateAttendance(course, attendanceSessions),
  }));

  const avgClassAttendance =
    courseStats.length > 0
      ? Math.round(
          (courseStats.reduce((sum, s) => sum + s.averagePercentage, 0) / courseStats.length) * 10
        ) / 10
      : 0;

  const totalSessionsLogged = courseStats.reduce((sum, s) => sum + s.sessionCount, 0);

  const assignedComplaints = complaints.filter((c) => c.assignedToId === currentUser.id);
  const pendingAssigned = assignedComplaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  );

  const facultyNotices = notices
    .filter((n) => n.audience === 'All' || n.audience === 'Faculty' || n.authorId === currentUser.id)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            {currentUser.name}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {currentUser.designation} · {currentUser.department} ·{' '}
            <span className="font-mono text-slate-600">{currentUser.identifier}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePage('notices')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            Publish Notice
          </button>
          <button
            type="button"
            onClick={() =>
              navigateToAcademics({
                courseId: assignedCourses[0]?.id,
                tab: 'attendance',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Mark Attendance
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Assigned Courses</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {assignedCourses.length}
          </div>
          <div className="mt-2 text-xs text-slate-500">Autumn Term 2026</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Enrolled Students</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {uniqueStudents.size}
          </div>
          <div className="mt-2 text-xs text-slate-500">Across CSE-A batch</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Average Attendance</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {avgClassAttendance.toFixed(1)}%
          </div>
          <div className="mt-2 text-xs text-slate-500 font-mono tabular-nums">
            {totalSessionsLogged} sessions recorded
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Assigned Queries</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {pendingAssigned.length}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {pendingAssigned.length > 0 ? 'Awaiting faculty review' : 'All caught up'}
          </div>
        </div>
      </div>

      {/* Assigned Courses Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Assigned Courses & Attendance Overview</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a course to record daily attendance or publish assessment marks
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-5">Course</th>
                <th className="py-2.5 px-4">Schedule & Room</th>
                <th className="py-2.5 px-4 text-right">Sessions</th>
                <th className="py-2.5 px-4 text-right">Avg Attendance</th>
                <th className="py-2.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {courseStats.map(({ course, sessionCount, averagePercentage, lowAttendanceCount }) => (
                <tr key={course.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-5">
                    <div className="font-medium text-slate-900">
                      <span className="font-mono text-[#1D4E89] mr-2">{course.code}</span>
                      {course.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Sem {course.semester} · Batch {course.batch} · {course.enrolledStudentIds.length} students
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <div>{course.schedule}</div>
                    <div className="text-slate-500 mt-0.5">{course.room}</div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {sessionCount}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="font-mono tabular-nums font-medium text-slate-900">
                      {averagePercentage.toFixed(1)}%
                    </div>
                    {lowAttendanceCount > 0 && (
                      <div className="text-[11px] text-[#B42318]">
                        {lowAttendanceCount} below 75%
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          navigateToAcademics({ courseId: course.id, tab: 'attendance' })
                        }
                        className="px-2.5 py-1.5 text-xs font-medium text-[#1D4E89] bg-[#EFF5FA] hover:bg-[#E1EDF8] rounded border border-[#C9DCF0] transition-colors whitespace-nowrap"
                      >
                        Attendance
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateToAcademics({ courseId: course.id, tab: 'results' })}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 rounded border border-slate-200 transition-colors whitespace-nowrap"
                      >
                        Marks
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2 columns: Assigned Student Queries & Notices */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Assigned Student Queries & Tickets</h3>
            <button
              type="button"
              onClick={() => setActivePage('complaints')}
              className="text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
            >
              Open queue
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {assignedComplaints.length === 0 ? (
              <div className="px-5 py-8 text-center text-sm text-slate-500">
                No student queries assigned to you.
              </div>
            ) : (
              assignedComplaints.map((cmp) => (
                <div key={cmp.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-slate-500 font-mono">
                      {cmp.ticketNumber} · {cmp.submittedByName} · {cmp.category}
                    </div>
                    <div className="text-sm font-medium text-slate-900 mt-0.5">{cmp.title}</div>
                  </div>
                  <StatusTag label={cmp.status} tone={getComplaintStatusTone(cmp.status)} />
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Recent Campus Notices</h3>
            <button
              type="button"
              onClick={() => setActivePage('notices')}
              className="text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
            >
              Manage notices
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {facultyNotices.map((notice) => (
              <div key={notice.id} className="px-5 py-3.5">
                <div className="text-xs text-slate-500">
                  <span className="font-medium text-[#1D4E89]">{notice.category}</span> · Audience:{' '}
                  {notice.audience} ·{' '}
                  <span className="font-mono tabular-nums">{formatShortDate(notice.publishedAt)}</span>
                </div>
                <div className="text-sm font-medium text-slate-900 mt-1">{notice.title}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
   3. ADMIN DASHBOARD
   ============================================================================ */
function AdminDashboard() {
  const {
    currentUser,
    users,
    events,
    complaints,
    lostFoundItems,
    activityLogs,
    setActivePage,
  } = useCampus();

  if (!currentUser) return null;

  const studentCount = users.filter((u) => u.role === 'student' && u.status === 'Active').length;
  const facultyCount = users.filter((u) => u.role === 'faculty' && u.status === 'Active').length;
  const openComplaints = complaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Closed'
  );
  const unassignedComplaints = openComplaints.filter((c) => !c.assignedToId);
  const openLostFound = lostFoundItems.filter((i) => i.status !== 'Resolved').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Institutional Operations Overview
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Alderbrook Institute of Engineering · Autumn Term 2026
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePage('users')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            Manage Users
          </button>
          <button
            type="button"
            onClick={() => setActivePage('notices')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            New Notice / Event
          </button>
        </div>
      </div>

      {/* 4 Institutional KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Active Students</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {studentCount}
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {users.filter((u) => u.role === 'student').length} total registered accounts
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Faculty Members</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {facultyCount}
          </div>
          <div className="mt-2 text-xs text-slate-500">Across CSE & ECE departments</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Active Campus Events</div>
          <div className="mt-2 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {events.length}
          </div>
          <div className="mt-2 text-xs text-slate-500">Scheduled for December 2026</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Open Complaints</div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
              {openComplaints.length}
            </span>
            {unassignedComplaints.length > 0 && (
              <span className="text-xs font-medium text-[#B42318]">
                {unassignedComplaints.length} unassigned
              </span>
            )}
          </div>
          <div className="mt-2 text-xs text-slate-500 tabular-nums">
            {openLostFound} open Lost & Found listings
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Open Complaints Requiring Attention */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Active Complaints Queue</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tickets awaiting assignment or resolution across campus departments
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('complaints')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
            >
              Manage all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Ticket & Subject</th>
                  <th className="py-2.5 px-4">Handler</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {openComplaints.slice(0, 5).map((cmp) => (
                  <tr key={cmp.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900">{cmp.title}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {cmp.ticketNumber} · {cmp.category} · {cmp.submittedByName}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {cmp.assignedToName ? (
                        cmp.assignedToName
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#9A5B06] font-medium">
                          <AlertTriangle className="w-3.5 h-3.5" /> Unassigned
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-700">{cmp.priority}</td>
                    <td className="py-3 px-5 text-right">
                      <StatusTag label={cmp.status} tone={getComplaintStatusTone(cmp.status)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Activity Log */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="text-sm font-semibold text-slate-900">Recent Portal Activity</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Latest updates across academics, notices, and support modules
            </p>
          </div>
          <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
            {activityLogs.slice(0, 8).map((log) => (
              <div key={log.id} className="px-5 py-3">
                <div className="text-sm text-slate-800 leading-snug">{log.action}</div>
                <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <span className="font-medium text-slate-700">{log.actorName}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{log.actorRole}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{log.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Quick Admin Modules */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: 'User & Role Directory',
            sub: `${users.length} institutional accounts`,
            icon: Users,
            action: () => setActivePage('users'),
          },
          {
            label: 'Notices & Events',
            sub: 'Publish campus circulars',
            icon: FileText,
            action: () => setActivePage('notices'),
          },
          {
            label: 'Academic Oversight',
            sub: 'Course attendance & marks',
            icon: GraduationCap,
            action: () => setActivePage('academics'),
          },
          {
            label: 'Lost & Found Desk',
            sub: `${openLostFound} active listings`,
            icon: Search,
            action: () => setActivePage('lostfound'),
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className="flex items-center gap-3 p-4 bg-white border border-slate-200 rounded-lg hover:border-[#BFD6EC] hover:bg-[#F9FBFD] text-left transition-colors"
            >
              <div className="w-9 h-9 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0F2942] shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-900 truncate">{item.label}</div>
                <div className="text-xs text-slate-500 truncate">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}
