import React, { useMemo, useState } from 'react';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { BAY_MASTER } from '../../models/vehicleRegistrationModel';
import { BAY_ALLOCATOR_NAV } from './bayAllocatorNav';

export function BayMasterPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const [search, setSearch] = useState('');

  const filteredBays = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return BAY_MASTER;
    return BAY_MASTER.filter((bay) => {
      const text = `${bay.code} ${bay.name} ${bay.zone} ${bay.materials.join(' ')}`.toLowerCase();
      return text.includes(q);
    });
  }, [search]);

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={BAY_ALLOCATOR_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            {/* Header */}
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">Bay Master</h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5 flex items-center gap-2">
                  <span>PLANT: {session?.plantName || 'TastePark Plant'}</span>
                  <span>·</span>
                  <span className="text-primary-container font-bold">
                    {filteredBays.length} BAYS
                  </span>
                </div>
              </div>

              <div className="relative w-full sm:w-[280px]">
                <Icon
                  name="search"
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search bay or material..."
                  className="uws-input rounded-none h-9 pl-9"
                />
              </div>
            </div>

            {/* Bay Master Table */}
            <div className="uws-card rounded-none overflow-x-auto w-full">
              <table className="uws-table w-full min-w-[780px] table-fixed text-left border-collapse">
                <thead>
                  <tr className="bg-primary text-primary-foreground border-b border-primary text-label-sm uppercase">
                    <th className="w-[12%] px-4 py-3 truncate">Bay Code</th>
                    <th className="w-[22%] px-4 py-3 truncate">Bay Name & Zone</th>
                    <th className="w-[40%] px-4 py-3 truncate">Materials</th>
                    <th className="w-[14%] px-4 py-3 truncate">Micro-Weighment</th>
                    <th className="w-[12%] px-4 py-3 truncate text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-body-sm">
                  {filteredBays.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-ink-secondary">
                        <TableEmptyState message="No bays match your search." />
                      </td>
                    </tr>
                  ) : (
                    filteredBays.map((bay) => (
                      <tr
                        key={bay.code}
                        className="hover:bg-surface/70 transition-colors duration-state ease-state"
                      >
                        <td className="px-4 py-3 font-mono text-mono-md font-bold text-primary">
                          {bay.code}
                        </td>
                        <td className="px-4 py-3 overflow-hidden">
                          <div className="text-ink-primary font-semibold truncate" title={bay.name}>
                            {bay.name}
                          </div>
                          <div className="text-ink-secondary truncate" title={bay.zone}>
                            {bay.zone}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {bay.materials.map((mat) => (
                              <span
                                key={mat}
                                className="px-2 py-0.5 bg-secondary-container text-secondary-container-foreground border border-secondary/20 text-label-sm"
                              >
                                {mat}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-mono-sm text-ink-primary">
                          {bay.microWeighment ? 'SUPPORTED' : 'STANDARD'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="uws-pill w-full bg-[#16A34A] text-white font-mono">
                            {bay.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
