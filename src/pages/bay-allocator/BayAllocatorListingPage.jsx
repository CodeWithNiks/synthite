import React from 'react';
import { BayAllocatorListingView } from './BayAllocatorListingView';

export function BayAllocatorListingPage({ session }) {
  return (
    <BayAllocatorListingView
      session={session}
      title="Vehicle Listing"
      awaitingOnly={false}
    />
  );
}
