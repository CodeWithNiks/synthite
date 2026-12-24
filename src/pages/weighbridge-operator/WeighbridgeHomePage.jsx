import React from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';

export function WeighbridgeHomePage({ session }) {
  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} showWeighbridgeId />

      <main className="flex-1 min-w-0 flex items-center justify-center p-4 lg:p-6">
        <section className="w-full max-w-[480px] text-center space-y-6 animate-surface-enter">
          <div className="mx-auto w-14 h-14 border flex items-center justify-center bg-[#0D9488] text-white border-[#0D9488]">
            <Icon name="scale" size={30} />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-headline-lg text-ink-primary">
              Weighment Terminal
            </h1>
            <p className="text-body-md text-ink-secondary">
              Ready to connect with the gate weighbridge terminal to capture vehicle tare, gross,
              and net weights.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/weighment-terminal/terminal"
              className="w-full sm:w-auto min-w-[220px] h-11 px-6 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors active:bg-[#0F766E] text-white font-semibold text-body-md inline-flex items-center justify-center gap-2  duration-state ease-state"
            >
              <Icon name="play_arrow" size={20} />
              Start Weighbridge Process
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
