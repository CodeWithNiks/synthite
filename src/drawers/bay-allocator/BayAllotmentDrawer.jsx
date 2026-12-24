import React, { useEffect, useMemo, useState } from 'react';
import { formatDate, formatDateTime, formatTime } from '../../utils/dateFormat';
import { BaseDrawer } from '../common/BaseDrawer';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { Icon } from '../../components/common/Icon';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { BAY_MASTER } from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { formatQuantityKg } from '../../utils/quantity';

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function getNextHourTime() {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return `${String(d.getHours()).padStart(2, '0')}:00`;
}

export function BayAllotmentDrawer({
  isOpen,
  record: activeRecord,
  session,
  initialDate,
  initialTime,
  initialBayId,
  onClose,
  onAllotted,
}) {
  const { showToast } = useToast();
  const todayISO = getTodayISO();

  const [bayId, setBayId] = useState(initialBayId || '');
  const [date, setDate] = useState(initialDate || todayISO);
  const [time, setTime] = useState(initialTime || getNextHourTime());
  const [specialWeighment, setSpecialWeighment] = useState(false);
  // Keep the last record so the drawer content stays visible while it slides out.
  const [lastRecord, setLastRecord] = useState(activeRecord);
  useEffect(() => {
    if (activeRecord) setLastRecord(activeRecord);
  }, [activeRecord]);
  const record = activeRecord || lastRecord;

  const isReallot =
    record?.allocatorStatus === 'SLOT OVERDUE' || record?.status === 'SLOT OVERDUE';
  const isUpdate = !isReallot && Boolean(record?.allotment);

  useEffect(() => {
    if (!isOpen) return;
    setBayId(initialBayId || record?.allotment?.bayId || '');
    const isOverdue =
      record?.allocatorStatus === 'SLOT OVERDUE' || record?.status === 'SLOT OVERDUE';
    setDate(initialDate || (isOverdue ? todayISO : record?.allotment?.date) || todayISO);
    setTime(initialTime || (isOverdue ? getNextHourTime() : record?.allotment?.time) || getNextHourTime());
    setSpecialWeighment(Boolean(record?.allotment?.specialWeighment));
  }, [isOpen, record, initialDate, initialTime, initialBayId, todayISO]);

  const bayConflicts = useMemo(() => {
    if (!isOpen || !date || !bayId) return [];
    return vehicleRegistrationService
      .getAllotments(session?.plantId, date, bayId)
      .filter((item) => item.id !== record?.id)
      .sort((a, b) => (a.allotment?.time || '').localeCompare(b.allotment?.time || ''));
  }, [isOpen, session?.plantId, date, bayId, record?.id]);

  const activeInvoice = (record?.invoices || [])[(record?.invoices || []).length - 1] || {};

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!bayId || !date || !time) {
      showToast({
        variant: 'warning',
        title: 'Allotment Incomplete',
        message: 'Select bay, date, and time.',
      });
      return;
    }

    const selectedDateTime = new Date(`${date}T${time}:00`);
    if (selectedDateTime <= new Date()) {
      showToast({
        variant: 'error',
        title: 'Invalid Time',
        message: 'Allotted date and time must be in the future.',
      });
      return;
    }

    const bayObj = BAY_MASTER.find((b) => b.value === bayId) || BAY_MASTER[0];
    const updated = vehicleRegistrationService.allotVehicle(
      record.id,
      {
        bayId: bayObj.value,
        bayName: bayObj.label,
        date,
        time,
        specialWeighment,
      },
      session
    );

    showToast({
      variant: 'success',
      title: isReallot ? 'Bay Re-allotted' : isUpdate ? 'Allocation Updated' : 'Bay Allotted',
      message: `${updated.vehicleNumber} → ${bayObj.value} at ${formatDateTime(date, time)}.`,
    });

    onAllotted?.(updated);
    onClose();
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="event_available"
      title={isReallot ? 'Re-allot Time & Bay' : isUpdate ? 'Update Allocation' : 'Allot Bay & Time'}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            Cancel
          </button>
          <button type="submit" className="uws-btn-primary rounded-none h-9 px-4 text-body-sm">
            <Icon name="check" size={17} />
            {isReallot ? 'Confirm Re-allotment' : isUpdate ? 'Update Allocation' : 'Confirm Allotment'}
          </button>
        </>
      }
    >
      {record && (
        <>
          {/* Vehicle Summary */}
          <section className="uws-card rounded-none p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-mono-md font-bold text-primary">
                {record.vehicleNumber}
              </span>
              <span className="font-mono text-mono-sm text-ink-secondary">
                {record.txnNumber}
              </span>
            </div>
            <InvoiceRefBadges invoice={activeInvoice} />
            <div className="text-body-sm text-ink-secondary flex flex-wrap gap-x-4 gap-y-1">
              <span className="capitalize">
                Reason: <strong className="text-ink-primary">{record.entryReason}</strong>
              </span>
              {activeInvoice.materialName && (
                <span>
                  Material:{' '}
                  <strong className="text-ink-primary">
                    {activeInvoice.materialName} ({formatQuantityKg(activeInvoice.quantity, activeInvoice.unit)})
                  </strong>
                </span>
              )}
            </div>
          </section>

          {/* Allotment Form */}
          <section className="uws-card rounded-none p-4 space-y-4">
            <div>
              <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                Allotted Bay
              </label>
              <SearchableSelect
                value={bayId}
                onChange={setBayId}
                options={BAY_MASTER}
                placeholder="Select bay"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                  Allotted Date
                </label>
                <CustomDatePicker
                  value={date}
                  onChange={setDate}
                  minDate={todayISO}
                  placeholder="Select future date"
                />
              </div>

              <div>
                <label
                  htmlFor="allotTimeInput"
                  className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                >
                  Allotted Time
                </label>
                <input
                  id="allotTimeInput"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="uws-input rounded-none h-9 font-mono text-mono-md"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={specialWeighment}
                onChange={(e) => setSpecialWeighment(e.target.checked)}
                className="w-4 h-4 rounded-none border-border-strong text-primary"
              />
              <span className="text-body-md font-medium text-ink-primary">
                Special Micro-Weighment Needed
              </span>
            </label>
          </section>

          {/* Other Vehicles Allotted for This Bay & Date */}
          <section className="uws-card rounded-none p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-label-lg text-ink-primary">
                Other Allotments ({bayId} · {formatDate(date)})
              </span>
              <span className="font-mono text-mono-sm text-ink-secondary">
                {bayConflicts.length}
              </span>
            </div>

            {bayConflicts.length === 0 ? (
              <div className="text-body-sm text-ink-secondary py-2">
                No other vehicles allotted to {bayId} on {formatDate(date)}.
              </div>
            ) : (
              <div className="space-y-1.5">
                {bayConflicts.map((item) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 bg-surface border border-border-subtle flex items-center justify-between gap-2 text-body-sm"
                  >
                    <span className="font-mono font-semibold text-ink-primary">
                      {item.vehicleNumber}
                    </span>
                    <div className="flex items-center gap-2">
                      {item.allotment?.specialWeighment && (
                        <span className="px-1.5 py-0.5 bg-secondary-container text-primary font-mono text-mono-sm">
                          MICRO
                        </span>
                      )}
                      <span className="font-mono text-mono-sm text-primary font-semibold">
                        {formatTime(item.allotment?.time)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </BaseDrawer>
  );
}
