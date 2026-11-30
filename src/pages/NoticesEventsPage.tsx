import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Clock,
  Edit2,
  MapPin,
  Pin,
  Plus,
  Search,
  Trash2,
  Users,
  Check,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  CampusEvent,
  EventCategory,
  Notice,
  NoticeCategory,
  TargetAudience,
} from '../types/campus';
import { formatShortDate, getTodayIso } from '../services/campusService';
import { StatusTag } from '../components/StatusTag';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

export function NoticesEventsPage() {
  const {
    currentUser,
    courses,
    notices,
    events,
    createNotice,
    updateNotice,
    deleteNotice,
    togglePinNotice,
    createEvent,
    updateEvent,
    deleteEvent,
    toggleEventRegistration,
  } = useCampus();

  const [section, setSection] = useState<'notices' | 'events'>('notices');
  const [searchQuery, setSearchQuery] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<string>('All');
  const [eventCategory, setEventCategory] = useState<string>('All');
  const [audienceFilter, setAudienceFilter] = useState<string>('All');

  // Notice modal state
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [nTitle, setNTitle] = useState('');
  const [nBody, setNBody] = useState('');
  const [nCategory, setNCategory] = useState<NoticeCategory>('Academic');
  const [nAudience, setNAudience] = useState<TargetAudience>('All');
  const [nCourseCode, setNCourseCode] = useState('');
  const [nPinned, setNPinned] = useState(false);
  const [noticeError, setNoticeError] = useState<string | null>(null);

  // Event modal state
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CampusEvent | null>(null);
  const [eTitle, setETitle] = useState('');
  const [eDescription, setEDescription] = useState('');
  const [eCategory, setECategory] = useState<EventCategory>('Technical');
  const [eDate, setEDate] = useState('2026-12-10');
  const [eTime, setETime] = useState('10:00 AM – 12:30 PM');
  const [eVenue, setEVenue] = useState('');
  const [eOrganizer, setEOrganizer] = useState('');
  const [eAudience, setEAudience] = useState<TargetAudience>('All');
  const [eCapacity, setECapacity] = useState('100');
  const [eventError, setEventError] = useState<string | null>(null);

  // Selected event detail modal
  const [detailEvent, setDetailEvent] = useState<CampusEvent | null>(null);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const isFaculty = currentUser.role === 'faculty';
  const canCreateNotice = isAdmin || isFaculty;
  const canCreateEvent = isAdmin;

  const facultyCourses = courses.filter((c) => c.facultyId === currentUser.id);

  // Filter notices by role visibility + UI filters
  const visibleNotices = notices
    .filter((n) => {
      if (isAdmin) return true;
      if (currentUser.role === 'student') {
        return n.audience === 'All' || n.audience === 'Students';
      }
      return n.audience === 'All' || n.audience === 'Faculty' || n.authorId === currentUser.id;
    })
    .filter((n) => {
      const catMatch = noticeCategory === 'All' || n.category === noticeCategory;
      const audMatch = !isAdmin || audienceFilter === 'All' || n.audience === audienceFilter;
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        (n.courseCode?.toLowerCase().includes(q) ?? false);
      return catMatch && audMatch && searchMatch;
    })
    .sort((a, b) => {
      if (a.pinned && !b.pinned) return -1;
      if (!a.pinned && b.pinned) return 1;
      return b.publishedAt.localeCompare(a.publishedAt);
    });

  // Filter events by role visibility + UI filters
  const visibleEvents = events
    .filter((e) => {
      if (isAdmin) return true;
      if (currentUser.role === 'student') {
        return e.audience === 'All' || e.audience === 'Students';
      }
      return e.audience === 'All' || e.audience === 'Faculty' || e.createdById === currentUser.id;
    })
    .filter((e) => {
      const catMatch = eventCategory === 'All' || e.category === eventCategory;
      const audMatch = !isAdmin || audienceFilter === 'All' || e.audience === audienceFilter;
      const q = searchQuery.trim().toLowerCase();
      const searchMatch =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        e.organizer.toLowerCase().includes(q);
      return catMatch && audMatch && searchMatch;
    });

  // Handlers for Notice modal
  const openCreateNotice = () => {
    setEditingNotice(null);
    setNTitle('');
    setNBody('');
    setNCategory('Academic');
    setNAudience(isFaculty ? 'Students' : 'All');
    setNCourseCode('');
    setNPinned(false);
    setNoticeError(null);
    setNoticeModalOpen(true);
  };

  const openEditNotice = (n: Notice) => {
    setEditingNotice(n);
    setNTitle(n.title);
    setNBody(n.body);
    setNCategory(n.category);
    setNAudience(n.audience);
    setNCourseCode(n.courseCode ?? '');
    setNPinned(Boolean(n.pinned));
    setNoticeError(null);
    setNoticeModalOpen(true);
  };

  const handleSaveNotice = (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeError(null);
    if (nTitle.trim().length < 5) {
      setNoticeError('Notice title must be at least 5 characters.');
      return;
    }
    if (nBody.trim().length < 15) {
      setNoticeError('Please enter a clear notice description (at least 15 characters).');
      return;
    }
    const payload = {
      title: nTitle,
      body: nBody,
      category: nCategory,
      audience: nAudience,
      courseCode: nCourseCode || undefined,
      pinned: isAdmin ? nPinned : false,
    };
    if (editingNotice) {
      updateNotice(editingNotice.id, payload);
    } else {
      createNotice(payload);
    }
    setNoticeModalOpen(false);
  };

  // Handlers for Event modal
  const openCreateEvent = () => {
    setEditingEvent(null);
    setETitle('');
    setEDescription('');
    setECategory('Technical');
    setEDate('2026-12-12');
    setETime('10:00 AM – 01:00 PM');
    setEVenue('');
    setEOrganizer(currentUser.department);
    setEAudience('All');
    setECapacity('120');
    setEventError(null);
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: CampusEvent) => {
    setEditingEvent(ev);
    setETitle(ev.title);
    setEDescription(ev.description);
    setECategory(ev.category);
    setEDate(ev.date);
    setETime(ev.time);
    setEVenue(ev.venue);
    setEOrganizer(ev.organizer);
    setEAudience(ev.audience);
    setECapacity(String(ev.capacity));
    setEventError(null);
    setEventModalOpen(true);
  };

  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    setEventError(null);
    if (eTitle.trim().length < 4) {
      setEventError('Event title is required (at least 4 characters).');
      return;
    }
    if (!eDate || !eTime.trim() || !eVenue.trim() || !eOrganizer.trim()) {
      setEventError('Date, time, venue, and organizer are all required.');
      return;
    }
    if (eDescription.trim().length < 15) {
      setEventError('Please provide a brief event description (at least 15 characters).');
      return;
    }
    const cap = Number(eCapacity);
    if (Number.isNaN(cap) || cap < 5) {
      setEventError('Capacity must be at least 5 attendees.');
      return;
    }
    const payload = {
      title: eTitle,
      description: eDescription,
      category: eCategory,
      date: eDate,
      time: eTime.trim(),
      venue: eVenue.trim(),
      organizer: eOrganizer.trim(),
      audience: eAudience,
      capacity: cap,
    };
    if (editingEvent) {
      updateEvent(editingEvent.id, payload);
    } else {
      createEvent(payload);
    }
    setEventModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Section Tabs + Primary Create Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setSection('notices')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              section === 'notices'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Notices & Circulars ({visibleNotices.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('events')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              section === 'events'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Campus Events ({visibleEvents.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {section === 'notices' && canCreateNotice && (
            <button
              type="button"
              onClick={openCreateNotice}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Publish Notice
            </button>
          )}
          {section === 'events' && canCreateEvent && (
            <button
              type="button"
              onClick={openCreateEvent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Create Event
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              section === 'notices'
                ? 'Search notices by title, course code, or keyword...'
                : 'Search events by title, venue, or organizer...'
            }
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
          />
        </div>

        {/* Category filter buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(section === 'notices'
            ? ['All', 'Academic', 'Exam', 'General']
            : ['All', 'Technical', 'Workshop', 'Academic', 'Cultural']
          ).map((cat) => {
            const active = (section === 'notices' ? noticeCategory : eventCategory) === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() =>
                  section === 'notices' ? setNoticeCategory(cat) : setEventCategory(cat)
                }
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F2942] text-white border-[#0F2942]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {isAdmin && (
          <select
            aria-label="Filter by target audience"
            value={audienceFilter}
            onChange={(e) => setAudienceFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
          >
            <option value="All">Audience: All</option>
            <option value="Students">Students Only</option>
            <option value="Faculty">Faculty Only</option>
          </select>
        )}
      </div>

      {/* Notices Feed */}
      {section === 'notices' && (
        <div className="space-y-3">
          {visibleNotices.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notices found"
              description="No campus circulars match your current search or category filters."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setNoticeCategory('All');
                setAudienceFilter('All');
              }}
            />
          ) : (
            visibleNotices.map((notice) => {
              const canEdit = isAdmin || (isFaculty && notice.authorId === currentUser.id);
              return (
                <article
                  key={notice.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        {notice.pinned && (
                          <span className="inline-flex items-center gap-1 font-medium text-[#1D4E89]">
                            <Pin className="w-3 h-3" /> Pinned
                          </span>
                        )}
                        {notice.pinned && <span aria-hidden="true">·</span>}
                        <span className="font-medium text-slate-700">{notice.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>Audience: {notice.audience}</span>
                        {notice.courseCode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[#1D4E89]">{notice.courseCode}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatShortDate(notice.publishedAt)}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-slate-900 leading-snug">
                        {notice.title}
                      </h3>
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-1 shrink-0">
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => togglePinNotice(notice.id)}
                            title={notice.pinned ? 'Unpin notice' : 'Pin notice'}
                            className={`p-1.5 rounded-md border transition-colors ${
                              notice.pinned
                                ? 'bg-[#EFF5FA] border-[#C9DCF0] text-[#1D4E89]'
                                : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditNotice(notice)}
                          title="Edit notice"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteNotice(notice.id)}
                          title="Delete notice"
                          className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-[#B42318] hover:bg-[#FEF2F2]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 mt-3 leading-relaxed">{notice.body}</p>

                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
                    Issued by <span className="font-medium text-slate-700">{notice.authorName}</span>{' '}
                    ({notice.authorRole === 'admin' ? 'Administration' : 'Faculty'})
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Events Grid */}
      {section === 'events' && (
        <div>
          {visibleEvents.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No upcoming events match your filter"
              description="Clear your search query or select a different event category."
              actionLabel="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setEventCategory('All');
                setAudienceFilter('All');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {visibleEvents.map((ev) => {
                const isRegistered = ev.registeredUserIds.includes(currentUser.id);
                const isFull = ev.registeredUserIds.length >= ev.capacity;
                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[#1D4E89]">{ev.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>Audience: {ev.audience}</span>
                        </div>
                        {isAdmin && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditEvent(ev)}
                              title="Edit event"
                              className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteEvent(ev.id)}
                              title="Delete event"
                              className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-[#B42318] hover:bg-[#FEF2F2]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <h3 className="text-base font-semibold text-slate-900 mt-1.5 leading-snug">
                        {ev.title}
                      </h3>
                      <p className="text-sm text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                        {ev.description}
                      </p>

                      <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                        <div className="flex items-center gap-2 font-mono tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatShortDate(ev.date)}</span>
                          <span aria-hidden="true">·</span>
                          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{ev.time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{ev.venue}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>
                            {ev.organizer} ·{' '}
                            <span className="font-mono tabular-nums">
                              {ev.registeredUserIds.length}/{ev.capacity} registered
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setDetailEvent(ev)}
                        className="text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
                      >
                        View details
                      </button>

                      {!isAdmin ? (
                        <button
                          type="button"
                          disabled={!isRegistered && isFull}
                          onClick={() => toggleEventRegistration(ev.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                            isRegistered
                              ? 'bg-[#ECF7F1] text-[#1F6E4A] border-[#C3E4D2] hover:bg-[#DFF2E7]'
                              : isFull
                                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                : 'bg-[#1D4E89] text-white border-[#1D4E89] hover:bg-[#163B68]'
                          }`}
                        >
                          {isRegistered && <Check className="w-3.5 h-3.5" />}
                          {isRegistered ? 'Registered' : isFull ? 'Capacity Full' : 'Register'}
                        </button>
                      ) : (
                        <StatusTag
                          label={`${ev.registeredUserIds.length} attendees`}
                          tone="neutral"
                        />
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Notice Modal */}
      <Modal
        open={noticeModalOpen}
        onClose={() => setNoticeModalOpen(false)}
        title={editingNotice ? 'Edit Notice' : 'Publish Campus Notice'}
        subtitle={
          isFaculty
            ? 'Publish a course announcement or general departmental notice'
            : 'Publish an official institutional notice to selected audiences'
        }
      >
        <form onSubmit={handleSaveNotice} className="space-y-4">
          {noticeError && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
              {noticeError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Notice Title</label>
            <input
              type="text"
              value={nTitle}
              onChange={(e) => setNTitle(e.target.value)}
              placeholder="e.g., CS301 Practical Submission Guidelines"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Category</label>
              <select
                value={nCategory}
                onChange={(e) => setNCategory(e.target.value as NoticeCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="Academic">Academic</option>
                <option value="Exam">Exam</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Target Audience
              </label>
              <select
                value={nAudience}
                onChange={(e) => setNAudience(e.target.value as TargetAudience)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="All">All Campus</option>
                <option value="Students">Students</option>
                {isAdmin && <option value="Faculty">Faculty</option>}
              </select>
            </div>
          </div>

          {isFaculty && facultyCourses.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Related Course (Optional)
              </label>
              <select
                value={nCourseCode}
                onChange={(e) => setNCourseCode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="">General / No specific course</option>
                {facultyCourses.map((c) => (
                  <option key={c.id} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Notice Body</label>
            <textarea
              rows={4}
              value={nBody}
              onChange={(e) => setNBody(e.target.value)}
              placeholder="Write clear instructions, deadlines, and contact information..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>

          {isAdmin && (
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={nPinned}
                onChange={(e) => setNPinned(e.target.checked)}
                className="rounded border-slate-300 text-[#1D4E89] focus:ring-[#1D4E89]"
              />
              Pin this notice to the top of the campus feed
            </label>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoticeModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
            >
              {editingNotice ? 'Save Changes' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create / Edit Event Modal (Admin) */}
      <Modal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title={editingEvent ? 'Edit Campus Event' : 'Create Campus Event'}
        subtitle="Schedule an upcoming lecture, technical symposium, workshop, or campus gathering"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          {eventError && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
              {eventError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Event Title</label>
            <input
              type="text"
              value={eTitle}
              onChange={(e) => setETitle(e.target.value)}
              placeholder="e.g., Robotics & Control Systems Colloquium"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Category</label>
              <select
                value={eCategory}
                onChange={(e) => setECategory(e.target.value as EventCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="Technical">Technical</option>
                <option value="Workshop">Workshop</option>
                <option value="Academic">Academic</option>
                <option value="Cultural">Cultural</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Audience</label>
              <select
                value={eAudience}
                onChange={(e) => setEAudience(e.target.value as TargetAudience)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="All">All Campus</option>
                <option value="Students">Students</option>
                <option value="Faculty">Faculty</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Capacity</label>
              <input
                type="number"
                value={eCapacity}
                onChange={(e) => setECapacity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Date</label>
              <input
                type="date"
                min={getTodayIso()}
                value={eDate}
                onChange={(e) => setEDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Time</label>
              <input
                type="text"
                value={eTime}
                onChange={(e) => setETime(e.target.value)}
                placeholder="e.g., 02:00 PM – 04:30 PM"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Venue</label>
              <input
                type="text"
                value={eVenue}
                onChange={(e) => setEVenue(e.target.value)}
                placeholder="e.g., Seminar Hall 2, Block A"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Organizer</label>
              <input
                type="text"
                value={eOrganizer}
                onChange={(e) => setEOrganizer(e.target.value)}
                placeholder="Department or Club name"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              value={eDescription}
              onChange={(e) => setEDescription(e.target.value)}
              placeholder="Outline key agenda, speaker info, or prerequisites..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEventModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
            >
              {editingEvent ? 'Save Event' : 'Publish Event'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Event Details Modal */}
      <Modal
        open={Boolean(detailEvent)}
        onClose={() => setDetailEvent(null)}
        title={detailEvent?.title ?? ''}
        subtitle={detailEvent ? `${detailEvent.category} · ${detailEvent.organizer}` : undefined}
      >
        {detailEvent && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">{detailEvent.description}</p>
            <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Date & Time</span>
                <span className="font-mono tabular-nums font-medium">
                  {formatShortDate(detailEvent.date)} · {detailEvent.time}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Venue</span>
                <span className="font-medium text-right">{detailEvent.venue}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Target Audience</span>
                <span className="font-medium">{detailEvent.audience}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Registration</span>
                <span className="font-mono tabular-nums font-medium">
                  {detailEvent.registeredUserIds.length} / {detailEvent.capacity} seats filled
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDetailEvent(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Close
              </button>
              {!isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    toggleEventRegistration(detailEvent.id);
                    setDetailEvent(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
                >
                  {detailEvent.registeredUserIds.includes(currentUser.id)
                    ? 'Cancel Registration'
                    : 'Register Now'}
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
