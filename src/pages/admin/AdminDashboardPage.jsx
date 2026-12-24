import React from 'react';
import { Navbar } from '../../components/common/Navbar';
import { UnderDevelopment } from '../../components/common/UnderDevelopment';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { ADMIN_NAV } from './adminNav';

export function AdminDashboardPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={ADMIN_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6 flex flex-col">
          <div className="max-w-content w-full mx-auto flex-1 flex flex-col">
            <UnderDevelopment title="Dashboard" />
          </div>
        </main>
      </div>
    </div>
  );
}
