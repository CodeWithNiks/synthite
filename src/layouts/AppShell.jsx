import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/common/BrandMark';
import { Icon } from '../components/common/Icon';
import { StatusBadge } from '../components/common/StatusBadge';
import { authService } from '../services/authService';

const NAV_ITEMS = [
  { to: '/vehicle-entry-operator/home', label: 'Operator Home', icon: 'scale' },
  { to: '/tickets', label: 'Weigh Tickets', icon: 'receipt_long', disabled: true },
  { to: '/vehicles', label: 'Fleet & Tare', icon: 'local_shipping', disabled: true },
  { to: '/reports', label: 'Shift Reports', icon: 'analytics', disabled: true },
];

export function AppShell({ session, children }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    authService.logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col lg:flex-row">
      {/* Desktop Left Navigation Rail (240px fixed) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-rail lg:fixed lg:inset-y-0 lg:left-0 bg-surface-bright border-r border-border-subtle z-30">
        <div className="h-topbar px-4 border-b border-border-subtle flex items-center">
          <BrandMark />
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Primary navigation">
          <div className="px-3 py-1.5 text-label-sm uppercase text-ink-secondary tracking-wider">
            Operations
          </div>
          {NAV_ITEMS.map((item) =>
            item.disabled ? (
              <div
                key={item.label}
                className="flex items-center justify-between px-3 py-2 rounded text-body-sm text-ink-secondary/50 cursor-not-allowed"
              >
                <span className="flex items-center gap-2.5">
                  <Icon name={item.icon} size={18} />
                  {item.label}
                </span>
                <span className="font-mono text-mono-sm">SOON</span>
              </div>
            ) : (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded text-label-lg transition-colors duration-state ease-state ${
                    isActive
                      ? 'bg-secondary-container text-secondary-container-foreground border border-secondary/20'
                      : 'text-ink-secondary hover:bg-surface-low hover:text-ink-primary'
                  }`
                }
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="p-3 border-t border-border-subtle bg-surface-low/60">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="min-w-0">
              <div className="text-label-lg text-ink-primary truncate">
                {session?.operatorName || 'Operator'}
              </div>
              <div className="font-mono text-mono-sm text-ink-secondary truncate">
                {session?.operatorId || 'UWS-1042'} · {session?.shiftId || 'SHIFT-A'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full uws-btn-secondary py-1.5 text-body-sm"
          >
            <Icon name="logout" size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-rail flex flex-col min-h-screen">
        {/* Top Scope Bar (56px fixed) */}
        <header className="sticky top-0 z-20 h-topbar bg-surface-bright border-b border-border-subtle px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandMark compact />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Icon name="factory" size={18} className="text-primary shrink-0" />
              <span className="text-title-md text-ink-primary truncate">
                {session?.plantName || 'TastePark Plant'}
              </span>
              <StatusBadge variant="info" mono className="hidden sm:inline-flex">
                {session?.terminalId || 'KAD-01-WB01'}
              </StatusBadge>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <StatusBadge variant="teal" mono>
              <span className="w-1.5 h-1.5 rounded-pill bg-tertiary" />
              LOCAL NODE
            </StatusBadge>
            <button
              type="button"
              onClick={handleLogout}
              className="lg:hidden uws-btn-secondary px-2.5 py-1.5 text-body-sm"
              aria-label="Sign out"
            >
              <Icon name="logout" size={16} />
            </button>
          </div>
        </header>

        {/* Fluid 12-column Content Area (1440px max width) */}
        <main className="flex-1 min-w-0 p-4 lg:p-6 pb-20 lg:pb-6">
          <div className="max-w-content mx-auto grid grid-cols-12 gap-4 lg:gap-6">
            {children}
          </div>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="lg:hidden fixed bottom-0 inset-x-0 h-14 bg-surface-bright border-t border-border-subtle flex items-center justify-around z-20"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={item.disabled}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 text-label-sm ${
                item.disabled ? 'text-ink-secondary/40' : 'text-primary font-semibold'
              }`}
            >
              <Icon name={item.icon} size={20} />
              <span>{item.label.split(' ')[0]}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
