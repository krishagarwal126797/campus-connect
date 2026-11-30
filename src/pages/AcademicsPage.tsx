import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  GraduationCap,
  Plus,
  Save,
  Search,
  CheckCircle2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  calculateLetterGrade,
  computeAverageScorePercentage,
  computeCgpa,
  computeCourseAggregateAttendance,
  computeOverallAttendance,
  computeStudentCourseAttendance,
  formatShortDate,
  getTodayIso,
} from '../services/campusService';
import { AttendanceStatus, ExamType } from '../types/campus';
import { StatusTag } from '../components/StatusTag';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

export function AcademicsPage() {
  const { currentUser } = useCampus();
  if (!currentUser) return null;

  if (currentUser.role === 'student') return <StudentAcademicsView />;
  if (currentUser.role === 'faculty') return <FacultyAcademicsView />;
  return <AdminAcademicsOversightView />;
}

/* ============================================================================
   1. STUDENT ATTENDANCE & RESULTS VIEW
   ============================================================================ */
function StudentAcademicsView() {
  const {
    currentUser,
    courses,
    attendanceSessions,
    results,
    academicsDeepLink,
    clearAcademicsDeepLink,
  } = useCampus();

  const [tab, setTab] = useState<'attendance' | 'results'>('attendance');
  const [searchQuery, setSearchQuery] = useState('');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [examTypeFilter, setExamTypeFilter] = useState<string>('all');

  useEffect(() => {
    if (academicsDeepLink?.tab) {
      setTab(academicsDeepLink.tab);
      clearAcademicsDeepLink();
    }
  }, [academicsDeepLink, clearAcademicsDeepLink]);

  if (!currentUser) return null;

  const courseAttendance = computeStudentCourseAttendance(
    currentUser.id,
    courses,
    attendanceSessions
  );
  const overall = computeOverallAttendance(courseAttendance);
  const lowAttendanceCourses = courseAttendance.filter((c) => c.isLow);

  const myResults = results.filter((r) => r.studentId === currentUser.id);
  const filteredResults = myResults.filter((r) => {
    const matchesSem = semesterFilter === 'all' || String(r.semester) === semesterFilter;
    const matchesType = examTypeFilter === 'all' || r.examType === examTypeFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.courseCode.toLowerCase().includes(q) ||
      r.courseName.toLowerCase().includes(q) ||
      r.examType.toLowerCase().includes(q);
    return matchesSem && matchesType && matchesSearch;
  });

  const avgPct = computeAverageScorePercentage(filteredResults);
  const cgpa = computeCgpa(myResults);

  return (
    <div className="space-y-6">
      {/* Segmented Tab Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('attendance')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'attendance'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Attendance Breakdown
          </button>
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'results'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Assessment Results
          </button>
        </div>

        <div className="text-xs text-slate-500">
          Roll No: <span className="font-mono text-slate-700">{currentUser.identifier}</span> ·
          Semester {currentUser.semester} ({currentUser.batch})
        </div>
      </div>

      {tab === 'attendance' ? (
        <div className="space-y-5">
          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Aggregate Attendance</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {overall.percentage.toFixed(1)}%
              </div>
              <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                {overall.present} present out of {overall.total} sessions
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Enrolled Courses</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {courseAttendance.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Autumn Term 2026</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Eligibility Alerts (&lt;75%)</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {lowAttendanceCourses.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {lowAttendanceCourses.length > 0
                  ? `Action needed in ${lowAttendanceCourses.map((c) => c.course.code).join(', ')}`
                  : 'Eligible in all enrolled courses'}
              </div>
            </div>
          </div>

          {lowAttendanceCourses.length > 0 && (
            <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#F7CECE] flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />
              <div className="text-xs text-[#912018] leading-relaxed">
                <span className="font-semibold">Low Attendance Notice:</span> Your attendance in{' '}
                {lowAttendanceCourses.map((c) => `${c.course.code} (${c.percentage.toFixed(1)}%)`).join(', ')}{' '}
                is currently below the institutional 75% requirement. Attend upcoming sessions consecutively to
                restore examination eligibility.
              </div>
            </div>
          )}

          {/* Course-wise Attendance Table */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">Course</th>
                    <th className="py-3 px-4 text-right">Present</th>
                    <th className="py-3 px-4 text-right">Leave</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 w-48">Percentage</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {courseAttendance.map((item) => (
                    <tr key={item.course.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">
                          <span className="font-mono text-[#1D4E89] mr-2">{item.course.code}</span>
                          {item.course.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.course.facultyName} · {item.course.schedule}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                        {item.present}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-500">
                        {item.leave}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                        {item.total}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                item.isLow ? 'bg-[#B42318]' : 'bg-[#1F6E4A]'
                              }`}
                              style={{ width: `${Math.min(100, item.percentage)}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-medium text-slate-900 w-12 text-right">
                            {item.percentage.toFixed(1)}%
                          </span>
                        </div>
                        {item.isLow && item.classesNeededFor75 > 0 && (
                          <div className="text-[11px] text-[#B42318] mt-1">
                            Need next {item.classesNeededFor75} class
                            {item.classesNeededFor75 > 1 ? 'es' : ''} to reach 75%
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {item.isLow ? (
                          <StatusTag label="Below 75%" tone="danger" />
                        ) : (
                          <StatusTag label="Eligible" tone="success" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Results Summary & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Cumulative GPA</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {cgpa.toFixed(2)} <span className="text-sm font-normal text-slate-400">/ 10.0</span>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Filtered Average Score</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {avgPct.toFixed(1)}%
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <div className="text-xs font-medium text-slate-500">Published Assessments</div>
              <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {filteredResults.length}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by course code, course name, or exam type..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4E89]/20 focus:border-[#1D4E89]"
              />
            </div>
            <select
              aria-label="Filter by semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
            >
              <option value="all">All Semesters</option>
              <option value="6">Semester 6</option>
              <option value="5">Semester 5</option>
            </select>
            <select
              aria-label="Filter by exam type"
              value={examTypeFilter}
              onChange={(e) => setExamTypeFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
            >
              <option value="all">All Assessments</option>
              <option value="Mid-Sem">Mid-Sem</option>
              <option value="End-Sem">End-Sem</option>
              <option value="Lab Practical">Lab Practical</option>
              <option value="Quiz">Quiz</option>
            </select>
          </div>

          {filteredResults.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No assessment records match your filters"
              description="Try clearing the search query or switching semester and assessment type filters."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setSemesterFilter('all');
                setExamTypeFilter('all');
              }}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">Course</th>
                      <th className="py-3 px-4">Semester</th>
                      <th className="py-3 px-4">Assessment</th>
                      <th className="py-3 px-4 text-right">Marks</th>
                      <th className="py-3 px-4 text-right">Percentage</th>
                      <th className="py-3 px-4 text-right">Published</th>
                      <th className="py-3 px-5 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredResults.map((res) => {
                      const pct = Math.round((res.marksObtained / res.maxMarks) * 1000) / 10;
                      return (
                        <tr key={res.id} className="hover:bg-slate-50/60">
                          <td className="py-3.5 px-5">
                            <div className="font-medium text-slate-900">
                              <span className="font-mono text-[#1D4E89] mr-2">{res.courseCode}</span>
                              {res.courseName}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 font-mono">
                            Sem {res.semester}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700">{res.examType}</td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                            {res.marksObtained} / {res.maxMarks}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                            {pct.toFixed(1)}%
                          </td>
                          <td className="py-3.5 px-4 text-right text-xs text-slate-500 font-mono tabular-nums">
                            {formatShortDate(res.publishedAt)}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <StatusTag
                              label={res.grade}
                              tone={
                                res.grade.startsWith('A')
                                  ? 'success'
                                  : res.grade.startsWith('B')
                                    ? 'info'
                                    : 'warning'
                              }
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. FACULTY ATTENDANCE MARKING & MARKS ENTRY VIEW
   ============================================================================ */
function FacultyAcademicsView() {
  const {
    currentUser,
    courses,
    users,
    attendanceSessions,
    results,
    saveAttendanceSession,
    addAssessmentResult,
    academicsDeepLink,
    clearAcademicsDeepLink,
  } = useCampus();

  const assignedCourses = useMemo(
    () => courses.filter((c) => c.facultyId === currentUser?.id),
    [courses, currentUser?.id]
  );

  const [tab, setTab] = useState<'attendance' | 'results'>('attendance');
  const [selectedCourseId, setSelectedCourseId] = useState<string>(assignedCourses[0]?.id ?? '');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIso());
  const [draftRecords, setDraftRecords] = useState<Record<string, AttendanceStatus>>({});
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Add Marks Modal state
  const [marksModalOpen, setMarksModalOpen] = useState(false);
  const [markStudentId, setMarkStudentId] = useState('');
  const [markExamType, setMarkExamType] = useState<ExamType>('Quiz');
  const [marksObtained, setMarksObtained] = useState('');
  const [maxMarks, setMaxMarks] = useState('20');
  const [marksError, setMarksError] = useState<string | null>(null);

  useEffect(() => {
    if (academicsDeepLink) {
      if (academicsDeepLink.tab) setTab(academicsDeepLink.tab);
      if (
        academicsDeepLink.courseId &&
        assignedCourses.some((c) => c.id === academicsDeepLink.courseId)
      ) {
        setSelectedCourseId(academicsDeepLink.courseId);
      }
      clearAcademicsDeepLink();
    }
  }, [academicsDeepLink, assignedCourses, clearAcademicsDeepLink]);

  const activeCourse =
    assignedCourses.find((c) => c.id === selectedCourseId) ?? assignedCourses[0];

  const enrolledStudents = useMemo(() => {
    if (!activeCourse) return [];
    return activeCourse.enrolledStudentIds
      .map((id) => users.find((u) => u.id === id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u));
  }, [activeCourse, users]);

  // Sync draft attendance when course or date changes
  useEffect(() => {
    if (!activeCourse) return;
    const existing = attendanceSessions.find(
      (s) => s.courseId === activeCourse.id && s.date === selectedDate
    );
    const nextDraft: Record<string, AttendanceStatus> = {};
    for (const stu of enrolledStudents) {
      nextDraft[stu.id] = existing?.records[stu.id] ?? 'Present';
    }
    setDraftRecords(nextDraft);
    setSavedBanner(null);
  }, [activeCourse, selectedDate, attendanceSessions, enrolledStudents]);

  if (!currentUser || !activeCourse) return null;

  const existingSession = attendanceSessions.find(
    (s) => s.courseId === activeCourse.id && s.date === selectedDate
  );

  const courseHistory = attendanceSessions
    .filter((s) => s.courseId === activeCourse.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  const courseResults = results.filter((r) => r.courseId === activeCourse.id);

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceStatus> = {};
    for (const stu of enrolledStudents) {
      next[stu.id] = 'Present';
    }
    setDraftRecords(next);
  };

  const handleSaveAttendance = () => {
    saveAttendanceSession(activeCourse.id, selectedDate, draftRecords);
    setSavedBanner(
      `Attendance recorded for ${activeCourse.code} (${formatShortDate(selectedDate)}).`
    );
  };

  const openMarksModal = () => {
    setMarkStudentId(enrolledStudents[0]?.id ?? '');
    setMarkExamType('Quiz');
    setMarksObtained('');
    setMaxMarks('20');
    setMarksError(null);
    setMarksModalOpen(true);
  };

  const handleSubmitMarks = (e: React.FormEvent) => {
    e.preventDefault();
    setMarksError(null);
    const obtained = Number(marksObtained);
    const max = Number(maxMarks);
    if (!markStudentId) {
      setMarksError('Please select a student.');
      return;
    }
    if (marksObtained.trim() === '' || Number.isNaN(obtained) || obtained < 0) {
      setMarksError('Enter a valid non-negative score.');
      return;
    }
    if (Number.isNaN(max) || max <= 0) {
      setMarksError('Maximum marks must be greater than zero.');
      return;
    }
    if (obtained > max) {
      setMarksError(`Marks obtained (${obtained}) cannot exceed maximum marks (${max}).`);
      return;
    }
    addAssessmentResult({
      studentId: markStudentId,
      courseId: activeCourse.id,
      examType: markExamType,
      marksObtained: obtained,
      maxMarks: max,
    });
    setMarksModalOpen(false);
  };

  const presentCount = Object.values(draftRecords).filter((v) => v === 'Present').length;
  const absentCount = Object.values(draftRecords).filter((v) => v === 'Absent').length;
  const leaveCount = Object.values(draftRecords).filter((v) => v === 'Leave').length;

  return (
    <div className="space-y-6">
      {/* Top Controls: Mode Tabs + Course Selector */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setTab('attendance')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'attendance'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mark Attendance
          </button>
          <button
            type="button"
            onClick={() => setTab('results')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'results'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Assessment Marks
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select course"
            value={activeCourse.id}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="px-3 py-2 text-sm font-medium border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-[#1D4E89]"
          >
            {assignedCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.name} ({c.batch})
              </option>
            ))}
          </select>

          {tab === 'attendance' ? (
            <input
              type="date"
              aria-label="Session date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-md bg-white text-slate-800 focus:outline-none focus:border-[#1D4E89]"
            />
          ) : (
            <button
              type="button"
              onClick={openMarksModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add Marks
            </button>
          )}
        </div>
      </div>

      {tab === 'attendance' ? (
        <div className="space-y-5">
          {savedBanner && (
            <div className="p-3.5 rounded-lg bg-[#ECF7F1] border border-[#C3E4D2] flex items-center gap-2.5 text-sm text-[#1F6E4A]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="font-medium">{savedBanner}</span>
            </div>
          )}

          {/* Attendance Roster Card */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {activeCourse.code} · {activeCourse.name} ({activeCourse.batch})
                  </h3>
                  <StatusTag
                    label={existingSession ? 'Updating Saved Roll' : 'New Session'}
                    tone={existingSession ? 'info' : 'neutral'}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {formatShortDate(selectedDate)} · Present: {presentCount} · Absent: {absentCount} ·
                  Leave: {leaveCount}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleMarkAllPresent}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  Mark All Present
                </button>
                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Attendance
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-5">Roll No</th>
                    <th className="py-2.5 px-4">Student Name</th>
                    <th className="py-2.5 px-4 text-right">Term Attendance</th>
                    <th className="py-2.5 px-5 text-right">Session Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {enrolledStudents.map((stu) => {
                    const currentStatus = draftRecords[stu.id] ?? 'Present';
                    // Compute running percentage for this course
                    const sessionsForCourse = attendanceSessions.filter(
                      (s) => s.courseId === activeCourse.id
                    );
                    const total = sessionsForCourse.length;
                    const pres = sessionsForCourse.filter(
                      (s) => s.records[stu.id] === 'Present'
                    ).length;
                    const pct = total > 0 ? Math.round((pres / total) * 1000) / 10 : 100;

                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-5 font-mono text-xs text-slate-600">
                          {stu.identifier}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{stu.name}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                          <span className={pct < 75 ? 'text-[#B42318] font-semibold' : 'text-slate-600'}>
                            {pct.toFixed(1)}% ({pres}/{total})
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right">
                          <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200">
                            {(['Present', 'Absent', 'Leave'] as AttendanceStatus[]).map((status) => {
                              const selected = currentStatus === status;
                              let activeCls = 'bg-white text-slate-900 shadow-xs';
                              if (selected && status === 'Present') {
                                activeCls = 'bg-[#1F6E4A] text-white';
                              } else if (selected && status === 'Absent') {
                                activeCls = 'bg-[#B42318] text-white';
                              } else if (selected && status === 'Leave') {
                                activeCls = 'bg-[#9A5B06] text-white';
                              }
                              return (
                                <button
                                  key={status}
                                  type="button"
                                  onClick={() =>
                                    setDraftRecords((prev) => ({ ...prev, [stu.id]: status }))
                                  }
                                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                                    selected ? activeCls : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {status}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Recorded Dates */}
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h4 className="text-xs font-semibold text-slate-700 mb-3">
              Recorded Attendance Dates ({activeCourse.code}) — Click any date to view or edit
            </h4>
            <div className="flex flex-wrap gap-2">
              {courseHistory.map((sess) => {
                const pCount = Object.values(sess.records).filter((v) => v === 'Present').length;
                const totalCount = Object.keys(sess.records).length;
                const isSelected = sess.date === selectedDate;
                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => setSelectedDate(sess.date)}
                    className={`px-3 py-1.5 rounded-md border text-xs font-mono tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-[#EFF5FA] border-[#1D4E89] text-[#1D4E89] font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {sess.date} ({pCount}/{totalCount})
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {courseResults.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No assessment marks entered yet"
              description={`Add mid-semester, quiz, or practical scores for ${activeCourse.code}.`}
              actionLabel="Add Marks"
              onAction={openMarksModal}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Published Marks — {activeCourse.code} {activeCourse.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {courseResults.length} records · Class Average:{' '}
                    {computeAverageScorePercentage(courseResults).toFixed(1)}%
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">Roll No</th>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4">Assessment</th>
                      <th className="py-3 px-4 text-right">Score</th>
                      <th className="py-3 px-4 text-right">Date</th>
                      <th className="py-3 px-5 text-right">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {courseResults.map((res) => (
                      <tr key={res.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-5 font-mono text-xs text-slate-600">
                          {res.rollNumber}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">{res.studentName}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{res.examType}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                          {res.marksObtained} / {res.maxMarks}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500">
                          {formatShortDate(res.publishedAt)}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <StatusTag
                            label={res.grade}
                            tone={res.grade.startsWith('A') ? 'success' : 'info'}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add Marks Modal */}
      <Modal
        open={marksModalOpen}
        onClose={() => setMarksModalOpen(false)}
        title="Add Assessment Marks"
        subtitle={`${activeCourse.code} — ${activeCourse.name} (${activeCourse.batch})`}
      >
        <form onSubmit={handleSubmitMarks} className="space-y-4">
          {marksError && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
              {marksError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Student</label>
            <select
              value={markStudentId}
              onChange={(e) => setMarkStudentId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
            >
              {enrolledStudents.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.identifier} — {stu.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Assessment Type
            </label>
            <select
              value={markExamType}
              onChange={(e) => setMarkExamType(e.target.value as ExamType)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
            >
              <option value="Quiz">Quiz</option>
              <option value="Mid-Sem">Mid-Sem</option>
              <option value="Lab Practical">Lab Practical</option>
              <option value="End-Sem">End-Sem</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Marks Obtained
              </label>
              <input
                type="number"
                step="0.5"
                value={marksObtained}
                onChange={(e) => setMarksObtained(e.target.value)}
                placeholder="e.g. 18"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Max Marks</label>
              <input
                type="number"
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>
          {marksObtained !== '' && Number(maxMarks) > 0 && Number(marksObtained) <= Number(maxMarks) && Number(marksObtained) >= 0 && (
            <div className="p-3 rounded-md bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <span>Computed Grade Preview</span>
              <span className="font-mono font-semibold text-slate-900">
                {((Number(marksObtained) / Number(maxMarks)) * 100).toFixed(1)}% · Grade{' '}
                {calculateLetterGrade(Number(marksObtained), Number(maxMarks))}
              </span>
            </div>
          )}
          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMarksModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
            >
              Publish Marks
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

/* ============================================================================
   3. ADMIN ACADEMIC OVERSIGHT VIEW
   ============================================================================ */
function AdminAcademicsOversightView() {
  const { courses, users, attendanceSessions, results } = useCampus();
  const [searchQuery, setSearchQuery] = useState('');

  const courseRows = courses.map((course) => {
    const att = computeCourseAggregateAttendance(course, attendanceSessions);
    const courseRes = results.filter((r) => r.courseId === course.id);
    const avgScore = computeAverageScorePercentage(courseRes);
    return {
      course,
      ...att,
      resultCount: courseRes.length,
      avgScore,
    };
  });

  const filteredRows = courseRows.filter((row) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.course.code.toLowerCase().includes(q) ||
      row.course.name.toLowerCase().includes(q) ||
      row.course.facultyName.toLowerCase().includes(q) ||
      row.course.department.toLowerCase().includes(q)
    );
  });

  // Compute low-attendance student alerts across campus
  const students = users.filter((u) => u.role === 'student' && u.status === 'Active');
  const lowAttendanceAlerts = students.flatMap((stu) => {
    const summaries = computeStudentCourseAttendance(stu.id, courses, attendanceSessions);
    return summaries
      .filter((s) => s.isLow)
      .map((s) => ({
        student: stu,
        course: s.course,
        present: s.present,
        total: s.total,
        percentage: s.percentage,
      }));
  });

  const institutionalAvgAtt =
    courseRows.length > 0
      ? Math.round(
          (courseRows.reduce((sum, r) => sum + r.averagePercentage, 0) / courseRows.length) * 10
        ) / 10
      : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Active Courses</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {courses.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Autumn Term 2026</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Attendance Sessions</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {attendanceSessions.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Logged by faculty</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Avg Campus Attendance</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {institutionalAvgAtt.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-slate-500">Target threshold: 75.0%</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Low-Attendance Flags</div>
          <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-[#B42318]">
            {lowAttendanceAlerts.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Student-course entries &lt;75%</div>
        </div>
      </div>

      {/* Course Oversight Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Course Attendance & Result Oversight
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Consolidated attendance logs and published evaluation averages by course
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter courses or faculty..."
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Course</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-4 text-right">Sessions</th>
                <th className="py-3 px-4 text-right">Avg Attendance</th>
                <th className="py-3 px-4 text-right">Avg Score</th>
                <th className="py-3 px-5 text-right">Below 75%</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredRows.map((row) => (
                <tr key={row.course.id} className="hover:bg-slate-50/60">
                  <td className="py-3.5 px-5">
                    <div className="font-medium text-slate-900">
                      <span className="font-mono text-[#1D4E89] mr-2">{row.course.code}</span>
                      {row.course.name}
                    </div>
                    <div className="text-xs text-slate-500">{row.course.department}</div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{row.course.facultyName}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.sessionCount}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                    {row.averagePercentage.toFixed(1)}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {row.resultCount > 0 ? `${row.avgScore.toFixed(1)}%` : '—'}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    {row.lowAttendanceCount > 0 ? (
                      <StatusTag label={`${row.lowAttendanceCount} flagged`} tone="danger" />
                    ) : (
                      <StatusTag label="None" tone="success" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Low Attendance Watchlist */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Attendance Advisory Watchlist (&lt;75%)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Students requiring departmental follow-up ahead of End-Semester hall ticket generation
          </p>
        </div>
        {lowAttendanceAlerts.length === 0 ? (
          <div className="px-5 py-8 text-center text-sm text-slate-500">
            All active students meet the 75% attendance requirement across courses.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-5">Student</th>
                  <th className="py-2.5 px-4">Course</th>
                  <th className="py-2.5 px-4 text-right">Attended</th>
                  <th className="py-2.5 px-5 text-right">Percentage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {lowAttendanceAlerts.map((alert) => (
                  <tr key={`${alert.student.id}-${alert.course.id}`} className="hover:bg-slate-50/60">
                    <td className="py-3 px-5">
                      <div className="font-medium text-slate-900">{alert.student.name}</div>
                      <div className="text-xs text-slate-500 font-mono">
                        {alert.student.identifier} · {alert.student.batch}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      <span className="font-mono text-[#1D4E89] mr-1.5">{alert.course.code}</span>
                      {alert.course.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {alert.present}/{alert.total}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <StatusTag label={`${alert.percentage.toFixed(1)}%`} tone="danger" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
