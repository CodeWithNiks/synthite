import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../components/common/DataTable';
import { FilterBar, FilterSearchInput } from '../../../components/common/FilterBar';
import { Icon } from '../../../components/common/Icon';
import { Navbar } from '../../../components/common/Navbar';
import { Pagination } from '../../../components/common/Pagination';
import { SearchableSelect } from '../../../components/common/SearchableSelect';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { SummaryKpiStrip } from '../../../components/common/SummaryKpiStrip';
import { masterRecordsService } from '../../../services/masterRecordsService';
import { sortRows } from '../../../utils/sortRows';
import { DRIVERS_PATH, ThumbCell, formatDate } from './masterRecordsShared';

const TYPE_OPTIONS = [
  { value: 'local', label: 'Local' },
  { value: 'outstation', label: 'Outstation' },
];
const VEHICLE_COUNT_OPTIONS = [
  { value: 'single', label: 'Single vehicle' },
  { value: 'multi', label: 'Multiple vehicles' },
];
const SORT_OPTIONS = [
  { value: 'recent', label: 'Last Visit: Newest', get: (r) => r.lastVisitAt, dir: 'desc' },
  { value: 'name', label: 'Name: A → Z', get: (r) => r.name },
  { value: 'visits', label: 'Most Visits', get: (r) => r.visitCount, dir: 'desc' },
  { value: 'vehicles', label: 'Most Vehicles', get: (r) => r.vehicleCount, dir: 'desc' },
];

export function DriverRecordsPage({ session }) {
  const navigate = useNavigate();
  const drivers = useMemo(() => masterRecordsService.getDrivers(), []);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [countFilter, setCountFilter] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const stats = useMemo(
    () => ({
      total: drivers.length,
      local: drivers.filter((d) => d.isLocalDriver).length,
      outstation: drivers.filter((d) => !d.isLocalDriver).length,
      multi: drivers.filter((d) => d.vehicleCount > 1).length,
    }),
    [drivers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return drivers.filter((d) => {
      if (typeFilter === 'local' && !d.isLocalDriver) return false;
      if (typeFilter === 'outstation' && d.isLocalDriver) return false;
      if (countFilter === 'single' && d.vehicleCount !== 1) return false;
      if (countFilter === 'multi' && d.vehicleCount < 2) return false;
      if (!q) return true;
      const plates = d.visits.map((v) => v.vehicleNumber).join(' ');
      const txns = d.visits.map((v) => v.txnNumber).join(' ');
      return `${d.id} ${d.name} ${d.phone} ${d.license} ${d.city} ${plates} ${txns}`.toLowerCase().includes(q);
    });
  }, [drivers, search, typeFilter, countFilter]);

  const sorted = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const rows = useMemo(() => sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize), [sorted, currentPage, pageSize]);
  const resetPage = (fn) => (v) => {
    fn(v);
    setCurrentPage(1);
  };

  const columns = [
    {
      key: 'name',
      header: 'Driver',
      width: '22%',
      render: (d) => <ThumbCell src={d.photo} alt={d.name} title={d.name} sub={d.id.replace('DRV-', 'ID ')} />,
    },
    { key: 'phone', header: 'Phone', width: '12%', variant: 'mono' },
    { key: 'license', header: 'Licence No', width: '16%', variant: 'mono', secondary: (d) => d.city },
    {
      key: 'type',
      header: 'Driver Type',
      width: '11%',
      align: 'center',
      render: (d) => (
        <StatusBadge variant={d.isLocalDriver ? 'teal' : 'purple'}>{d.isLocalDriver ? 'Local' : 'Outstation'}</StatusBadge>
      ),
    },
    {
      key: 'vehicleCount',
      header: 'Vehicles',
      width: '13%',
      value: (d) => `${d.vehicleCount} vehicle${d.vehicleCount > 1 ? 's' : ''}`,
      secondary: (d) => [...new Set(d.visits.map((v) => v.vehicleNumber))].slice(0, 2).join(', '),
    },
    { key: 'visitCount', header: 'Visits', width: '8%', align: 'center', variant: 'strong' },
    {
      key: 'lastVisitDate',
      header: 'Last Visit',
      width: '12%',
      variant: 'code',
      value: (d) => formatDate(d.lastVisitDate),
      secondary: (d) => d.visits[0]?.txnNumber,
    },
    {
      key: 'action',
      header: 'Action',
      width: '6%',
      align: 'right',
      render: (d) => (
        <button
          type="button"
          onClick={() => navigate(`${DRIVERS_PATH}/${d.id}`)}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          aria-label={`View ${d.name}`}
          title="View Details"
        >
          <Icon name="open_in_new" size={17} />
        </button>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />
      <main className="flex-1 min-w-0 p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-4">
          <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-headline-lg text-ink-primary">Driver Records</h1>
              <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                ENTRY RECORDS · {filtered.length} DRIVERS
              </div>
            </div>
          </div>

          <SummaryKpiStrip
            columnsClass="grid-cols-2 lg:grid-cols-4"
            cards={[
              {
                key: 'all',
                label: 'TOTAL DRIVERS',
                val: stats.total,
                icon: 'badge',
                bg: 'bg-[#1D4ED8]',
                ring: 'ring-[#1D4ED8]',
                selected: typeFilter === 'all' && countFilter === 'all',
                onClick: () => {
                  setTypeFilter('all');
                  setCountFilter('all');
                  setCurrentPage(1);
                },
              },
              {
                key: 'local',
                label: 'LOCAL',
                val: stats.local,
                icon: 'home_pin',
                bg: 'bg-[#0D9488]',
                ring: 'ring-[#0D9488]',
                selected: typeFilter === 'local',
                onClick: () => resetPage(setTypeFilter)(typeFilter === 'local' ? 'all' : 'local'),
              },
              {
                key: 'outstation',
                label: 'OUTSTATION',
                val: stats.outstation,
                icon: 'route',
                bg: 'bg-[#7C3AED]',
                ring: 'ring-[#7C3AED]',
                selected: typeFilter === 'outstation',
                onClick: () => resetPage(setTypeFilter)(typeFilter === 'outstation' ? 'all' : 'outstation'),
              },
              {
                key: 'multi',
                label: 'MULTIPLE VEHICLES',
                val: stats.multi,
                icon: 'local_shipping',
                bg: 'bg-[#EA580C]',
                ring: 'ring-[#EA580C]',
                selected: countFilter === 'multi',
                onClick: () => resetPage(setCountFilter)(countFilter === 'multi' ? 'all' : 'multi'),
              },
            ]}
          />

          <FilterBar sortOptions={SORT_OPTIONS} sortValue={sortBy} onSortChange={resetPage(setSortBy)}>
            <FilterSearchInput
              value={search}
              onChange={resetPage(setSearch)}
              placeholder="Search name, phone, licence, vehicle, Visit ID..."
            />
            <SearchableSelect
              value={typeFilter}
              onChange={resetPage(setTypeFilter)}
              options={TYPE_OPTIONS}
              allLabel="All Driver Types"
              placeholder="Driver Type"
              searchable={false}
            />
            <SearchableSelect
              value={countFilter}
              onChange={resetPage(setCountFilter)}
              options={VEHICLE_COUNT_OPTIONS}
              allLabel="Any Number of Vehicles"
              placeholder="Vehicles"
              searchable={false}
            />
          </FilterBar>

          <DataTable
            minWidth={1100}
            columns={columns}
            rows={rows}
            rowKey={(d) => d.id}
            emptyMessage="No drivers match the selected filters."
          />

          <Pagination
            totalItems={filtered.length}
            currentPage={currentPage}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      </main>
    </div>
  );
}
