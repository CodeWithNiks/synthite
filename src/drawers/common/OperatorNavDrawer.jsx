import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { BrandMark } from '../../components/common/BrandMark';
import { Icon } from '../../components/common/Icon';

const OPERATOR_PAGES = [
  {
    to: '/vehicle-entry-operator/vehicle-listing',
    label: 'Vehicle Listing',
    icon: 'list_alt',
  },
  {
    to: '/vehicle-entry-operator/vehicle-registration',
    label: 'Vehicle Registration',
    icon: 'directions_car',
  },
  {
    to: '/vehicle-entry-operator/re-entry',
    label: 'Vehicle Re-entry',
    icon: 'replay',
  },
];

const linkClass = (isOpen, isActive, sub = false) =>
  `${sub ? 'h-9 text-[13px]' : 'h-10 text-label-lg'} flex items-center rounded-none transition-colors duration-state ease-state ${
    isOpen ? `${sub ? 'pl-6 pr-2' : 'px-3'} gap-2.5 justify-start` : 'justify-center px-0'
  } ${
    isActive
      ? 'bg-secondary-container text-secondary-container-foreground border border-secondary/30'
      : 'text-ink-secondary hover:bg-surface-low hover:text-ink-primary border border-transparent'
  }`;

export function OperatorNavDrawer({ isOpen, onClose, navItems = OPERATOR_PAGES }) {
  const { pathname } = useLocation();
  const navRef = useRef(null);

  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    try {
      const saved = Number(sessionStorage.getItem('synthite_uws_sidebar_scroll') || 0);
      if (saved > 0) el.scrollTop = saved;
    } catch {
      // ignore storage errors
    }
  }, [pathname]);
  const groupHasActive = (g) => g.children.some((c) => pathname === c.to || pathname.startsWith(`${c.to}/`));
  // Groups start open when they contain the current page; the user can toggle them.
  const [openGroups, setOpenGroups] = useState({});
  const isGroupOpen = (g) => (g.key in openGroups ? openGroups[g.key] : groupHasActive(g));

  const handleLinkClick = () => {
    if (window.innerWidth < 768) {
      onClose?.();
    }
  };

  // Collapsed rail: hovering a group icon opens a flyout beside it with the group's sub-items
  // (same idea as the Lupin sidebar). It closes shortly after the pointer leaves, or on any click.
  const [flyout, setFlyout] = useState(null); // { key, rect }
  const closeTimer = useRef(null);
  const clearClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const scheduleClose = () => {
    clearClose();
    closeTimer.current = setTimeout(() => setFlyout(null), 250);
  };
  const openFlyout = (key, e) => {
    clearClose();
    setFlyout({ key, rect: e.currentTarget.getBoundingClientRect() });
  };
  useEffect(() => {
    if (!flyout) return undefined;
    const close = () => setFlyout(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [flyout]);
  useEffect(() => {
    if (isOpen) setFlyout(null);
  }, [isOpen]);
  useEffect(() => () => clearClose(), []);

  const renderLink = (item, sub = false) => (
    <NavLink
      key={item.to}
      to={item.to}
      onClick={handleLinkClick}
      title={item.label}
      className={({ isActive }) => linkClass(isOpen, isActive, sub)}
    >
      <Icon name={item.icon} size={sub ? 18 : 20} className="shrink-0" />
      {isOpen && <span className="truncate">{item.label}</span>}
    </NavLink>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink-primary/40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`h-screen shrink-0 bg-surface-bright border-r border-border-subtle flex flex-col overflow-hidden transition-all duration-[350ms] ease-in-out ${
          isOpen
            ? 'fixed inset-y-0 left-0 z-40 w-[240px] md:static md:z-auto'
            : 'hidden md:flex md:w-[56px]'
        }`}
        aria-label="Operator navigation"
      >
        <div
          className={`h-topbar border-b border-border-subtle flex items-center shrink-0 ${
            isOpen ? 'px-4 justify-between' : 'justify-center'
          }`}
        >
          <BrandMark compact={!isOpen} />
          {isOpen && (
            <button
              type="button"
              onClick={onClose}
              className="uws-close-btn uws-close-btn-light md:hidden text-ink-secondary"
              aria-label="Close menu"
            >
              <Icon name="close" size={18} />
            </button>
          )}
        </div>

        <nav
          ref={navRef}
          onScroll={(e) => {
            try {
              sessionStorage.setItem('synthite_uws_sidebar_scroll', String(e.currentTarget.scrollTop));
            } catch {
              // ignore storage errors
            }
          }}
          className="flex-1 p-2 space-y-1 overflow-y-auto uws-no-scrollbar"
        >
          {navItems.map((item, idx) => {
            if (item.section) {
              return isOpen ? (
                <div
                  key={`section-${idx}`}
                  className="pt-3 pb-1 px-3 font-mono text-[10.5px] font-bold uppercase tracking-wider text-ink-tertiary"
                >
                  {item.section}
                </div>
              ) : (
                <div key={`section-${idx}`} className="my-2 border-t border-border-subtle" />
              );
            }
            if (!item.children) return renderLink(item);
            if (!isOpen) {
              const active = groupHasActive(item);
              const showFlyout = flyout?.key === item.key;
              return (
                <div key={item.key} onMouseEnter={(e) => openFlyout(item.key, e)} onMouseLeave={scheduleClose}>
                  <button
                    type="button"
                    aria-label={item.label}
                    aria-haspopup="menu"
                    aria-expanded={showFlyout}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (showFlyout) setFlyout(null);
                      else openFlyout(item.key, e);
                    }}
                    className={linkClass(false, active) + ' w-full'}
                  >
                    <Icon name={item.icon} size={20} className="shrink-0" />
                  </button>
                  {showFlyout &&
                    createPortal(
                      <div
                        role="menu"
                        style={{ position: 'fixed', top: flyout.rect.top, left: flyout.rect.right, paddingLeft: 10 }}
                        className="z-[100]"
                        onMouseEnter={clearClose}
                        onMouseLeave={scheduleClose}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="min-w-[200px] bg-surface-bright border border-border-subtle shadow-2xl">
                          <div className="px-3 py-2 bg-primary text-primary-foreground font-display text-label-lg font-bold flex items-center gap-2">
                            <Icon name={item.icon} size={18} />
                            {item.label}
                          </div>
                          <div className="p-1.5 space-y-1">
                            {item.children.map((c) => (
                              <NavLink
                                key={c.to}
                                to={c.to}
                                onClick={() => setFlyout(null)}
                                className={({ isActive }) => linkClass(true, isActive, false).replace('h-10', 'h-9')}
                              >
                                <Icon name={c.icon} size={18} className="shrink-0" />
                                <span className="truncate">{c.label}</span>
                              </NavLink>
                            ))}
                          </div>
                        </div>
                      </div>,
                      document.body
                    )}
                </div>
              );
            }
            const open = isGroupOpen(item);
            const active = groupHasActive(item);
            return (
              <div key={item.key}>
                <button
                  type="button"
                  onClick={() => setOpenGroups((p) => ({ ...p, [item.key]: !open }))}
                  aria-expanded={open}
                  className={`w-full h-10 px-3 flex items-center gap-2.5 rounded-none text-label-lg border border-transparent transition-colors duration-state ease-state hover:bg-surface-low ${
                    active ? 'text-ink-primary font-bold' : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  <Icon name={item.icon} size={20} className="shrink-0" />
                  <span className="truncate flex-1 text-left">{item.label}</span>
                  <Icon
                    name="expand_more"
                    size={18}
                    className={`shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </button>
                {open && <div className="mt-1 space-y-1">{item.children.map((c) => renderLink(c, true))}</div>}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
