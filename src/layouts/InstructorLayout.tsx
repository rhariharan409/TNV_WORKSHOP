import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { InstructorSidebar } from '../components/common/InstructorSidebar';
import { DashboardHeader } from '../components/common/DashboardHeader';

export const InstructorLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div
      data-portal="instructor"
      className="min-h-screen md:h-screen md:overflow-hidden flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors"
    >
      <div className="flex flex-1 min-h-screen md:min-h-0 md:h-full relative overflow-x-hidden md:overflow-x-visible">
        <InstructorSidebar mobileOpen={sidebarOpen} onCloseMobile={() => setSidebarOpen(false)} />
        <div className="flex-1 flex flex-col min-w-0 w-full md:h-full md:overflow-y-auto">
          <DashboardHeader onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
          <main className="flex-1 p-3.5 sm:p-5 lg:p-8 w-full max-w-full">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
