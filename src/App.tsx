import React, { useState } from 'react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Toast } from './components/Toast';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { AcademicsPage } from './pages/AcademicsPage';
import { NoticesEventsPage } from './pages/NoticesEventsPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { LostFoundPage } from './pages/LostFoundPage';
import { UsersPage } from './pages/UsersPage';

function PortalShell() {
  const { currentUser, activePage, toast, dismissToast } = useCampus();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!currentUser) {
    return (
      <>
        <LoginPage />
        <Toast toast={toast} onDismiss={dismissToast} />
      </>
    );
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'academics':
        return <AcademicsPage />;
      case 'notices':
        return <NoticesEventsPage />;
      case 'complaints':
        return <ComplaintsPage />;
      case 'lostfound':
        return <LostFoundPage />;
      case 'users':
        return <UsersPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1360px] w-full mx-auto">
          {renderPage()}
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/80 text-xs text-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 max-w-[1360px] w-full mx-auto">
          <span>CampusConnect · Alderbrook Institute of Engineering</span>
          <span>Academic Year 2026–27</span>
        </footer>
      </div>

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <CampusProvider>
      <PortalShell />
    </CampusProvider>
  );
}
