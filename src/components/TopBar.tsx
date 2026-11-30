import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  CheckCheck,
  UserCheck,
} from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { PageId, UserRole } from '../types/campus';
import { StatusTag, StatusTone } from './StatusTag';

const PAGE_TITLES: Record<PageId, Record<UserRole, string>> = {
  dashboard: {
    student: 'Student Dashboard',
    faculty: 'Faculty Dashboard',
    admin: 'Administration Overview',
  },
  academics: {
    student: 'Attendance & Results',
    faculty: 'Attendance & Assessment Marks',
    admin: 'Academic Oversight',
  },
  notices: {
    student: 'Notices & Campus Events',
    faculty: 'Notices & Campus Events',
    admin: 'Notices & Events Manager',
  },
  complaints: {
    student: 'Complaints & Requests',
    faculty: 'Queries & Complaints',
    admin: 'Complaints Management',
  },
  lostfound: {
    student: 'Lost & Found',
    faculty: 'Lost & Found',
    admin: 'Lost & Found Moderation',
  },
  users: {
    student: 'User Management',
    faculty: 'User Management',
    admin: 'User & Role Management',
  },
};

const ROLE_META: Record<UserRole, { label: string; tone: StatusTone; demoName: string }> = {
  student: { label: 'Student', tone: 'info', demoName: 'Aarav Kulkarni' },
  faculty: { label: 'Faculty', tone: 'success', demoName: 'Dr. Meera Deshmukh' },
  admin: { label: 'Administrator', tone: 'warning', demoName: 'Rajeshwar Nair' },
};

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const {
    currentUser,
    activePage,
    setActivePage,
    userNotifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    switchRole,
    logout,
  } = useCampus();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!currentUser) return null;

  const pageTitle = PAGE_TITLES[activePage][currentUser.role];
  const roleInfo = ROLE_META[currentUser.role];
  const initials = currentUser.name
    .split(' ')
    .filter((p) => !p.endsWith('.'))
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile menu button + Page title + Active role */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
          {pageTitle}
        </h1>
        <div className="hidden sm:block">
          <StatusTag label={roleInfo.label} tone={roleInfo.tone} />
        </div>
      </div>

      {/* Right: Notification Bell & User Profile / Role Switcher */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Notifications dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((o) => !o);
              setProfileOpen(false);
            }}
            aria-label="Notifications"
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          >
            <Bell className="w-[18px] h-[18px]" strokeWidth={1.85} />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded bg-[#B42318] text-white text-[10px] font-semibold font-mono tabular-nums">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Notifications</div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {unreadNotificationCount} unread
                  </div>
                </div>
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4E89] hover:text-[#163B68]"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {userNotifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-slate-500">
                    No notifications for your account yet.
                  </div>
                ) : (
                  userNotifications.map((item) => {
                    const isRead = item.readByUserIds.includes(currentUser.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(item.id);
                          setActivePage(item.linkPage);
                          setNotifOpen(false);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                          isRead ? 'bg-white' : 'bg-[#F3F7FB]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`text-sm leading-snug ${
                              isRead ? 'font-medium text-slate-700' : 'font-semibold text-slate-900'
                            }`}
                          >
                            {item.title}
                          </span>
                          {!isRead && (
                            <span className="text-[11px] font-medium text-[#1D4E89] shrink-0">
                              New
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {item.message}
                        </p>
                        <div className="text-[11px] text-slate-400 mt-1.5 font-mono tabular-nums">
                          {item.createdAt}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile & Role Switcher Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((o) => !o);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <div className="w-7 h-7 rounded bg-[#0F2942] text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="hidden md:block text-left min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate max-w-[140px]">
                {currentUser.name}
              </div>
              <div className="text-[11px] text-slate-500 font-mono truncate max-w-[140px]">
                {currentUser.identifier}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-68 bg-white border border-slate-200 rounded-lg shadow-lg overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
                <div className="text-sm font-semibold text-slate-900">{currentUser.name}</div>
                <div className="text-xs text-slate-500 truncate">{currentUser.email}</div>
                <div className="text-xs text-slate-500 mt-1">
                  {currentUser.department} · <span className="font-mono">{currentUser.identifier}</span>
                </div>
              </div>

              <div className="p-2 border-b border-slate-200">
                <div className="px-2 py-1.5 text-xs font-medium text-slate-500">
                  Switch Demo Role
                </div>
                {(['student', 'faculty', 'admin'] as UserRole[]).map((role) => {
                  const active = currentUser.role === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => {
                        switchRole(role);
                        setProfileOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-md text-left text-xs transition-colors ${
                        active
                          ? 'bg-[#EFF5FA] text-[#1D4E89] font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div>
                        <div>{ROLE_META[role].label}</div>
                        <div className="text-[11px] text-slate-500 font-normal">
                          {ROLE_META[role].demoName}
                        </div>
                      </div>
                      {active && <UserCheck className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="p-2">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium text-[#B42318] hover:bg-[#FEF2F2] transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
