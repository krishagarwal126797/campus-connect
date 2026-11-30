export type UserRole = 'student' | 'faculty' | 'admin';

export type PageId =
  | 'dashboard'
  | 'academics'
  | 'notices'
  | 'complaints'
  | 'lostfound'
  | 'users';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department: string;
  identifier: string; // Roll number for students, Employee ID for faculty/admin
  semester?: number;
  batch?: string;
  designation?: string;
  status: 'Active' | 'Inactive';
  joinedAt: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  department: string;
  semester: number;
  batch: string;
  credits: number;
  facultyId: string;
  facultyName: string;
  schedule: string;
  room: string;
  enrolledStudentIds: string[];
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Leave';

export interface AttendanceSession {
  id: string;
  courseId: string;
  date: string; // YYYY-MM-DD
  records: Record<string, AttendanceStatus>; // studentId -> status
  markedBy: string;
  updatedAt: string;
}

export interface CourseAttendanceSummary {
  course: Course;
  present: number;
  absent: number;
  leave: number;
  total: number;
  percentage: number;
  isLow: boolean;
  classesNeededFor75: number;
}

export type ExamType = 'Mid-Sem' | 'End-Sem' | 'Lab Practical' | 'Quiz';

export interface AssessmentResult {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  semester: number;
  examType: ExamType;
  marksObtained: number;
  maxMarks: number;
  grade: string;
  publishedAt: string;
  enteredBy: string;
}

export type NoticeCategory = 'Academic' | 'Exam' | 'General';
export type TargetAudience = 'All' | 'Students' | 'Faculty';

export interface Notice {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  audience: TargetAudience;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  courseCode?: string;
  publishedAt: string;
  pinned?: boolean;
}

export type EventCategory = 'Technical' | 'Workshop' | 'Academic' | 'Cultural';

export interface CampusEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  date: string; // YYYY-MM-DD
  time: string;
  venue: string;
  organizer: string;
  audience: TargetAudience;
  capacity: number;
  registeredUserIds: string[];
  createdById: string;
}

export type ComplaintCategory =
  | 'Academic'
  | 'Hostel'
  | 'IT & Network'
  | 'Infrastructure'
  | 'Library'
  | 'Administration';

export type ComplaintPriority = 'Low' | 'Medium' | 'High';

export type ComplaintStatus =
  | 'Submitted'
  | 'In Review'
  | 'In Progress'
  | 'Resolved'
  | 'Closed';

export interface Complaint {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  submittedById: string;
  submittedByName: string;
  submittedByRole: UserRole;
  assignedToId?: string;
  assignedToName?: string;
  createdAt: string;
  updatedAt: string;
  resolutionNote?: string;
}

export type LostFoundType = 'Lost' | 'Found';
export type LostFoundStatus = 'Open' | 'Claimed' | 'Resolved';
export type LostFoundCategory =
  | 'Electronics'
  | 'ID & Documents'
  | 'Books & Notes'
  | 'Keys & Accessories'
  | 'Other';

export interface LostFoundItem {
  id: string;
  title: string;
  description: string;
  type: LostFoundType;
  status: LostFoundStatus;
  category: LostFoundCategory;
  location: string;
  dateReported: string;
  postedById: string;
  postedByName: string;
  postedByRole: UserRole;
  contactEmail: string;
  contactPhone?: string;
  claimNote?: string;
  claimedByName?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  targetRoles: UserRole[];
  targetUserId?: string;
  readByUserIds: string[];
  createdAt: string;
  linkPage: PageId;
  category: 'academic' | 'notice' | 'complaint' | 'lostfound' | 'system';
}

export interface ActivityLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  timestamp: string;
  module: PageId;
}
