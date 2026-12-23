import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';

export function BayOperatorHomePage({ session }) {
  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 flex items-center justify-center p-4 lg:p-6">
        <section className="w-full max-w-[480px] text-center space-y-6 animate-surface-enter">
          <div className="mx-auto w-14 h-14 border flex items-center justify-center bg-primary text-white border-primary">
            <Icon name="warehouse" size={30} />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-headline-lg text-ink-primary">
              Microweighment Operator
            </h1>
            <p className="text-body-md text-ink-secondary">
              Select a vehicle by Visit ID or vehicle number to manage loading, unloading, and special
              micro-weighment operations.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/microweighment-operator/monitoring"
              className="w-full sm:w-auto min-w-[230px] h-11 px-6 rounded-none bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] text-white font-semibold text-body-md inline-flex items-center justify-center gap-2 transition-colors duration-state ease-state"
            >
              <Icon name="play_arrow" size={20} />
              Start New Bay Operation
            </Link>
            <Link
              to="/microweighment-operator/history"
              className="w-full sm:w-auto min-w-[160px] h-11 px-5 rounded-none uws-btn-primary font-semibold text-body-md inline-flex items-center justify-center gap-2"
            >
              <Icon name="list_alt" size={20} />
              Listing
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
