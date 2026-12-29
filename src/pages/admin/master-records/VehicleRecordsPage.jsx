import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DataTable } from '../../../components/common/DataTable';
import { FilterBar, FilterSearchInput } from '../../../components/common/FilterBar';
import { Icon } from '../../../components/common/Icon';
import { Navbar } from '../../../components/common/Navbar';
import { Pagination } from '../../../components/common/Pagination';
import { SearchableSelect } from '../../../components/common/SearchableSelect';
import { SummaryKpiStrip } from '../../../components/common/SummaryKpiStrip';
import { masterRecordsService } from '../../../services/masterRecordsService';
import { sortRows } from '../../../utils/sortRows';
import { ThumbCell, VEHICLES_PATH, formatDate } from './masterRecordsShared';

const DRIVER_COUNT_OPTIONS = [
  { value: 'single', label: 'Single driver' },
  { value: 'multi', label: 'Multiple drivers' },
];
const SORT_OPTIONS = [
  { value: 'recent', label: 'Last Visit: Newest', get: (r) => r.lastVisitAt, dir: 'desc' },
  { value: 'plate', label: 'Vehicle No: A → Z', get: (r) => r.plate },
  { value: 'visits', label: 'Most Visits', get: (r) => r.visitCount, dir: 'desc' },
  { value: 'drivers', label: 'Most Drivers', get: (r) => r.driverCount, dir: 'desc' },
];

