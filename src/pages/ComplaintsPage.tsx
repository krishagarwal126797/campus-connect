import React, { useState } from 'react';
import {
  MessageSquareWarning,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from '../types/campus';
import { formatShortDate } from '../services/campusService';
import { getComplaintStatusTone, StatusTag } from '../components/StatusTag';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

const CATEGORIES: ComplaintCategory[] = [
  'Academic',
  'Hostel',
  'IT & Network',
  'Infrastructure',
  'Library',
  'Administration',
];

const STATUSES: ComplaintStatus[] = [
  'Submitted',
  'In Review',
  'In Progress',
  'Resolved',
  'Closed',
];

export function ComplaintsPage() {
  const { currentUser, users, complaints, createComplaint, updateComplaint } = useCampus();

  const [facultyTab, setFacultyTab] = useState<'assigned' | 'submitted'>('assigned');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // New complaint modal
  const [createOpen, setCreateOpen] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cCategory, setCCategory] = useState<ComplaintCategory>('IT & Network');
  const [cPriority, setCPriority] = useState<ComplaintPriority>('Medium');
  const [cDescription, setCDescription] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Manage / Update modal (Admin or Faculty assigned)
  const [selectedTicket, setSelectedTicket] = useState<Complaint | null>(null);
  const [mStatus, setMStatus] = useState<ComplaintStatus>('In Review');
  const [mAssignedToId, setMAssignedToId] = useState<string>('');
  const [mCategory, setMCategory] = useState<ComplaintCategory>('Academic');
  const [mNote, setMNote] = useState('');

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';
  const isFaculty = currentUser.role === 'faculty';
  const handlers = users.filter(
    (u) => (u.role === 'faculty' || u.role === 'admin') && u.status === 'Active'
  );

  // Base scoped list by role
  const scopedComplaints = complaints.filter((c) => {
    if (isAdmin) return true;
    if (isFaculty) {
      return facultyTab === 'assigned'
        ? c.assignedToId === currentUser.id
        : c.submittedById === currentUser.id;
    }
    return c.submittedById === currentUser.id;
  });

  const filteredComplaints = scopedComplaints.filter((c) => {
    const statusMatch = statusFilter === 'All' || c.status === statusFilter;
    const catMatch = categoryFilter === 'All' || c.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const searchMatch =
      !q ||
      c.ticketNumber.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      c.submittedByName.toLowerCase().includes(q);
    return statusMatch && catMatch && searchMatch;
  });

  const openCreateModal = () => {
    setCTitle('');
    setCCategory('IT & Network');
    setCPriority('Medium');
    setCDescription('');
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    if (cTitle.trim().length < 6) {
      setCreateError('Please enter a concise subject (at least 6 characters).');
      return;
    }
    if (cDescription.trim().length < 15) {
      setCreateError('Please describe the issue in detail (at least 15 characters).');
      return;
    }
    createComplaint({
      title: cTitle,
      category: cCategory,
      priority: cPriority,
      description: cDescription,
    });
    setCreateOpen(false);
    if (isFaculty) setFacultyTab('submitted');
  };

  const openManageModal = (cmp: Complaint) => {
    setSelectedTicket(cmp);
    setMStatus(cmp.status);
    setMAssignedToId(cmp.assignedToId ?? '');
    setMCategory(cmp.category);
    setMNote(cmp.resolutionNote ?? '');
  };

  const handleManageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    const assignedHandler = handlers.find((h) => h.id === mAssignedToId);
    updateComplaint(selectedTicket.id, {
      status: mStatus,
      category: isAdmin ? mCategory : selectedTicket.category,
      assignedToId: isAdmin ? assignedHandler?.id || undefined : selectedTicket.assignedToId,
      assignedToName: isAdmin ? assignedHandler?.name || undefined : selectedTicket.assignedToName,
      resolutionNote: mNote.trim() || undefined,
    });
    setSelectedTicket(null);
  };

  const openCount = scopedComplaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'In Review' || c.status === 'In Progress'
  ).length;
  const resolvedCount = scopedComplaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Closed'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {isFaculty ? (
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setFacultyTab('assigned')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                facultyTab === 'assigned'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Assigned to Me ({complaints.filter((c) => c.assignedToId === currentUser.id).length})
            </button>
            <button
              type="button"
              onClick={() => setFacultyTab('submitted')}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                facultyTab === 'submitted'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Submissions ({complaints.filter((c) => c.submittedById === currentUser.id).length})
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
            <span>Total: {scopedComplaints.length}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#9A5B06] font-medium">Active: {openCount}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#1F6E4A] font-medium">Resolved/Closed: {resolvedCount}</span>
          </div>
        )}

        {!isAdmin && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap w-fit"
          >
            <Plus className="w-4 h-4" />
            Submit Complaint
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by ticket number, subject, or requester..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Complaints List */}
      {filteredComplaints.length === 0 ? (
        <EmptyState
          icon={MessageSquareWarning}
          title="No complaints found"
          description={
            scopedComplaints.length === 0
              ? 'No complaints have been recorded in this view yet.'
              : 'Try adjusting your search query, status, or category filter.'
          }
          actionLabel={!isAdmin ? 'Submit Complaint' : 'Reset Filters'}
          onAction={
            !isAdmin
              ? openCreateModal
              : () => {
                  setSearchQuery('');
                  setStatusFilter('All');
                  setCategoryFilter('All');
                }
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredComplaints.map((cmp) => {
            const canManage = isAdmin || (isFaculty && cmp.assignedToId === currentUser.id);
            const priorityClass =
              cmp.priority === 'High'
                ? 'text-[#B42318] font-medium'
                : cmp.priority === 'Medium'
                  ? 'text-[#9A5B06] font-medium'
                  : 'text-slate-600';

            return (
              <article
                key={cmp.id}
                className="bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700">
                        {cmp.ticketNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{cmp.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={priorityClass}>{cmp.priority} Priority</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Filed {formatShortDate(cmp.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mt-1.5 leading-snug">
                      {cmp.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <StatusTag label={cmp.status} tone={getComplaintStatusTone(cmp.status)} />
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openManageModal(cmp)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4E89] bg-[#EFF5FA] hover:bg-[#E1EDF8] border border-[#C9DCF0] rounded-md transition-colors whitespace-nowrap"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        Update
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">{cmp.description}</p>

                {cmp.resolutionNote && (
                  <div className="mt-3 p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <span className="font-semibold text-slate-900">Resolution Remark: </span>
                    {cmp.resolutionNote}
                  </div>
                )}

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div>
                    Submitted by{' '}
                    <span className="font-medium text-slate-700">{cmp.submittedByName}</span>
                  </div>
                  <div>
                    Assigned handler:{' '}
                    <span className="font-medium text-slate-700">
                      {cmp.assignedToName ?? 'Unassigned'}
                    </span>
                    <span className="mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      Updated {formatShortDate(cmp.updatedAt)}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Submit Complaint Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit a New Complaint or Request"
        subtitle="Provide clear location and details so the relevant campus office can respond promptly"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {createError && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
              {createError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Category</label>
              <select
                value={cCategory}
                onChange={(e) => setCCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Priority</label>
              <select
                value={cPriority}
                onChange={(e) => setCPriority(e.target.value as ComplaintPriority)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Subject / Title
            </label>
            <input
              type="text"
              value={cTitle}
              onChange={(e) => setCTitle(e.target.value)}
              placeholder="e.g., Air conditioning not working in Seminar Hall 1"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={4}
              value={cDescription}
              onChange={(e) => setCDescription(e.target.value)}
              placeholder="Include room number, course code, dates, or other helpful context..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin / Faculty Manage Ticket Modal */}
      <Modal
        open={Boolean(selectedTicket)}
        onClose={() => setSelectedTicket(null)}
        title={selectedTicket ? `Manage Ticket ${selectedTicket.ticketNumber}` : ''}
        subtitle={selectedTicket?.title}
      >
        {selectedTicket && (
          <form onSubmit={handleManageSubmit} className="space-y-4">
            <div className="p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
              <div className="font-medium text-slate-800 mb-1">
                Submitted by {selectedTicket.submittedByName} ({selectedTicket.submittedByRole})
              </div>
              {selectedTicket.description}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Status</label>
                <select
                  value={mStatus}
                  onChange={(e) => setMStatus(e.target.value as ComplaintStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {isAdmin && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={mCategory}
                    onChange={(e) => setMCategory(e.target.value as ComplaintCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {isAdmin && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Assign Handler (Faculty / Staff)
                </label>
                <select
                  value={mAssignedToId}
                  onChange={(e) => setMAssignedToId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
                >
                  <option value="">Unassigned</option>
                  {handlers.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.role === 'admin' ? 'Admin' : 'Faculty'} · {h.department})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Official Remark / Resolution Note
              </label>
              <textarea
                rows={3}
                value={mNote}
                onChange={(e) => setMNote(e.target.value)}
                placeholder="Record action taken or instructions for the requester..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedTicket(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
              >
                Save Update
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
