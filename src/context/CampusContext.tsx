import React, { createContext, useContext, useMemo, useState } from 'react';
import {
  DEMO_ACCOUNT_IDS,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_ATTENDANCE_SESSIONS,
  INITIAL_COMPLAINTS,
  INITIAL_COURSES,
  INITIAL_EVENTS,
  INITIAL_LOST_FOUND,
  INITIAL_NOTICES,
  INITIAL_NOTIFICATIONS,
  INITIAL_RESULTS,
  INITIAL_USERS,
} from '../data/mockData';
import {
  calculateLetterGrade,
  generateTicketNumber,
  getTodayIso,
} from '../services/campusService';
import {
  ActivityLog,
  AssessmentResult,
  AttendanceSession,
  AttendanceStatus,
  CampusEvent,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  Course,
  EventCategory,
  ExamType,
  LostFoundCategory,
  LostFoundItem,
  LostFoundType,
  Notice,
  NoticeCategory,
  NotificationItem,
  PageId,
  TargetAudience,
  User,
  UserRole,
} from '../types/campus';

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface CampusContextValue {
  // Auth & Navigation
  currentUser: User | null;
  activePage: PageId;
  setActivePage: (page: PageId) => void;
  academicsDeepLink: { courseId?: string; tab?: 'attendance' | 'results' } | null;
  clearAcademicsDeepLink: () => void;
  navigateToAcademics: (options?: { courseId?: string; tab?: 'attendance' | 'results' }) => void;
  loginWithCredentials: (email: string, password: string) => { ok: boolean; error?: string };
  loginAsRole: (role: UserRole) => void;
  switchRole: (role: UserRole) => void;
  logout: () => void;

  // Data collections
  users: User[];
  courses: Course[];
  attendanceSessions: AttendanceSession[];
  results: AssessmentResult[];
  notices: Notice[];
  events: CampusEvent[];
  complaints: Complaint[];
  lostFoundItems: LostFoundItem[];
  notifications: NotificationItem[];
  userNotifications: NotificationItem[];
  unreadNotificationCount: number;
  activityLogs: ActivityLog[];

  // Toast feedback
  toast: ToastMessage | null;
  showToast: (message: string, tone?: ToastMessage['tone']) => void;
  dismissToast: () => void;

  // Actions
  saveAttendanceSession: (
    courseId: string,
    date: string,
    records: Record<string, AttendanceStatus>
  ) => void;
  addAssessmentResult: (input: {
    studentId: string;
    courseId: string;
    examType: ExamType;
    marksObtained: number;
    maxMarks: number;
  }) => void;
  createNotice: (input: {
    title: string;
    body: string;
    category: NoticeCategory;
    audience: TargetAudience;
    courseCode?: string;
    pinned?: boolean;
  }) => void;
  updateNotice: (
    id: string,
    input: {
      title: string;
      body: string;
      category: NoticeCategory;
      audience: TargetAudience;
      courseCode?: string;
      pinned?: boolean;
    }
  ) => void;
  deleteNotice: (id: string) => void;
  togglePinNotice: (id: string) => void;

  createEvent: (input: {
    title: string;
    description: string;
    category: EventCategory;
    date: string;
    time: string;
    venue: string;
    organizer: string;
    audience: TargetAudience;
    capacity: number;
  }) => void;
  updateEvent: (
    id: string,
    input: {
      title: string;
      description: string;
      category: EventCategory;
      date: string;
      time: string;
      venue: string;
      organizer: string;
      audience: TargetAudience;
      capacity: number;
    }
  ) => void;
  deleteEvent: (id: string) => void;
  toggleEventRegistration: (eventId: string) => void;

  createComplaint: (input: {
    title: string;
    description: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
  }) => void;
  updateComplaint: (
    id: string,
    updates: {
      status?: ComplaintStatus;
      assignedToId?: string;
      assignedToName?: string;
      resolutionNote?: string;
      category?: ComplaintCategory;
    }
  ) => void;

  createLostFoundItem: (input: {
    title: string;
    description: string;
    type: LostFoundType;
    category: LostFoundCategory;
    location: string;
    dateReported: string;
    contactEmail: string;
    contactPhone?: string;
  }) => void;
  claimLostFoundItem: (id: string, claimNote: string) => void;
  resolveLostFoundItem: (id: string) => void;
  deleteLostFoundItem: (id: string) => void;

  addUser: (input: {
    name: string;
    email: string;
    role: UserRole;
    department: string;
    identifier: string;
    semester?: number;
    batch?: string;
    designation?: string;
  }) => { ok: boolean; error?: string };
  updateUserRole: (userId: string, role: UserRole) => void;
  toggleUserStatus: (userId: string) => void;

  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
}

