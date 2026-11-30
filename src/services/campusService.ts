import {
  AssessmentResult,
  AttendanceSession,
  Course,
  CourseAttendanceSummary,
} from '../types/campus';

/**
 * Pure domain calculation helpers isolated in a service layer so data fetching
 * and calculations can be cleanly connected to an Express/MongoDB backend later.
 */

export function calculateLetterGrade(obtained: number, max: number): string {
  if (max <= 0) return 'N/A';
  const pct = (obtained / max) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 75) return 'B+';
  if (pct >= 65) return 'B';
  if (pct >= 55) return 'C';
  if (pct >= 45) return 'D';
  return 'F';
}

export function gradeToPoints(grade: string): number {
  const map: Record<string, number> = {
    'A+': 10,
    A: 9,
    'B+': 8,
    B: 7,
    C: 6,
    D: 5,
    F: 0,
  };
  return map[grade] ?? 0;
}

export function computeStudentCourseAttendance(
  studentId: string,
  courses: Course[],
  sessions: AttendanceSession[]
): CourseAttendanceSummary[] {
  const enrolledCourses = courses.filter((c) => c.enrolledStudentIds.includes(studentId));

  return enrolledCourses.map((course) => {
    const courseSessions = sessions.filter((s) => s.courseId === course.id);
    let present = 0;
    let absent = 0;
    let leave = 0;

    for (const session of courseSessions) {
      const status = session.records[studentId];
      if (status === 'Present') present += 1;
      else if (status === 'Absent') absent += 1;
      else if (status === 'Leave') leave += 1;
    }

    const total = present + absent + leave;
    // Institutional policy: Approved Leave does not penalize absent denominator or counts as excused;
    // standard engineering college calculation: present / total
    const percentage = total > 0 ? Math.round((present / total) * 1000) / 10 : 100;
    const isLow = total > 0 && percentage < 75;

    // Solve (present + x) / (total + x) >= 0.75 => x >= 3*total - 4*present
    const classesNeededFor75 = isLow ? Math.max(0, Math.ceil(3 * total - 4 * present)) : 0;

    return {
      course,
      present,
      absent,
      leave,
      total,
      percentage,
      isLow,
      classesNeededFor75,
    };
  });
}

export function computeOverallAttendance(summaries: CourseAttendanceSummary[]): {
  present: number;
  total: number;
  percentage: number;
} {
  const present = summaries.reduce((acc, s) => acc + s.present, 0);
  const total = summaries.reduce((acc, s) => acc + s.total, 0);
  const percentage = total > 0 ? Math.round((present / total) * 1000) / 10 : 0;
  return { present, total, percentage };
}

export function computeCourseAggregateAttendance(
  course: Course,
  sessions: AttendanceSession[]
): { sessionCount: number; averagePercentage: number; lowAttendanceCount: number } {
  const courseSessions = sessions.filter((s) => s.courseId === course.id);
  if (courseSessions.length === 0 || course.enrolledStudentIds.length === 0) {
    return { sessionCount: 0, averagePercentage: 0, lowAttendanceCount: 0 };
  }

  let sumPct = 0;
  let lowAttendanceCount = 0;

  for (const stuId of course.enrolledStudentIds) {
    let p = 0;
    let t = 0;
    for (const s of courseSessions) {
      if (s.records[stuId]) {
        t += 1;
        if (s.records[stuId] === 'Present') p += 1;
      }
    }
    const pct = t > 0 ? (p / t) * 100 : 100;
    sumPct += pct;
    if (t > 0 && pct < 75) lowAttendanceCount += 1;
  }

  return {
    sessionCount: courseSessions.length,
    averagePercentage: Math.round((sumPct / course.enrolledStudentIds.length) * 10) / 10,
    lowAttendanceCount,
  };
}

export function computeAverageScorePercentage(results: AssessmentResult[]): number {
  if (results.length === 0) return 0;
  const totalPct = results.reduce(
    (sum, r) => sum + (r.maxMarks > 0 ? (r.marksObtained / r.maxMarks) * 100 : 0),
    0
  );
  return Math.round((totalPct / results.length) * 10) / 10;
}

export function computeCgpa(results: AssessmentResult[]): number {
  if (results.length === 0) return 0;
  const totalPoints = results.reduce((sum, r) => sum + gradeToPoints(r.grade), 0);
  return Math.round((totalPoints / results.length) * 100) / 100;
}

export function generateTicketNumber(existingCount: number): string {
  return `CMP-2026-${1050 + existingCount}`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getTodayIso(): string {
  return '2026-11-29';
}
