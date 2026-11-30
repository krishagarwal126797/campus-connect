import React from 'react';
import {
  LayoutDashboard,
  GraduationCap,
  Bell,
  MessageSquareWarning,
  Search,
  Users,
  X,
  Building2,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { PageId, UserRole } from '../types/campus';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    roles: ['student', 'faculty', 'admin'],
  },
  {
    id: 'academics',
    label: 'Attendance & Results',
    icon: GraduationCap,
    roles: ['student', 'faculty', 'admin'],
  },
  {
    id: 'notices',
    label: 'Notices & Events',
    icon: Bell,
    roles: ['student', 'faculty', 'admin'],
  },
  {
    id: 'complaints',
    label: 'Complaints',
    icon: MessageSquareWarning,
    roles: ['student', 'faculty', 'admin'],
  },
  {
    id: 'lostfound',
    label: 'Lost & Found',
    icon: Search,
    roles: ['student', 'faculty', 'admin'],
  },
  {
    id: 'users',
    label: 'User & Role Management',
    icon: Users,
    roles: ['admin'],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { currentUser, activePage, setActivePage, complaints } = useCampus();
  if (!currentUser) return null;

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role));

  // Subtle contextual counts strictly for operational items
  const openComplaintsCount =
    currentUser.role === 'admin'
      ? complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed').length
      : currentUser.role === 'faculty'
        ? complaints.filter(
            (c) =>
              c.assignedToId === currentUser.id &&
              c.status !== 'Resolved' &&
              c.status !== 'Closed'
          ).length
        : 0;

  const getRoleAwareLabel = (item: NavItem) => {
    if (item.id === 'academics' && currentUser.role === 'admin') return 'Academic Oversight';
    if (item.id === 'complaints' && currentUser.role === 'faculty') return 'Queries & Complaints';
    if (item.id === 'complaints' && currentUser.role === 'admin') return 'Complaints Desk';
    return item.label;
  };

  const handleSelect = (id: PageId) => {
    setActivePage(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile overlay backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0F2942] text-slate-100 flex flex-col border-r border-[#1A3957] transition-transform duration-200 ease-out lg:static lg:translate-x-0 shrink-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary Navigation"
      >
        {/* Brand header */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#1A3957]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-[#1D4E89] border border-[#2D62A3] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-white" strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-white truncate">
                CampusConnect
              </div>
              <div className="text-[11px] text-slate-300/80 truncate">
                Alderbrook Engineering
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-slate-300 hover:text-white hover:bg-[#163654] rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            const label = getRoleAwareLabel(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-sm font-medium transition-colors text-left ${
                  active
                    ? 'bg-[#1B4268] text-white'
                    : 'text-slate-300 hover:bg-[#163654] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`}
                    strokeWidth={1.85}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {item.id === 'complaints' && openComplaintsCount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded bg-[#0A1D30] text-slate-200 border border-[#244B70]">
                    {openComplaintsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet academic term footer */}
        <div className="px-5 py-4 border-t border-[#1A3957] text-xs text-slate-300/80">
          <div className="font-medium text-slate-200">Autumn Term 2026</div>
          <div className="mt-0.5 text-[11px] text-slate-400 truncate">
            {currentUser.department}
          </div>
        </div>
      </aside>
    </>
  );
}