export function VehicleRecordsPage({ session }) {
  const navigate = useNavigate();
  const vehicles = useMemo(() => masterRecordsService.getVehicles(), []);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [transporterFilter, setTransporterFilter] = useState('all');
  const [countFilter, setCountFilter] = useState('all');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const typeOptions = useMemo(
    () => [...new Set(vehicles.map((v) => v.type))].sort().map((t) => ({ value: t, label: t })),
    [vehicles]
  );
  const transporterOptions = useMemo(
    () => [...new Set(vehicles.map((v) => v.transporter).filter((t) => t && t !== '—'))].sort().map((t) => ({ value: t, label: t })),
    [vehicles]
  );

  const stats = useMemo(
    () => ({
      total: vehicles.length,
      multi: vehicles.filter((v) => v.driverCount > 1).length,
      visits: vehicles.reduce((n, v) => n + v.visitCount, 0),
      recent: vehicles.filter((v) => v.lastVisitAt && Date.now() - new Date(v.lastVisitAt).getTime() < 7 * 86400000).length,
    }),
    [vehicles]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (typeFilter !== 'all' && v.type !== typeFilter) return false;
      if (transporterFilter !== 'all' && v.transporter !== transporterFilter) return false;
      if (countFilter === 'single' && v.driverCount !== 1) return false;
      if (countFilter === 'multi' && v.driverCount < 2) return false;
      if (countFilter === 'recent' && !(v.lastVisitAt && Date.now() - new Date(v.lastVisitAt).getTime() < 7 * 86400000)) return false;
      if (!q) return true;
      const names = v.visits.map((x) => x.driverName).join(' ');
      const txns = v.visits.map((x) => x.txnNumber).join(' ');
      return `${v.plate} ${v.type} ${v.transporter} ${names} ${txns}`.toLowerCase().includes(q);
    });
  }, [vehicles, search, typeFilter, transporterFilter, countFilter]);

  const sorted = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const rows = useMemo(() => sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize), [sorted, currentPage, pageSize]);
  const resetPage = (fn) => (v) => {
    fn(v);
    setCurrentPage(1);
  };

  const columns = [
    {
      key: 'plate',
      header: 'Vehicle',
      width: '22%',
      render: (v) => <ThumbCell wide src={v.photo} alt={v.plate} title={<span className="font-mono">{v.plate}</span>} sub={v.type} />,
    },
    { key: 'transporter', header: 'Transporter', width: '17%', secondary: (v) => (v.year ? `Model ${v.year}` : '') },
    {
      key: 'driverCount',
      header: 'Drivers',
      width: '19%',
      value: (v) => `${v.driverCount} driver${v.driverCount > 1 ? 's' : ''}`,
      secondary: (v) => [...new Set(v.visits.map((x) => x.driverName))].slice(0, 2).join(', '),
    },
    { key: 'visitCount', header: 'Visits', width: '8%', align: 'center', variant: 'strong' },
    {
      key: 'firstVisitDate',
      header: 'First Visit',
      width: '11%',
      variant: 'code',
      value: (v) => formatDate(v.firstVisitDate),
    },
    {
      key: 'lastVisitDate',
      header: 'Last Visit',
      width: '15%',
      variant: 'code',
      value: (v) => formatDate(v.lastVisitDate),
      secondary: (v) => v.visits[0]?.txnNumber,
    },
    {
      key: 'action',
      header: 'Action',
      width: '8%',
      align: 'right',
      render: (v) => (
        <button
          type="button"
          onClick={() => navigate(`${VEHICLES_PATH}/${v.id}`)}
          className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-secondary-container inline-flex items-center justify-center text-primary dark:text-primary-tint transition-colors"
          aria-label={`View ${v.plate}`}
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
              <h1 className="font-display text-headline-lg text-ink-primary">Vehicle Records</h1>
              <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                ENTRY RECORDS · {filtered.length} VEHICLES
              </div>
            </div>
          </div>

          <SummaryKpiStrip
            columnsClass="grid-cols-2 lg:grid-cols-4"
            cards={[
              {
                key: 'all',
                label: 'TOTAL VEHICLES',
                val: stats.total,
                icon: 'local_shipping',
                bg: 'bg-[#1D4ED8]',
                ring: 'ring-[#1D4ED8]',
                selected: countFilter === 'all',
                onClick: () => resetPage(setCountFilter)('all'),
              },
              {
                key: 'multi',
                label: 'MULTIPLE DRIVERS',
                val: stats.multi,
                icon: 'groups',
                bg: 'bg-[#7C3AED]',
                ring: 'ring-[#7C3AED]',
                selected: countFilter === 'multi',
                onClick: () => resetPage(setCountFilter)(countFilter === 'multi' ? 'all' : 'multi'),
              },
              {
                key: 'recent',
                label: 'VISITED LAST 7 DAYS',
                val: stats.recent,
                icon: 'event_repeat',
                bg: 'bg-[#0D9488]',
                ring: 'ring-[#0D9488]',
                selected: countFilter === 'recent',
                onClick: () => resetPage(setCountFilter)(countFilter === 'recent' ? 'all' : 'recent'),
              },
              { key: 'visits', label: 'TOTAL VISITS', val: stats.visits, icon: 'receipt_long', bg: 'bg-[#EA580C]' },
            ]}
          />

          <FilterBar sortOptions={SORT_OPTIONS} sortValue={sortBy} onSortChange={resetPage(setSortBy)}>
            <FilterSearchInput
              value={search}
              onChange={resetPage(setSearch)}
              placeholder="Search vehicle no, driver, transporter, Visit ID..."
            />
            <SearchableSelect
              value={typeFilter}
              onChange={resetPage(setTypeFilter)}
              options={typeOptions}
              allLabel="All Vehicle Types"
              placeholder="Vehicle Type"
            />
            <SearchableSelect
              value={transporterFilter}
              onChange={resetPage(setTransporterFilter)}
              options={transporterOptions}
              allLabel="All Transporters"
              placeholder="Transporter"
            />
            <SearchableSelect
              value={['single', 'multi'].includes(countFilter) ? countFilter : 'all'}
              onChange={resetPage(setCountFilter)}
              options={DRIVER_COUNT_OPTIONS}
              allLabel="Any Number of Drivers"
              placeholder="Drivers"
              searchable={false}
            />
          </FilterBar>

          <DataTable
            minWidth={1100}
            columns={columns}
            rows={rows}
            rowKey={(v) => v.id}
            emptyMessage="No vehicles match the selected filters."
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
