import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatDateTime, formatTime } from '../../utils/dateFormat';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { BayAllotmentDrawer } from '../../drawers/bay-allocator/BayAllotmentDrawer';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { BAY_MASTER } from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { BAY_ALLOCATOR_NAV } from './bayAllocatorNav';

const HOURS = Array.from({ length: 24 }, (_, i) => i);

const BAY_EVENT_COLORS = {
  'BAY-01': 'bg-[#1D4ED8] text-white border-[#1E3A8A]',
  'BAY-02': 'bg-[#0F766E] text-white border-[#115E59]',
  'BAY-03': 'bg-[#0369A1] text-white border-[#075985]',
  'BAY-04': 'bg-[#4F46E5] text-white border-[#3730A3]',
  'BAY-05': 'bg-[#B45309] text-white border-[#78350F]',
  'BAY-06': 'bg-[#0891B2] text-white border-[#155E75]',
};

function addDaysISO(iso, delta) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function BayCalendarPage({ session }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();

  const todayISO = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [bayFilter, setBayFilter] = useState('all');
  const [refreshTick, setRefreshTick] = useState(0);

  // Allotment drawer state
  const [allotModalState, setAllotModalState] = useState({
    isOpen: false,
    record: null,
    time: '',
  });
  // Vehicle picker modal if user clicks future slot without pre-selected vehicle
  const [slotPickerState, setSlotPickerState] = useState({
    isOpen: false,
    time: '',
  });

  const targetVehicleId = searchParams.get('vehicleId');
  const targetVehicle = useMemo(
    () => (targetVehicleId ? vehicleRegistrationService.getById(targetVehicleId) : null),
    [targetVehicleId, refreshTick]
  );

  const awaitingVehicles = useMemo(() => {
    return vehicleRegistrationService
      .getAll(session?.plantId)
      .filter(
        (r) =>
          r.transactionType === 'normal' &&
          (r.status === 'AWAITING ALLOTMENT' || r.status === 'SLOT OVERDUE')
      );
  }, [session?.plantId, refreshTick]);

  const allotments = useMemo(() => {
    return vehicleRegistrationService.getAllotments(session?.plantId, selectedDate, bayFilter);
  }, [session?.plantId, selectedDate, bayFilter, refreshTick]);

  // Group allotments by hour so overlapping events sit side-by-side cleanly
  const allotmentsByHour = useMemo(() => {
    const map = {};
    HOURS.forEach((h) => {
      map[h] = [];
    });
    allotments.forEach((rec) => {
      const hour = parseInt((rec.allotment?.time || '00:00').split(':')[0], 10);
      if (map[hour]) {
        map[hour].push(rec);
      }
    });
    return map;
  }, [allotments]);

  const handleHourSlotClick = (hour) => {
    const timeStr = `${String(hour).padStart(2, '0')}:00`;
    const slotDateTime = new Date(`${selectedDate}T${timeStr}:00`);

    if (slotDateTime <= new Date()) {
      showToast({
        variant: 'warning',
        title: 'Past Time Slot',
        message: 'You can view past allotments, but can only allot future dates and times.',
      });
      return;
    }

    if (targetVehicle) {
      setAllotModalState({ isOpen: true, record: targetVehicle, time: timeStr });
      return;
    }

    if (awaitingVehicles.length === 0) {
      showToast({
        variant: 'info',
        title: 'No Vehicles Awaiting',
        message: 'There are no vehicles currently awaiting allotment.',
      });
      return;
    }

    setSlotPickerState({ isOpen: true, time: timeStr });
  };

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
            {/* Toolbar */}
            <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">
                  Bay Allotment Calendar
                </h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                  {selectedDate} · {allotments.length} ALLOTTED VEHICLE(S)
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => setSelectedDate((d) => addDaysISO(d, -1))}
                    className="h-9 w-9 border border-r-0 border-border-subtle bg-surface-bright hover:bg-surface-low flex items-center justify-center shrink-0"
                    aria-label="Previous day"
                  >
                    <Icon name="chevron_left" size={18} />
                  </button>
                  <div className="w-[145px]">
                    <CustomDatePicker
                      value={selectedDate}
                      onChange={(val) => val && setSelectedDate(val)}
                      hideClear
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
                    className="h-9 w-9 border border-l-0 border-border-subtle bg-surface-bright hover:bg-surface-low flex items-center justify-center shrink-0"
                    aria-label="Next day"
                  >
                    <Icon name="chevron_right" size={18} />
                  </button>
                </div>

                <div className="w-[210px]">
                  <SearchableSelect
                    value={bayFilter}
                    onChange={setBayFilter}
                    options={BAY_MASTER}
                    allLabel="All Bays"
                    placeholder="Filter by Bay"
                  />
                </div>
              </div>
            </div>

            {/* Active Vehicle Allocation Banner */}
            {targetVehicle && (
              <div className="p-3.5 border border-primary/30 bg-secondary-container flex flex-wrap items-center justify-between gap-3">
                <div className="text-body-sm text-primary">
                  {targetVehicle.status === 'SLOT OVERDUE' ? 'Re-allotting' : 'Allocating'}{' '}
                  <strong className="font-mono">{targetVehicle.vehicleNumber}</strong> (
                  {targetVehicle.txnNumber}) — Click any future time slot below to{' '}
                  {targetVehicle.status === 'SLOT OVERDUE' ? 're-allot' : 'allot'} bay & time.
                </div>
                <button
                  type="button"
                  onClick={() => setSearchParams({})}
                  className="uws-btn-secondary rounded-none px-3 text-body-sm"
                >
                  Clear Selection
                </button>
              </div>
            )}

            {/* Google/Outlook-Style Timeline Grid */}
            <div className="uws-card rounded-none overflow-hidden">
              <div className="divide-y divide-border-subtle bay-calendar-grid">
                {HOURS.map((hour) => {
                  const hourLabel = `${String(hour).padStart(2, '0')}:00`;
                  const slotItems = allotmentsByHour[hour] || [];
                  const isPastSlot = new Date(`${selectedDate}T${hourLabel}:00`) <= new Date();

                  return (
                    <div key={hour} className="flex min-h-[60px]">
                      {/* Time Axis */}
                      <div className="w-20 shrink-0 px-3 py-2 bg-surface-low border-r border-border-subtle bay-calendar-time-axis font-mono text-mono-sm text-ink-secondary flex items-start justify-end">
                        {hourLabel}
                      </div>

                      {/* Slot Area — overlapping events rendered side-by-side */}
                      <div
                        onClick={() => handleHourSlotClick(hour)}
                        className={`flex-1 p-1.5 flex flex-wrap gap-1.5 items-stretch transition-colors ${
                          isPastSlot
                            ? 'bg-surface/60 cursor-not-allowed'
                            : 'bg-surface-bright hover:bg-secondary-container/25 cursor-pointer'
                        }`}
                      >
                        {slotItems.map((rec) => {
                          const colorClass =
                            BAY_EVENT_COLORS[rec.allotment?.bayId] ||
                            'bg-primary text-white border-primary';
                          return (
                            <button
                              key={rec.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/bay-allocator/vehicle-listing/${rec.id}`);
                              }}
                              className={`flex-1 min-w-[130px] max-w-[220px] px-2.5 py-1.5 border text-left transition-opacity hover:opacity-90 ${colorClass}`}
                              title={`${rec.vehicleNumber} · ${rec.allotment?.bayId} · ${formatTime(rec.allotment?.time)}`}
                            >
                              <div className="font-mono text-mono-md font-bold truncate">
                                {rec.vehicleNumber}
                              </div>
                              <div className="font-mono text-mono-sm text-white/90 truncate">
                                {rec.allotment?.bayId} · {formatTime(rec.allotment?.time)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Vehicle Picker Modal when clicking future slot without pre-selected vehicle */}
      {slotPickerState.isOpen && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Select Vehicle to Allot"
        >
          <div
            className="fixed inset-0"
            onClick={() => setSlotPickerState({ isOpen: false, time: '' })}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-[420px] bg-surface-bright border border-ink-primary rounded-none shadow-2xl overflow-hidden animate-modal-in">
            <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
              <span className="font-display text-title-md font-bold">
                Select Vehicle ({formatDateTime(selectedDate, slotPickerState.time)})
              </span>
              <button
                type="button"
                onClick={() => setSlotPickerState({ isOpen: false, time: '' })}
                className="uws-close-btn"
              >
                <Icon name="close" size={18} />
              </button>
            </header>

            <div className="p-4 max-h-[340px] overflow-y-auto divide-y divide-border-subtle">
              {awaitingVehicles.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setSlotPickerState({ isOpen: false, time: '' });
                    setAllotModalState({
                      isOpen: true,
                      record: v,
                      time: slotPickerState.time,
                    });
                  }}
                  className="w-full py-2.5 px-2 text-left hover:bg-secondary-container flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-mono font-bold text-primary">{v.vehicleNumber}</div>
                    <div className="text-body-sm text-ink-secondary capitalize">
                      {v.entryReason} · {(v.invoices?.[0]?.materialName) || '—'}
                    </div>
                    <InvoiceRefBadges invoice={v.invoices?.[0]} className="mt-0.5" />
                  </div>
                  <Icon name="arrow_forward" size={18} className="text-primary" />
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Allotment Drawer */}
      <BayAllotmentDrawer
        isOpen={allotModalState.isOpen}
        record={allotModalState.record}
        session={session}
        initialDate={selectedDate}
        initialTime={allotModalState.time}
        initialBayId={bayFilter !== 'all' ? bayFilter : undefined}
        onClose={() => setAllotModalState({ isOpen: false, record: null, time: '' })}
        onAllotted={() => {
          setRefreshTick((t) => t + 1);
          if (targetVehicleId) setSearchParams({});
        }}
      />
    </div>
  );
}
