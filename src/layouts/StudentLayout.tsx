import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { StudentSidebar } from '../components/common/StudentSidebar';
import { DashboardHeader } from '../components/common/DashboardHeader';

export const StudentLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div
      data-portal="student"
      className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors"
    >
      <div className="flex flex-1 min-h-screen lg:min-h-0 lg:h-full relative overflow-x-hidden lg:overflow-x-visible">
        <StudentSidebar mobileOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0 w-full lg:h-full lg:overflow-y-auto">
          <DashboardHeader onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
          <main className="flex-1 p-3.5 sm:p-5 lg:p-8 w-full max-w-full min-w-0 overflow-x-hidden lg:overflow-x-visible">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
