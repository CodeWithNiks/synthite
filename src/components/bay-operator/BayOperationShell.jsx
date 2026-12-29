import React from 'react';
import { Navbar } from '../common/Navbar';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { BAY_OPS_NAV } from '../../pages/bay-ops/bayOpsNav';
import { ADMIN_NAV } from '../../pages/admin/adminNav';

/**
 * Page frame for the bay operation (weighment) records pages.
 * Micro-weighment operator: plain navbar. Bay operator: navbar + bay operator sidebar.
 */
export function BayOperationShell({ isBayOps, admin = false, session, children }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();

  if (!isBayOps) {
    return (
      <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
        <Navbar session={session} />
        {children}
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={admin ? ADMIN_NAV : BAY_OPS_NAV}
      />
      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />
        <div className="flex-1 overflow-y-auto flex flex-col">{children}</div>
      </div>
    </div>
  );
}
