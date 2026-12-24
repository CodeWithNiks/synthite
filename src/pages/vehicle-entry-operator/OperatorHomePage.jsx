import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';

export function OperatorHomePage({ session }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 min-h-0 flex items-center justify-center p-4 lg:p-6">
        <div className="text-center space-y-5">
          <h1 className="font-display text-headline-lg text-ink-primary">
            Vehicle Entry Operator
          </h1>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/vehicle-entry-operator/vehicle-registration')}
              className="uws-btn-primary rounded-none px-5 text-body-sm"
            >
              <Icon name="add" size={18} />
              Vehicle Registration
            </button>
            <button
              type="button"
              onClick={() => navigate('/vehicle-entry-operator/re-entry')}
              className="uws-btn-secondary rounded-none px-5 text-body-sm"
            >
              <Icon name="replay" size={18} />
              Vehicle Re-entry
            </button>
            <button
              type="button"
              onClick={() => navigate('/vehicle-entry-operator/vehicle-listing')}
              className="uws-btn-secondary rounded-none px-5 text-body-sm"
            >
              <Icon name="receipt_long" size={18} />
              Vehicle Listing
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
