import React from 'react';
import { BayAllocatorListingView } from './BayAllocatorListingView';

export function BayAllocatorOverduePage({ session }) {
  return (
    <BayAllocatorListingView
      session={session}
      title="Slot Overdue"
      overdueOnly
    />
  );
}
