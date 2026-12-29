import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { Icon } from './Icon';
import { NotificationsMenu } from './NotificationsMenu';
import { ThemeToggleButton } from './ThemeToggleButton';
import { useToast } from './Toast';
import { authService } from '../../services/authService';
import { getBayDisplay, getSessionBayId } from '../../utils/bayDisplay';
import { useAdminFrame } from '../admin/AdminFrame';

export function Navbar({ session, isDrawerOpen, onToggleDrawer, showWeighbridgeId = false }) {
  // Inside an AdminFrame (admin viewing an operator page) the menu button drives the admin sidebar.
  const adminFrame = useAdminFrame();
  if (!onToggleDrawer && adminFrame) {
    isDrawerOpen = adminFrame.isDrawerOpen;
    onToggleDrawer = adminFrame.toggle;
  }
  const navigate = useNavigate();
  // Bay operators see their assigned bay in the navbar.
  const assignedBay = getBayDisplay(getSessionBayId(session));
  const { showToast } = useToast();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);

  // Mobile: close the floating menu on outside click.
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const handleMouseDown = (e) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) setMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [mobileMenuOpen]);

  // Close the floating profile panel on outside click.
  useEffect(() => {
    if (!profileOpen) return undefined;
    const handleMouseDown = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    return () => document.removeEventListener('mousedown', handleMouseDown);
  }, [profileOpen]);

  useEffect(() => {
    if (!confirmLogoutOpen && !profileOpen && !mobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmLogoutOpen(false);
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmLogoutOpen, profileOpen, mobileMenuOpen]);

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    authService.logout();
    showToast({
      variant: 'info',
      title: 'Signed Out',
      message: 'Operator session ended.',
    });
    navigate('/', { replace: true });
  };

  return (
    <>
      <header className="sticky top-0 z-20 h-topbar bg-surface-bright border-b border-border-subtle px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Drawer Toggle (or BrandMark when no sidebar) + Plant Name */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {onToggleDrawer ? (
            <button
              type="button"
              onClick={onToggleDrawer}
              className="h-9 w-9 rounded-none border border-border-subtle bg-surface-bright hover:bg-surface-low flex items-center justify-center text-ink-secondary hover:text-ink-primary transition-colors duration-state ease-state shrink-0"
              aria-label={isDrawerOpen ? 'Collapse navigation drawer' : 'Expand navigation drawer'}
              title={isDrawerOpen ? 'Collapse menu' : 'Expand menu'}
            >
              <span className="relative w-4 h-3.5 flex flex-col justify-between" aria-hidden="true">
                <span
                  className={`block h-[2px] w-full bg-current transition-all duration-[350ms] ease-in-out origin-center ${
                    isDrawerOpen ? 'translate-y-[6px] rotate-45' : ''
                  }`}
                />
                <span
                  className={`block h-[2px] w-full bg-current transition-all duration-[300ms] ease-in-out ${
                    isDrawerOpen ? 'opacity-0 scale-x-0' : 'opacity-100 scale-x-100'
                  }`}
                />
                <span
                  className={`block h-[2px] w-full bg-current transition-all duration-[350ms] ease-in-out origin-center ${
                    isDrawerOpen ? '-translate-y-[6px] -rotate-45' : ''
                  }`}
                />
              </span>
            </button>
          ) : null}

          {onToggleDrawer ? (
            <div className="sm:hidden shrink-0">
              <BrandMark />
            </div>
          ) : (
            <div className="pr-2 sm:pr-3 sm:border-r border-border-subtle shrink-0">
              <BrandMark />
            </div>
          )}

          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
            <Icon name="factory" size={16} className="text-primary shrink-0" />
            <span className="text-body-sm font-medium text-ink-secondary truncate">
              {session?.plantName || 'TastePark Plant'}
            </span>
          </div>
        </div>

        {/* Right: Weighbridge ID Pill (when enabled), Theme Toggle, Notification Button, Operator Name, Logout */}
        {/* Mobile: one icon opens the other navbar items as a floating menu */}
        <div className="relative sm:hidden shrink-0" ref={mobileMenuRef}>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-haspopup="menu"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            title="Menu"
            className={`h-9 w-9 rounded-none border flex items-center justify-center transition-colors duration-state ease-state ${
              mobileMenuOpen
                ? 'bg-primary border-primary text-primary-foreground'
                : 'border-border-subtle bg-surface-bright text-ink-secondary hover:text-ink-primary'
            }`}
          >
            <Icon name={mobileMenuOpen ? 'close' : 'local_shipping'} size={20} />
          </button>

          {mobileMenuOpen && (
            <div
              role="menu"
              aria-label="Navbar menu"
              className="absolute right-0 top-full mt-1.5 z-40 w-[min(18rem,calc(100vw-1.5rem))] bg-surface-bright border border-border-subtle rounded-none shadow-xl origin-top-right animate-profile-pop"
            >
              <div className="p-3 flex items-center gap-3">
                <div className="w-10 h-10 bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <Icon name="local_shipping" size={22} />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-title-md font-bold text-ink-primary truncate">
                    {session?.operatorName || 'Operator'}
                  </div>
                  <div className="text-label-sm uppercase font-bold text-ink-secondary truncate">
                    {session?.role || 'Operator'}
                  </div>
                </div>
              </div>

              <div className="px-3 pb-3 space-y-2.5 text-body-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="factory" size={16} className="text-primary shrink-0" />
                  <span className="font-medium text-ink-secondary truncate">
                    {session?.plantName || 'TastePark Plant'}
                  </span>
                </div>
                {assignedBay && (
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon name="warehouse" size={16} className="text-primary shrink-0" />
                    <span className="font-mono font-semibold text-ink-primary shrink-0">{assignedBay.code}</span>
                    <span className="text-ink-secondary truncate">{assignedBay.name}</span>
                  </div>
                )}
                {showWeighbridgeId && (
                  <div className="flex items-center gap-2">
                    <Icon name="scale" size={16} className="text-primary shrink-0" />
                    <span className="font-mono font-semibold text-ink-primary">
                      {session?.terminalId || 'KAD-01-WB04'}
                    </span>
                  </div>
                )}
              </div>

              <div className="px-3 pb-3 flex items-center justify-between gap-2">
                <span className="text-label-sm uppercase font-bold text-ink-secondary">Theme & Alerts</span>
                <div className="flex items-center gap-1.5">
                  <ThemeToggleButton />
                  <NotificationsMenu />
                </div>
              </div>

              <div className="px-3 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setConfirmLogoutOpen(true);
                  }}
                  className="h-9 w-full px-4 rounded-none bg-status-error hover:bg-status-error/90 text-status-error-foreground font-semibold text-body-sm inline-flex items-center justify-center gap-1.5 transition-colors duration-state ease-state"
                >
                  <Icon name="logout" size={16} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 shrink-0">
          {assignedBay && (
            <div
              className="h-9 px-3 rounded-none bg-primary text-primary-foreground flex items-center gap-1.5"
              title={`Assigned bay: ${assignedBay.label}`}
            >
              <Icon name="warehouse" size={16} />
              <span className="font-mono text-mono-sm font-semibold">{assignedBay.code}</span>
              <span className="hidden lg:inline text-body-sm font-medium opacity-90 max-w-[180px] truncate">
                · {assignedBay.name}
              </span>
            </div>
          )}
          {showWeighbridgeId && (
            <div className="h-9 px-2 sm:px-3 rounded-none bg-primary text-primary-foreground font-mono text-mono-sm font-semibold flex items-center gap-1.5">
              <Icon name="scale" size={16} />
              <span className="hidden xs:inline sm:inline">{session?.terminalId || 'KAD-01-WB04'}</span>
            </div>
          )}
          <ThemeToggleButton />
          <NotificationsMenu />

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-haspopup="dialog"
              title="View profile"
              className="h-9 px-2 sm:px-3 rounded-none border border-border-subtle bg-white dark:bg-surface-bright text-ink-primary flex items-center gap-1.5 sm:gap-2 cursor-pointer"
            >
              <Icon name="person" size={16} className="shrink-0 text-primary" />
              <span className="text-label-lg truncate max-w-[72px] sm:max-w-[140px] md:max-w-none">
                {session?.operatorName || 'Operator'}
              </span>
            </button>

            {/* Floating profile panel (anchored under the name, right end) */}
            {profileOpen && (
              <div
                role="dialog"
                aria-label="Profile"
                className="absolute right-0 top-full mt-1.5 z-40 w-64 bg-surface-bright border border-border-subtle rounded-none shadow-xl p-4 flex items-center gap-3 origin-top-right animate-profile-pop"
              >
                <div className="w-11 h-11 bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                  <Icon name="local_shipping" size={24} />
                </div>
                <div className="min-w-0">
                  <div className="font-display text-title-md font-bold text-ink-primary truncate">
                    {session?.operatorName || 'Operator'}
                  </div>
                  <div className="text-label-sm uppercase font-bold text-ink-secondary truncate">
                    {session?.role || 'Operator'}
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(true)}
            className="h-9 w-9 rounded-none border border-border-subtle bg-surface-bright hover:bg-status-error-container hover:border-status-error/30 flex items-center justify-center text-ink-secondary hover:text-status-error transition-colors duration-state ease-state"
            aria-label="Logout"
            title="Logout"
          >
            <Icon name="logout" size={19} />
          </button>
        </div>
      </header>

      {/* Logout Confirmation Modal (Lupin spring animation, full white, opposite buttons) */}
      {confirmLogoutOpen && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Logout"
        >
          <div
            className="fixed inset-0"
            onClick={() => setConfirmLogoutOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-[360px] bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 space-y-5 animate-modal-in">
            <div className="text-center space-y-1.5">
              <h2 className="font-display text-headline-md text-ink-primary font-bold">
                Confirm Logout
              </h2>
              <p className="text-body-sm text-ink-secondary">
                Are you sure you want to sign out of this terminal?
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="h-9 px-4 rounded-none bg-status-error hover:bg-status-error/90 text-status-error-foreground font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors duration-state ease-state"
              >
                <Icon name="logout" size={16} />
                Logout
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
