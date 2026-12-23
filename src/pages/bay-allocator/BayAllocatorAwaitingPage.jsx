import React from 'react';
import { BayAllocatorListingView } from './BayAllocatorListingView';

export function BayAllocatorAwaitingPage({ session }) {
  return (
    <BayAllocatorListingView
      session={session}
      title="Awaiting Allotment"
      awaitingOnly
    />
  );
}