const CampusContext = createContext<CampusContextValue | null>(null);

function makeTimestamp(): string {
  return 'Nov 29 · Just now';
}

export function CampusProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [courses] = useState<Course[]>(INITIAL_COURSES);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSession[]>(
    INITIAL_ATTENDANCE_SESSIONS
  );
  const [results, setResults] = useState<AssessmentResult[]>(INITIAL_RESULTS);
  const [notices, setNotices] = useState<Notice[]>(INITIAL_NOTICES);
  const [events, setEvents] = useState<CampusEvent[]>(INITIAL_EVENTS);
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [lostFoundItems, setLostFoundItems] = useState<LostFoundItem[]>(INITIAL_LOST_FOUND);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(INITIAL_ACTIVITY_LOGS);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activePage, setActivePageState] = useState<PageId>('dashboard');
  const [academicsDeepLink, setAcademicsDeepLink] = useState<{
    courseId?: string;
    tab?: 'attendance' | 'results';
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const currentUser = useMemo(
    () => (currentUserId ? users.find((u) => u.id === currentUserId) ?? null : null),
    [currentUserId, users]
  );

  const showToast = (message: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}`;
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3800);
  };

  const dismissToast = () => setToast(null);

  const setActivePage = (page: PageId) => {
    // Enforce Admin-only access to User Management
    if (page === 'users' && currentUser?.role !== 'admin') {
      setActivePageState('dashboard');
      return;
    }
    setActivePageState(page);
  };

  const navigateToAcademics = (options?: {
    courseId?: string;
    tab?: 'attendance' | 'results';
  }) => {
    if (options) setAcademicsDeepLink(options);
    setActivePageState('academics');
  };

  const clearAcademicsDeepLink = () => setAcademicsDeepLink(null);

  const pushActivity = (action: string, module: PageId, actor?: User) => {
    const who = actor ?? currentUser;
    if (!who) return;
    setActivityLogs((prev) => [
      {
        id: `act-${Date.now()}`,
        actorName: who.name,
        actorRole: who.role,
        action,
        timestamp: makeTimestamp(),
        module,
      },
      ...prev.slice(0, 19),
    ]);
  };

  const pushNotification = (input: Omit<NotificationItem, 'id' | 'readByUserIds' | 'createdAt'>) => {
    setNotifications((prev) => [
      {
        ...input,
        id: `ntf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        readByUserIds: currentUser ? [currentUser.id] : [],
        createdAt: makeTimestamp(),
      },
      ...prev,
    ]);
  };

  // Auth methods
  const loginWithCredentials = (email: string, password: string) => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return { ok: false, error: 'Please enter a valid institutional email address.' };
    }
    if (!password || password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    const matched = users.find((u) => u.email.toLowerCase() === trimmedEmail);
    if (!matched) {
      return {
        ok: false,
        error:
          'Account not found. Try a demo email (e.g., aarav.kulkarni@alderbrook.edu) or use a quick role button below.',
      };
    }
    if (matched.status !== 'Active') {
      return {
        ok: false,
        error: 'This portal account is currently inactive. Contact the Office of Academic Affairs.',
      };
    }
    setCurrentUserId(matched.id);
    setActivePageState('dashboard');
    showToast(`Signed in as ${matched.name} (${matched.role})`, 'info');
    return { ok: true };
  };

  const loginAsRole = (role: UserRole) => {
    const demoId = DEMO_ACCOUNT_IDS[role];
    const target = users.find((u) => u.id === demoId) ?? users.find((u) => u.role === role);
    if (target) {
      setCurrentUserId(target.id);
      setActivePageState('dashboard');
      showToast(`Signed in as ${target.name}`, 'info');
    }
  };

  const switchRole = (role: UserRole) => {
    const demoId = DEMO_ACCOUNT_IDS[role];
    const target = users.find((u) => u.id === demoId) ?? users.find((u) => u.role === role);
    if (target) {
      setCurrentUserId(target.id);
      setActivePageState((prev) => (prev === 'users' && role !== 'admin' ? 'dashboard' : prev));
      showToast(`Switched view to ${target.name} (${role.charAt(0).toUpperCase() + role.slice(1)})`, 'info');
    }
  };

  const logout = () => {
    setCurrentUserId(null);
    setActivePageState('dashboard');
  };

  // Filtered notifications for active user
  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return notifications.filter((n) => {
      if (n.targetUserId) {
        return n.targetUserId === currentUser.id;
      }
      return n.targetRoles.includes(currentUser.role);
    });
  }, [notifications, currentUser]);

  const unreadNotificationCount = useMemo(() => {
    if (!currentUser) return 0;
    return userNotifications.filter((n) => !n.readByUserIds.includes(currentUser.id)).length;
  }, [userNotifications, currentUser]);

  // Domain actions
  const saveAttendanceSession = (
    courseId: string,
    date: string,
    records: Record<string, AttendanceStatus>
  ) => {
    if (!currentUser) return;
    const course = courses.find((c) => c.id === courseId);
    setAttendanceSessions((prev) => {
      const existingIdx = prev.findIndex((s) => s.courseId === courseId && s.date === date);
      const updatedSession: AttendanceSession = {
        id: existingIdx >= 0 ? prev[existingIdx].id : `att-${courseId}-${date}`,
        courseId,
        date,
        records: { ...records },
        markedBy: currentUser.name,
        updatedAt: new Date().toISOString(),
      };
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = updatedSession;
        return next;
      }
      return [updatedSession, ...prev];
    });
    const presentCount = Object.values(records).filter((r) => r === 'Present').length;
    const totalCount = Object.keys(records).length;
    pushActivity(
      `Saved attendance for ${course?.code ?? courseId} on ${date} (${presentCount}/${totalCount} present)`,
      'academics'
    );
    showToast(`Attendance saved for ${course?.code ?? 'course'} (${date}).`);
  };

  const addAssessmentResult = (input: {
    studentId: string;
    courseId: string;
    examType: ExamType;
    marksObtained: number;
    maxMarks: number;
  }) => {
    if (!currentUser) return;
    const student = users.find((u) => u.id === input.studentId);
    const course = courses.find((c) => c.id === input.courseId);
    if (!student || !course) return;

    const grade = calculateLetterGrade(input.marksObtained, input.maxMarks);
    const newResult: AssessmentResult = {
      id: `res-${Date.now()}`,
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.identifier,
      courseId: course.id,
      courseCode: course.code,
      courseName: course.name,
      semester: course.semester,
      examType: input.examType,
      marksObtained: input.marksObtained,
      maxMarks: input.maxMarks,
      grade,
      publishedAt: getTodayIso(),
      enteredBy: currentUser.name,
    };

    setResults((prev) => [newResult, ...prev]);
    pushNotification({
      title: `Assessment Result Published: ${course.code}`,
      message: `${input.examType} score recorded (${input.marksObtained}/${input.maxMarks}, Grade ${grade}).`,
      targetRoles: ['student'],
      targetUserId: student.id,
      linkPage: 'academics',
      category: 'academic',
    });
    pushActivity(
      `Published ${input.examType} marks for ${student.name} in ${course.code} (${input.marksObtained}/${input.maxMarks})`,
      'academics'
    );
    showToast(`Assessment result added for ${student.name}.`);
  };

  const createNotice = (input: {
    title: string;
    body: string;
    category: NoticeCategory;
    audience: TargetAudience;
    courseCode?: string;
    pinned?: boolean;
  }) => {
    if (!currentUser) return;
    const newNotice: Notice = {
      id: `not-${Date.now()}`,
      title: input.title.trim(),
      body: input.body.trim(),
      category: input.category,
      audience: input.audience,
      authorId: currentUser.id,
      authorName: currentUser.name,
      authorRole: currentUser.role,
      courseCode: input.courseCode?.trim() || undefined,
      publishedAt: getTodayIso(),
      pinned: Boolean(input.pinned),
    };
    setNotices((prev) => [newNotice, ...prev]);
    const targetRoles: UserRole[] =
      input.audience === 'All'
        ? ['student', 'faculty', 'admin']
        : input.audience === 'Students'
          ? ['student', 'admin']
          : ['faculty', 'admin'];
    pushNotification({
      title: `New ${input.category} Notice`,
      message: newNotice.title,
      targetRoles,
      linkPage: 'notices',
      category: 'notice',
    });
    pushActivity(`Published notice "${newNotice.title}" (${input.audience})`, 'notices');
    showToast('Notice published to campus feed.');
  };

  const updateNotice = (
    id: string,
    input: {
      title: string;
      body: string;
      category: NoticeCategory;
      audience: TargetAudience;
      courseCode?: string;
      pinned?: boolean;
    }
  ) => {
    setNotices((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              title: input.title.trim(),
              body: input.body.trim(),
              category: input.category,
              audience: input.audience,
              courseCode: input.courseCode?.trim() || undefined,
              pinned: Boolean(input.pinned),
            }
          : n
      )
    );
    pushActivity(`Updated notice "${input.title.trim()}"`, 'notices');
    showToast('Notice updated successfully.');
  };

  const deleteNotice = (id: string) => {
    const target = notices.find((n) => n.id === id);
    setNotices((prev) => prev.filter((n) => n.id !== id));
    if (target) {
      pushActivity(`Removed notice "${target.title}"`, 'notices');
    }
    showToast('Notice removed.', 'info');
  };

  const togglePinNotice = (id: string) => {
    setNotices((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  };

  const createEvent = (input: {
    title: string;
    description: string;
    category: EventCategory;
    date: string;
    time: string;
    venue: string;
    organizer: string;
    audience: TargetAudience;
    capacity: number;
  }) => {
    if (!currentUser) return;
    const newEvent: CampusEvent = {
      id: `evt-${Date.now()}`,
      ...input,
      title: input.title.trim(),
      description: input.description.trim(),
      venue: input.venue.trim(),
      organizer: input.organizer.trim(),
      registeredUserIds: [],
      createdById: currentUser.id,
    };
    setEvents((prev) => [...prev, newEvent].sort((a, b) => a.date.localeCompare(b.date)));
    const targetRoles: UserRole[] =
      input.audience === 'All'
        ? ['student', 'faculty', 'admin']
        : input.audience === 'Students'
          ? ['student', 'admin']
          : ['faculty', 'admin'];
    pushNotification({
      title: `Upcoming Event: ${newEvent.title}`,
      message: `${newEvent.date} · ${newEvent.venue}`,
      targetRoles,
      linkPage: 'notices',
      category: 'notice',
    });
    pushActivity(`Created campus event "${newEvent.title}"`, 'notices');
    showToast('Campus event created and published.');
  };

  const updateEvent = (
    id: string,
    input: {
      title: string;
      description: string;
      category: EventCategory;
      date: string;
      time: string;
      venue: string;
      organizer: string;
      audience: TargetAudience;
      capacity: number;
    }
  ) => {
    setEvents((prev) =>
      prev
        .map((e) => (e.id === id ? { ...e, ...input } : e))
        .sort((a, b) => a.date.localeCompare(b.date))
    );
    pushActivity(`Updated campus event "${input.title.trim()}"`, 'notices');
    showToast('Campus event updated.');
  };

  const deleteEvent = (id: string) => {
    const target = events.find((e) => e.id === id);
    setEvents((prev) => prev.filter((e) => e.id !== id));
    if (target) {
      pushActivity(`Deleted event "${target.title}"`, 'notices');
    }
    showToast('Event deleted.', 'info');
  };

  const toggleEventRegistration = (eventId: string) => {
    if (!currentUser) return;
    let nowRegistered = false;
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id !== eventId) return e;
        const already = e.registeredUserIds.includes(currentUser.id);
        if (already) {
          nowRegistered = false;
          return {
            ...e,
            registeredUserIds: e.registeredUserIds.filter((uid) => uid !== currentUser.id),
          };
        }
        if (e.registeredUserIds.length >= e.capacity) {
          return e;
        }
        nowRegistered = true;
        return {
          ...e,
          registeredUserIds: [...e.registeredUserIds, currentUser.id],
        };
      })
    );
    showToast(
      nowRegistered ? 'Registration confirmed for campus event.' : 'Event registration cancelled.',
      nowRegistered ? 'success' : 'info'
    );
  };

  const createComplaint = (input: {
    title: string;
    description: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
  }) => {
    if (!currentUser) return;
    const ticketNumber = generateTicketNumber(complaints.length);
    const newComplaint: Complaint = {
      id: `cmp-${Date.now()}`,
      ticketNumber,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: 'Submitted',
      submittedById: currentUser.id,
      submittedByName: currentUser.name,
      submittedByRole: currentUser.role,
      createdAt: getTodayIso(),
      updatedAt: getTodayIso(),
    };
    setComplaints((prev) => [newComplaint, ...prev]);
    pushNotification({
      title: `New Complaint ${ticketNumber}`,
      message: `${input.category} (${input.priority}): ${newComplaint.title}`,
      targetRoles: ['admin'],
      linkPage: 'complaints',
      category: 'complaint',
    });
    pushActivity(`Submitted complaint ${ticketNumber}: "${newComplaint.title}"`, 'complaints');
    showToast(`Complaint ${ticketNumber} submitted successfully.`);
  };

  const updateComplaint = (
    id: string,
    updates: {
      status?: ComplaintStatus;
      assignedToId?: string;
      assignedToName?: string;
      resolutionNote?: string;
      category?: ComplaintCategory;
    }
  ) => {
    const existing = complaints.find((c) => c.id === id);
    if (!existing) return;

    setComplaints((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              ...updates,
              updatedAt: getTodayIso(),
            }
          : c
      )
    );

    if (updates.status && updates.status !== existing.status) {
      pushNotification({
        title: `Complaint ${existing.ticketNumber} Updated`,
        message: `Status changed to ${updates.status}${updates.resolutionNote ? ` — ${updates.resolutionNote}` : ''}.`,
        targetRoles: [existing.submittedByRole],
        targetUserId: existing.submittedById,
        linkPage: 'complaints',
        category: 'complaint',
      });
    }

    if (updates.assignedToId && updates.assignedToId !== existing.assignedToId) {
      const handler = users.find((u) => u.id === updates.assignedToId);
      if (handler) {
        pushNotification({
          title: `Ticket Assigned: ${existing.ticketNumber}`,
          message: `You have been assigned "${existing.title}" (${existing.category}).`,
          targetRoles: [handler.role],
          targetUserId: handler.id,
          linkPage: 'complaints',
          category: 'complaint',
        });
      }
    }

    pushActivity(
      `Updated ticket ${existing.ticketNumber} (${updates.status ?? existing.status})`,
      'complaints'
    );
    showToast(`Complaint ${existing.ticketNumber} updated.`);
  };

  const createLostFoundItem = (input: {
    title: string;
    description: string;
    type: LostFoundType;
    category: LostFoundCategory;
    location: string;
    dateReported: string;
    contactEmail: string;
    contactPhone?: string;
  }) => {
    if (!currentUser) return;
    const item: LostFoundItem = {
      id: `lf-${Date.now()}`,
      ...input,
      title: input.title.trim(),
      description: input.description.trim(),
      location: input.location.trim(),
      status: 'Open',
      postedById: currentUser.id,
      postedByName: currentUser.name,
      postedByRole: currentUser.role,
    };
    setLostFoundItems((prev) => [item, ...prev]);
    pushActivity(`Posted ${item.type} item "${item.title}"`, 'lostfound');
    showToast(`${item.type} item listing published.`);
  };

  const claimLostFoundItem = (id: string, claimNote: string) => {
    if (!currentUser) return;
    const target = lostFoundItems.find((i) => i.id === id);
    if (!target) return;
    setLostFoundItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: 'Claimed',
              claimNote: claimNote.trim(),
              claimedByName: currentUser.name,
            }
          : item
      )
    );
    pushNotification({
      title: `Lost & Found Inquiry: ${target.title}`,
      message: `${currentUser.name} submitted a claim/contact note on your listing.`,
      targetRoles: [target.postedByRole],
      targetUserId: target.postedById,
      linkPage: 'lostfound',
      category: 'lostfound',
    });
    pushActivity(`Recorded claim inquiry for "${target.title}"`, 'lostfound');
    showToast('Claim inquiry sent and listing marked as Claimed.');
  };

  const resolveLostFoundItem = (id: string) => {
    const target = lostFoundItems.find((i) => i.id === id);
    setLostFoundItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'Resolved' } : item))
    );
    if (target) {
      pushActivity(`Marked Lost & Found item "${target.title}" as Resolved`, 'lostfound');
    }
    showToast('Listing marked as Resolved.');
  };

  const deleteLostFoundItem = (id: string) => {
    const target = lostFoundItems.find((i) => i.id === id);
    setLostFoundItems((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      pushActivity(`Removed Lost & Found listing "${target.title}"`, 'lostfound');
    }
    showToast('Listing removed.', 'info');
  };

  const addUser = (input: {
    name: string;
    email: string;
    role: UserRole;
    department: string;
    identifier: string;
    semester?: number;
    batch?: string;
    designation?: string;
  }) => {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'A user with this institutional email already exists.' };
    }
    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: input.name.trim(),
      email: normalizedEmail,
      role: input.role,
      department: input.department.trim(),
      identifier: input.identifier.trim().toUpperCase(),
      semester: input.role === 'student' ? input.semester ?? 6 : undefined,
      batch: input.role === 'student' ? input.batch?.trim() || 'CSE-A' : undefined,
      designation: input.role !== 'student' ? input.designation?.trim() || 'Staff Member' : undefined,
      status: 'Active',
      joinedAt: getTodayIso(),
    };
    setUsers((prev) => [newUser, ...prev]);
    pushActivity(`Added ${newUser.role} account for ${newUser.name} (${newUser.identifier})`, 'users');
    showToast(`Account created for ${newUser.name}.`);
    return { ok: true };
  };

  const updateUserRole = (userId: string, role: UserRole) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === role) return;
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role } : u)));
    pushActivity(`Changed role for ${target.name} to ${role}`, 'users');
    showToast(`Updated role for ${target.name} to ${role}.`);
  };

  const toggleUserStatus = (userId: string) => {
    if (userId === currentUser?.id) {
      showToast('You cannot deactivate the currently signed-in account.', 'warning');
      return;
    }
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active';
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)));
    pushActivity(`Set ${target.name} account status to ${nextStatus}`, 'users');
    showToast(`${target.name} is now ${nextStatus}.`, 'info');
  };

  const markNotificationRead = (notificationId: string) => {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId && !n.readByUserIds.includes(currentUser.id)
          ? { ...n, readByUserIds: [...n.readByUserIds, currentUser.id] }
          : n
      )
    );
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setNotifications((prev) =>
      prev.map((n) =>
        !n.readByUserIds.includes(currentUser.id)
          ? { ...n, readByUserIds: [...n.readByUserIds, currentUser.id] }
          : n
      )
    );
    showToast('All notifications marked as read.', 'info');
  };

  return (
    <CampusContext.Provider
      value={{
        currentUser,
        activePage,
        setActivePage,
        academicsDeepLink,
        clearAcademicsDeepLink,
        navigateToAcademics,
        loginWithCredentials,
        loginAsRole,
        switchRole,
        logout,
        users,
        courses,
        attendanceSessions,
        results,
        notices,
        events,
        complaints,
        lostFoundItems,
        notifications,
        userNotifications,
        unreadNotificationCount,
        activityLogs,
        toast,
        showToast,
        dismissToast,
        saveAttendanceSession,
        addAssessmentResult,
        createNotice,
        updateNotice,
        deleteNotice,
        togglePinNotice,
        createEvent,
        updateEvent,
        deleteEvent,
        toggleEventRegistration,
        createComplaint,
        updateComplaint,
        createLostFoundItem,
        claimLostFoundItem,
        resolveLostFoundItem,
        deleteLostFoundItem,
        addUser,
        updateUserRole,
        toggleUserStatus,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </CampusContext.Provider>
  );
}

export function useCampus() {
  const ctx = useContext(CampusContext);
  if (!ctx) {
    throw new Error('useCampus must be used within CampusProvider');
  }
  return ctx;
}
