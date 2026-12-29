import React from 'react';
import { RestrictedAccess } from '../../components/common/StatusPages';

/** 403: signed in, but the session's role may not open this page. */
export function RestrictedAccessPage() {
  return (
    <div className="min-h-screen bg-surface text-ink-primary flex">
      <RestrictedAccess />
    </div>
  );
}
