import React from 'react';
import underDevelopmentImg from '../../assets/under-development.png';

/**
 * Common "Page Under Development" placeholder.
 * Drop it inside any page's <main> while the real content is being built:
 *
 *   <UnderDevelopment title="Dashboard" />
 */
export function UnderDevelopment({
  title = 'This Page',
  message = 'We are working on this page. It will be available soon.',
}) {
  return (
    <div className="uws-card rounded-none flex-1 min-h-[420px] flex flex-col items-center justify-center text-center px-6 py-10 animate-surface-enter">
      <img
        src={underDevelopmentImg}
        alt="Page under development"
        className="w-full max-w-[360px] h-auto select-none pointer-events-none"
        draggable="false"
      />
      <h1 className="mt-4 font-display text-headline-lg font-bold text-ink-primary">{title}</h1>
      <div className="mt-1.5 inline-flex items-center gap-2 px-3 py-1 border font-mono text-[11px] font-bold uppercase tracking-wider bg-[#F97316] text-white border-[#F97316]">
        Page Under Development
      </div>
      <p className="mt-3 max-w-md text-body-sm text-ink-secondary">{message}</p>
    </div>
  );
}
