import React from 'react';
import { NavLink } from 'react-router-dom';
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

export function OperatorNavDrawer({ isOpen, onClose, navItems = OPERATOR_PAGES }) {
  const handleLinkClick = () => {
    if (window.innerWidth < 768) {
      onClose?.();
    }
  };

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

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={handleLinkClick}
              title={!isOpen ? item.label : undefined}
              className={({ isActive }) =>
                `h-10 flex items-center rounded-none text-label-lg transition-colors duration-state ease-state ${
                  isOpen ? 'px-3 gap-2.5 justify-start' : 'justify-center px-0'
                } ${
                  isActive
                    ? 'bg-secondary-container text-secondary-container-foreground border border-secondary/30'
                    : 'text-ink-secondary hover:bg-surface-low hover:text-ink-primary border border-transparent'
                }`
              }
            >
              <Icon name={item.icon} size={20} className="shrink-0" />
              {isOpen && <span className="truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
