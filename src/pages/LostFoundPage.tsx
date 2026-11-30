import React, { useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { LostFoundCategory, LostFoundItem, LostFoundType } from '../types/campus';
import { formatShortDate, getTodayIso } from '../services/campusService';
import { getLostFoundTone, StatusTag } from '../components/StatusTag';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

const LF_CATEGORIES: LostFoundCategory[] = [
  'Electronics',
  'ID & Documents',
  'Books & Notes',
  'Keys & Accessories',
  'Other',
];

export function LostFoundPage() {
  const {
    currentUser,
    lostFoundItems,
    createLostFoundItem,
    claimLostFoundItem,
    resolveLostFoundItem,
    deleteLostFoundItem,
  } = useCampus();

  const [tab, setTab] = useState<'All' | 'Lost' | 'Found' | 'Resolved'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Post item modal
  const [postOpen, setPostOpen] = useState(false);
  const [pType, setPType] = useState<LostFoundType>('Lost');
  const [pTitle, setPTitle] = useState('');
  const [pCategory, setPCategory] = useState<LostFoundCategory>('Electronics');
  const [pLocation, setPLocation] = useState('');
  const [pDate, setPDate] = useState(getTodayIso());
  const [pDescription, setPDescription] = useState('');
  const [pEmail, setPEmail] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [postError, setPostError] = useState<string | null>(null);

  // Claim / Contact modal
  const [claimItem, setClaimItem] = useState<LostFoundItem | null>(null);
  const [claimMessage, setClaimMessage] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);

  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';

  const filteredItems = lostFoundItems.filter((item) => {
    const tabMatch =
      tab === 'All'
        ? true
        : tab === 'Resolved'
          ? item.status === 'Resolved'
          : item.type === tab && item.status !== 'Resolved';
    const catMatch = categoryFilter === 'All' || item.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const searchMatch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q);
    return tabMatch && catMatch && searchMatch;
  });

  const openPostModal = () => {
    setPType('Lost');
    setPTitle('');
    setPCategory('Electronics');
    setPLocation('');
    setPDate(getTodayIso());
    setPDescription('');
    setPEmail(currentUser.email);
    setPPhone('');
    setPostError(null);
    setPostOpen(true);
  };

  const handlePostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPostError(null);
    if (pTitle.trim().length < 4) {
      setPostError('Please provide an item name (at least 4 characters).');
      return;
    }
    if (pLocation.trim().length < 3) {
      setPostError('Specify the campus location where the item was lost or found.');
      return;
    }
    if (pDescription.trim().length < 10) {
      setPostError('Provide identifying details (at least 10 characters).');
      return;
    }
    if (!pEmail.trim() || !pEmail.includes('@')) {
      setPostError('Provide a valid contact email.');
      return;
    }
    createLostFoundItem({
      title: pTitle,
      description: pDescription,
      type: pType,
      category: pCategory,
      location: pLocation,
      dateReported: pDate || getTodayIso(),
      contactEmail: pEmail.trim(),
      contactPhone: pPhone.trim() || undefined,
    });
    setPostOpen(false);
  };

  const openClaimModal = (item: LostFoundItem) => {
    setClaimItem(item);
    setClaimMessage('');
    setClaimError(null);
  };

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimItem) return;
    if (claimMessage.trim().length < 8) {
      setClaimError('Please include identifying details or handover instructions (min 8 chars).');
      return;
    }
    claimLostFoundItem(claimItem.id, claimMessage);
    setClaimItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Top Tabs & Post Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg w-fit">
          {(['All', 'Lost', 'Found', 'Resolved'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={openPostModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap w-fit"
        >
          <Plus className="w-4 h-4" />
          Post Item
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items by name, location, or description..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
          />
        </div>
        <select
          aria-label="Filter by item category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
        >
          <option value="All">All Categories</option>
          {LF_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Listings Grid */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No lost or found listings match"
          description="Try clearing your search or switching status filters, or post a new campus listing."
          actionLabel="Post an Item"
          onAction={openPostModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const isPoster = item.postedById === currentUser.id;
            const canResolve = (isPoster || isAdmin) && item.status !== 'Resolved';
            const statusLabel =
              item.status === 'Open' ? item.type : `${item.type} · ${item.status}`;

            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-500">
                      <span>{item.category}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums">
                        {formatShortDate(item.dateReported)}
                      </span>
                    </div>
                    <StatusTag
                      label={statusLabel}
                      tone={getLostFoundTone(item.status, item.type)}
                    />
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mt-2 leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="mt-3.5 space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{item.location}</span>
                    </div>
                    <div className="text-slate-500">
                      Posted by <span className="font-medium text-slate-700">{item.postedByName}</span>
                    </div>
                  </div>

                  {item.claimNote && (
                    <div className="mt-3 p-3 rounded-md bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">
                        Update ({item.claimedByName}):{' '}
                      </span>
                      {item.claimNote}
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {item.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => openClaimModal(item)}
                        className="px-3 py-1.5 text-xs font-medium text-[#1D4E89] bg-[#EFF5FA] hover:bg-[#E1EDF8] border border-[#C9DCF0] rounded-md transition-colors whitespace-nowrap"
                      >
                        {item.type === 'Found' ? 'Contact & Claim' : 'Report Found / Contact'}
                      </button>
                    )}
                    {canResolve && (
                      <button
                        type="button"
                        onClick={() => resolveLostFoundItem(item.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1F6E4A] bg-[#ECF7F1] hover:bg-[#DEF2E7] border border-[#C3E4D2] rounded-md transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Resolved
                      </button>
                    )}
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => deleteLostFoundItem(item.id)}
                      title="Remove listing"
                      className="p-1.5 rounded border border-slate-200 text-slate-500 hover:text-[#B42318] hover:bg-[#FEF2F2]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Post Item Modal */}
      <Modal
        open={postOpen}
        onClose={() => setPostOpen(false)}
        title="Post Lost or Found Item"
        subtitle="Listings are visible to students, faculty, and campus security staff"
      >
        <form onSubmit={handlePostSubmit} className="space-y-4">
          {postError && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
              {postError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Listing Type</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Lost', 'Found'] as LostFoundType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPType(t)}
                  className={`py-2 text-sm font-medium rounded-md border transition-colors ${
                    pType === t
                      ? 'bg-[#0F2942] text-white border-[#0F2942]'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  I {t} an Item
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Item Name</label>
              <input
                type="text"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                placeholder="e.g., Blue Stainless Steel Water Bottle"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Category</label>
              <select
                value={pCategory}
                onChange={(e) => setPCategory(e.target.value as LostFoundCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                {LF_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Campus Location
              </label>
              <input
                type="text"
                value={pLocation}
                onChange={(e) => setPLocation(e.target.value)}
                placeholder="e.g., Lecture Hall 105 / Library"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Date</label>
              <input
                type="date"
                value={pDate}
                onChange={(e) => setPDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={3}
              value={pDescription}
              onChange={(e) => setPDescription(e.target.value)}
              placeholder="Color, brand, distinguishing marks, or where it was deposited..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Contact Email
              </label>
              <input
                type="email"
                value={pEmail}
                onChange={(e) => setPEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Phone / Cabin Ext. (Optional)
              </label>
              <input
                type="text"
                value={pPhone}
                onChange={(e) => setPPhone(e.target.value)}
                placeholder="Optional contact number"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPostOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
            >
              Publish Listing
            </button>
          </div>
        </form>
      </Modal>

      {/* Contact / Claim Workflow Modal */}
      <Modal
        open={Boolean(claimItem)}
        onClose={() => setClaimItem(null)}
        title={claimItem?.type === 'Found' ? 'Contact & Claim Item' : 'Report Found / Contact Poster'}
        subtitle={claimItem?.title}
      >
        {claimItem && (
          <form onSubmit={handleClaimSubmit} className="space-y-4">
            <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs text-slate-700">
              <div className="font-semibold text-slate-900">Poster Contact Information</div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {claimItem.postedByName} ({claimItem.contactEmail})
                </span>
              </div>
              {claimItem.contactPhone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{claimItem.contactPhone}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>Location: {claimItem.location}</span>
              </div>
            </div>

            {claimError && (
              <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
                {claimError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Verification / Handover Note
              </label>
              <textarea
                rows={3}
                value={claimMessage}
                onChange={(e) => setClaimMessage(e.target.value)}
                placeholder="Describe an identifying feature or mention where/when you can meet on campus..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setClaimItem(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
              >
                Send Claim Inquiry
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
