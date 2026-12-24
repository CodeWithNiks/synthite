import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from '../components/common/BrandMark';
import { Icon } from '../components/common/Icon';
import { ThemeToggleButton } from '../components/common/ThemeToggleButton';
import { ADMIN_LOGIN_LOCKED } from '../utils/featureFlags';

const ROLE_CARDS = [
  {
    number: '01',
    title: 'Vehicle Entry Operator Login',
    to: '/login',
  },
  {
    number: '02',
    title: 'Bay Allocator Login',
    to: '/bay-allocator/login',
  },
  {
    number: '03',
    title: 'Parking Bay TV Login',
    to: '/parking-bay/login',
  },
  {
    number: '04',
    title: 'Weighment Terminal Login',
    to: '/weighment-terminal/login',
  },
  {
    number: '05',
    title: 'Weighbridge Operator Login',
    to: '/weighbridge-operator/login',
  },
  {
    number: '06',
    title: 'Gate Entry Operator Login',
    to: '/main-entry-gate/login',
  },
  {
    number: '07',
    title: 'Gate Exit Operator Login',
    to: '/main-exit-gate/login',
  },
  {
    number: '08',
    title: 'Bay QR Scanner Login',
    to: '/bay-qr-scanner/login',
  },
  {
    number: '09',
    title: 'Microweighment Operator Login',
    to: '/microweighment-operator/login',
  },
  {
    number: '10',
    title: 'Bay Operator Login',
    to: '/bay-operator/login',
  },
  {
    number: '11',
    title: 'Admin Login',
    to: '/admin/login',
    locked: ADMIN_LOGIN_LOCKED,
  },
];

export function HomePage() {
  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      {/* Top Bar — Company Name & Logo at Top Left, Theme Toggle at Top Right */}
      <header className="sticky top-0 z-20 h-topbar bg-surface-bright border-b border-border-subtle px-4 lg:px-6 flex items-center justify-between">
        <BrandMark />
        <ThemeToggleButton />
      </header>

      {/* Centered Two-Column Role Cards */}
      <main className="flex-1 min-w-0 flex items-center justify-center p-4 lg:p-6">
        <div className="w-full max-w-[1040px] grid grid-cols-1 md:grid-cols-2 gap-3 animate-surface-enter">
          {ROLE_CARDS.map((card) =>
            card.locked ? (
              <div
                key={card.number}
                aria-disabled="true"
                className="w-full uws-card rounded-none p-5 sm:p-6 flex items-center justify-between gap-4 text-left cursor-not-allowed select-none"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-display text-[32px] sm:text-[36px] leading-none font-bold tracking-tight text-primary-container shrink-0">
                    {card.number}
                  </span>
                  <span className="font-display text-headline-md sm:text-headline-lg text-ink-primary truncate">
                    {card.title}
                  </span>
                </div>
                <Icon name="lock" size={22} className="text-primary-container shrink-0" />
              </div>
            ) : (
            <Link
              key={card.number}
              to={card.to}
              className="w-full uws-card rounded-none p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:border-primary-container hover:bg-surface-bright/90 transition-colors duration-state ease-state group"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="font-display text-[32px] sm:text-[36px] leading-none font-bold tracking-tight text-primary-container shrink-0">
                  {card.number}
                </span>
                <span className="font-display text-headline-md sm:text-headline-lg text-ink-primary truncate">
                  {card.title}
                </span>
              </div>
              <Icon
                name="arrow_forward"
                size={22}
                className="text-primary-container shrink-0 transition-transform duration-state ease-state group-hover:translate-x-0.5"
              />
            </Link>
            )
          )}
        </div>
      </main>
    </div>
  );
}
