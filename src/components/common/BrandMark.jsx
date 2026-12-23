import React from 'react';

export function BrandMark({ compact = false, light = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
        <rect x="2" y="2" width="20" height="20" fill="#2563EB" />
        <rect x="6" y="6" width="5" height="12" fill="#FFFFFF" />
        <rect x="13" y="6" width="5" height="5" fill="#FFFFFF" />
        <rect x="13" y="13" width="5" height="5" fill="#93C5FD" />
      </svg>
      {!compact && (
        <div className="flex flex-col">
          <span
            className={`font-display text-title-md leading-tight tracking-tight ${
              light ? 'text-primary-foreground' : 'text-ink-primary'
            }`}
          >
            SYNTHITE <span className={light ? 'text-primary-tint' : 'text-primary-container'}>UWS</span>
          </span>
        </div>
      )}
    </div>
  );
}
