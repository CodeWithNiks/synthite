import React from 'react';
import { PageNotFound } from '../../components/common/StatusPages';

/** 404: any URL that has no route. */
export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-surface text-ink-primary flex">
      <PageNotFound />
    </div>
  );
}
