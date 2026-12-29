import React, { createContext, useContext, useMemo } from 'react';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { ADMIN_NAV } from '../../pages/admin/adminNav';

const AdminFrameContext = createContext(null);

/** Drawer state of the surrounding AdminFrame (null outside admin). Navbar uses it for its menu button. */
export function useAdminFrame() {
  return useContext(AdminFrameContext);
}

/**
 * Wraps an operator listing / detail page for admin viewing: admin sidebar on the left,
 * the page (with its own Navbar) scrolling on the right.
 */
export function AdminFrame({ children, session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const value = useMemo(
    () => ({ isDrawerOpen, toggle: () => setIsDrawerOpen((v) => !v) }),
    [isDrawerOpen, setIsDrawerOpen]
  );

  return (
    <AdminFrameContext.Provider value={value}>
      <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
        <OperatorNavDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          navItems={ADMIN_NAV}
        />
        <div className="flex-1 min-w-0 h-screen overflow-y-auto">
          {/* ProtectedRoute gives the session to this frame; hand it on to the page. */}
          {React.isValidElement(children) ? React.cloneElement(children, { session }) : children}
        </div>
      </div>
    </AdminFrameContext.Provider>
  );
}
