import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { FilterBar, FilterSearchInput } from '../../components/common/FilterBar';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { Pagination } from '../../components/common/Pagination';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { StatusBadge } from '../../components/common/StatusBadge';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { mediaGalleryService } from '../../services/mediaGalleryService';
import { formatDateTime } from '../../utils/dateFormat';
import { sortRows } from '../../utils/sortRows';
import { ADMIN_NAV } from './adminNav';

const SORT_OPTIONS = [
  { value: 'default', label: 'Latest First' },
  { value: 'oldest', label: 'Oldest First', get: (r) => r.timestamp, dir: 'asc' },
  { value: 'operator_asc', label: 'Operator (A–Z)', get: (r) => r.operator, dir: 'asc' },
];

const MEDIA_TYPE_OPTIONS = [
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Videos' },
];

export function AdminGalleriesRecordingsPage({ session }) {
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();

  const allItems = useMemo(() => {
    const imgs = mediaGalleryService.getGalleryItems().map((i) => ({ ...i, mediaType: 'image' }));
    const vids = mediaGalleryService.getRecordingItems().map((i) => ({ ...i, mediaType: 'video' }));
    return [...imgs, ...vids].sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, []);

  const operators = useMemo(
    () => ['All Operators', ...new Set(allItems.map((i) => i.operator))],
    [allItems]
  );

  const [activeOperator, setActiveOperator] = useState('All Operators');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [mediaTypeFilter, setMediaTypeFilter] = useState('');
  const [sortBy, setSortBy] = useState(SORT_OPTIONS[0].value);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [previewItem, setPreviewItem] = useState(null);

  const resetPage = (setter) => (val) => {
    setter(val);
    setCurrentPage(1);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((item) => {
      if (activeOperator !== 'All Operators' && item.operator !== activeOperator) return false;
      const d = item.timestamp.slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (endDate && d > endDate) return false;
      if (mediaTypeFilter && item.mediaType !== mediaTypeFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.cameraId.toLowerCase().includes(q) ||
        item.vehicleNumber.toLowerCase().includes(q) ||
        (item.visitId || '').toLowerCase().includes(q)
      );
    });
  }, [allItems, activeOperator, search, fromDate, endDate, mediaTypeFilter]);

  const sorted = useMemo(() => sortRows(filtered, sortBy, SORT_OPTIONS), [filtered, sortBy]);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={ADMIN_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 overflow-y-auto min-w-0 p-4 lg:p-6">
          <div className="max-w-content w-full mx-auto space-y-4">
            {/* Operator-wise Tabs at Top (matching Users & Roles tab bar) */}
            <div className="uws-card rounded-none p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {operators.map((op) => {
                  const active = op === activeOperator;
                  const count =
                    op === 'All Operators'
                      ? allItems.length
                      : allItems.filter((i) => i.operator === op).length;
                  return (
                    <button
                      key={op}
                      type="button"
                      onClick={() => resetPage(setActiveOperator)(op)}
                      className={`h-9 px-4 rounded-none font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-primary text-primary-foreground border border-primary'
                          : 'uws-btn-secondary'
                      }`}
                    >
                      {op}
                      <span
                        className={`font-mono text-[11px] font-bold px-1.5 leading-5 ${
                          active
                            ? 'bg-white/20 text-primary-foreground'
                            : 'bg-surface-medium text-ink-primary'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter Bar (Search + Dates + All / Images / Videos + Visit ID + Sort) */}
            <FilterBar
              sortOptions={SORT_OPTIONS}
              sortValue={sortBy}
              onSortChange={resetPage(setSortBy)}
            >
              <FilterSearchInput
                value={search}
                onChange={resetPage(setSearch)}
                placeholder="Search ID, Visit ID, vehicle, camera..."
              />
              <CustomDatePicker
                value={fromDate}
                onChange={resetPage(setFromDate)}
                maxDate={endDate || undefined}
                placeholder="From date"
              />
              <CustomDatePicker
                value={endDate}
                onChange={resetPage(setEndDate)}
                minDate={fromDate || undefined}
                placeholder="End date"
              />
              <SearchableSelect
                value={mediaTypeFilter}
                onChange={resetPage(setMediaTypeFilter)}
                options={MEDIA_TYPE_OPTIONS}
                allLabel="All (Images & Videos)"
                placeholder="Media Type"
                searchable={false}
              />
            </FilterBar>

            {paged.length === 0 ? (
              <div className="uws-card rounded-none p-10 text-center text-ink-secondary">
                No images or recordings match the selected filters.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {paged.map((item) => {
                  const isVideo = item.mediaType === 'video';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreviewItem(item)}
                      className="group uws-card rounded-none overflow-hidden text-left hover:border-primary transition-colors cursor-pointer flex flex-col"
                    >
                      <div className="relative aspect-[16/9] bg-[#0F172A] overflow-hidden border-b border-border-subtle">
                        <img
                          src={item.src}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                        />
                        {/* Hover Overlay: shows whether Visit ID is attached */}
                        <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity duration-200 p-3 flex flex-col justify-between">
                          <div className="flex items-center justify-between gap-2">
                            <StatusBadge variant={item.visitId ? 'success' : 'orange'}>
                              {item.visitId ? `Visit: ${item.visitId}` : 'No Visit ID Attached'}
                            </StatusBadge>
                            <Icon
                              name={isVideo ? 'play_circle' : 'visibility'}
                              size={20}
                              className="text-white shrink-0"
                            />
                          </div>
                          <div className="text-white space-y-0.5">
                            <div className="font-mono text-[11px] text-[#FACC15] font-bold">
                              {item.operator} · {item.cameraId}
                              {isVideo ? ` · ${item.duration}` : ''}
                            </div>
                            <div className="text-[12px] font-semibold truncate">{item.title}</div>
                          </div>
                        </div>
                      </div>

                      <div className="p-3 space-y-1.5 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11.5px] font-bold text-primary dark:text-primary-tint">
                            {item.id}
                          </span>
                          <span className="font-mono text-[11px] text-ink-secondary">
                            {item.operator}
                          </span>
                        </div>
                        <div className="text-body-sm font-semibold text-ink-primary truncate">
                          {item.title}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11.5px] font-mono text-ink-secondary pt-1">
                          <span>{item.vehicleNumber}</span>
                          <span>{formatDateTime(item.timestamp)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {filtered.length > 0 && (
              <Pagination
                totalItems={filtered.length}
                currentPage={currentPage}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setCurrentPage(1);
                }}
              />
            )}
          </div>
        </main>
      </div>

      {previewItem &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={previewItem.title}
            onClick={() => setPreviewItem(null)}
          >
            <div
              className="w-full max-w-2xl bg-surface-bright border border-border-subtle shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon
                    name={previewItem.mediaType === 'video' ? 'videocam' : 'photo_library'}
                    size={20}
                  />
                  <h2 className="font-display text-title-md font-bold truncate">
                    {previewItem.title} — {previewItem.id}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="uws-close-btn"
                  aria-label="Close modal"
                >
                  <Icon name="close" size={18} />
                </button>
              </header>

              <div className="p-5 space-y-4">
                <div className="relative aspect-[16/9] bg-[#0F172A] border border-border-subtle overflow-hidden">
                  <img
                    src={previewItem.src}
                    alt={previewItem.title}
                    className="w-full h-full object-contain"
                  />
                  {previewItem.mediaType === 'video' && (
                    <div className="absolute bottom-3 left-3 right-3 bg-black/75 px-3 py-2 flex items-center justify-between text-white font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1.5">
                        <Icon name="play_arrow" size={16} />
                        00:00 / {previewItem.duration}
                      </span>
                      <span>{previewItem.cameraId}</span>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-body-sm">
                  <div className="p-2.5 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Visit ID
                    </div>
                    <div className="mt-1">
                      <StatusBadge variant={previewItem.visitId ? 'success' : 'orange'}>
                        {previewItem.visitId || 'No Visit ID Attached'}
                      </StatusBadge>
                    </div>
                  </div>
                  <div className="p-2.5 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Operator
                    </div>
                    <div className="font-semibold text-ink-primary mt-1">
                      {previewItem.operator}
                    </div>
                  </div>
                  <div className="p-2.5 bg-surface-low border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono font-bold text-ink-secondary">
                      Camera & Vehicle
                    </div>
                    <div className="font-mono text-ink-primary mt-1">
                      {previewItem.cameraId} · {previewItem.vehicleNumber}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
