import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { CustomDatePicker } from '../../components/common/CustomDatePicker';
import { useFingerprint } from '../../components/common/FingerprintScanner';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { InvoiceNumberBadge, PoNumberBadge } from '../../components/common/PoNumberBadge';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { getBayDisplay, getSessionBayId, isSameBay } from '../../utils/bayDisplay';
import { BAY_MASTER, getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';
import { bayOpsHistoryService } from '../../services/bayOpsHistoryService';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { BAY_OPS_NAV } from './bayOpsNav';
import { formatQuantityKg } from '../../utils/quantity';

// Special micro-weighment vehicles are verified by the Bay QR Scanner; checking one in here needs an override.
const MANUAL_ENTRY_OVERRIDE_REASONS = [
  'QR slip damaged / unreadable',
  'Driver lost the QR slip',
  'QR scanner not working',
  'System / network issue',
  'Others',
];


export function BayOpsTerminalPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();

  const assignedBayId = getSessionBayId(session) || 'BAY-01';
  const assignedBay = getBayDisplay(assignedBayId);
  const assignedBayObj = BAY_MASTER.find((b) => b.value === assignedBayId) || BAY_MASTER[0];

  // QR slips are scanned by the Bay QR Scanner role; the bay operator finds vehicles by search.
  const entryMode = 'VEHICLE_NUMBER';
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [confirmBayInOpen, setConfirmBayInOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const { verifyFingerprint } = useFingerprint();
  const [manualOverride, setManualOverride] = useState({ active: false, reason: '', other: '' });

  const vehicles = useMemo(
    () => vehicleRegistrationService.getAll(session?.plantId),
    [session?.plantId, refreshTick]
  );

  // Only vehicles allotted to this operator's bay (no un-allotted or other-bay vehicles)
  // Optional allotment-date filter for the vehicle lookup (empty = all dates).
  const [lookupDate, setLookupDate] = useState('');

  const vehicleOptions = useMemo(() => {
    return vehicles
      .filter(
        (v) =>
          v.transactionType === 'normal' &&
          isSameBay(v.allotment?.bayId, assignedBayId) &&
          (!lookupDate || v.allotment?.date === lookupDate)
      )
      .map((v) => {
        const bayTag = ` · ${v.allotment.bayId}`;
        const microTag = v.allotment?.specialWeighment ? ' · Special Micro' : '';
        return {
          value: v.id,
          label: `${v.vehicleNumber} — ${v.txnNumber}${bayTag}${microTag}`,
          searchText: `${v.vehicleNumber} ${v.txnNumber} ${v.allotment?.bayId || ''} ${v.driverName || ''}`,
        };
      });
  }, [vehicles, assignedBayId, lookupDate]);

  const activeRecord = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  const activeInvoice = activeRecord?.invoices?.[0] || null;
  const isSpecialMicro = Boolean(
    activeRecord?.entryReason !== 'loading' && activeRecord?.allotment?.specialWeighment
  );

  // Manual vehicle search for a special micro-weighment vehicle → override with reason.
  const needsQrOverride = isSpecialMicro;
  const overrideReason =
    manualOverride.reason === 'Others' ? manualOverride.other.trim() : manualOverride.reason;
  const overrideOk = !needsQrOverride || (manualOverride.active && Boolean(overrideReason));

  useEffect(() => {
    setManualOverride({ active: false, reason: '', other: '' });
  }, [selectedVehicleId]);

  const handleStartOverride = async () => {
    await verifyFingerprint({
      title: 'Override Authorization',
      message: 'Scan fingerprint to check in a special micro-weighment vehicle without QR',
    });
    setManualOverride({ active: true, reason: '', other: '' });
  };

  const bayMatchOk = !activeRecord?.allotment?.bayId || isSameBay(activeRecord.allotment.bayId, assignedBayId);
  const statusBlocked =
    !activeRecord ||
    activeRecord.status === 'REJECTED' ||
    activeRecord.status === 'COMPLETED' ||
    activeRecord.status === 'AWAITING ALLOTMENT' ||
    activeRecord.status === 'SLOT OVERDUE';
  // The override is offered only once both checks above (bay + status) pass.
  const showOverride = needsQrOverride && bayMatchOk && !statusBlocked;
  const canBayIn = Boolean(activeRecord && bayMatchOk && !statusBlocked && overrideOk);

  const handleConfirmBayIn = () => {
    if (!activeRecord) return;
    setConfirmBayInOpen(false);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const all = vehicleRegistrationService.getAll();
    const updated = all.map((item) =>
      item.id === activeRecord.id ? { ...item, status: 'BAY IN', bayInTime: nowTime } : item
    );
    localStorage.setItem('synthite_uws_vehicle_registrations_v37', JSON.stringify(updated));

    bayOpsHistoryService.addEntry({
      txnNumber: activeRecord.txnNumber,
      vehicleNumber: activeRecord.vehicleNumber,
      vehicleTypeLabel: activeRecord.vehicleTypeLabel || activeRecord.vehicleType,
      bayId: assignedBayId,
      bayName: assignedBayObj?.label || assignedBayId,
      operationType: activeRecord.entryReason || 'unloading',
      specialMicroWeighment: isSpecialMicro,
      entryMethod: entryMode,
      manualOverrideReason: needsQrOverride ? overrideReason : '',
      bayStatus: 'BAY IN',
      operatorName: session?.operatorName || 'Bay Operator',
      driverName: activeRecord.driverName,
      driverPhone: activeRecord.driverPhone,
      poNumber: getInvoicePoNumber(activeInvoice) || '—',
      invoiceNumber: getInvoiceNumber(activeInvoice) || '—',
      materialName: activeInvoice?.materialName || '—',
    });

    showToast({
      variant: 'success',
      title: 'Vehicle Bay In Recorded',
      message: `${activeRecord.vehicleNumber} checked into ${assignedBayId} at ${nowTime}.`,
    });
    setSelectedVehicleId('');
    setRefreshTick((t) => t + 1);
  };

  const handleConfirmReject = () => {
    if (!activeRecord) return;
    // Direct reject: no reason to type — it is filled in from the checks.
    const finalReason = !bayMatchOk
      ? `Wrong bay: allotted to ${activeRecord.allotment?.bayId}, reported at ${assignedBayId}`
      : statusBlocked
        ? `Not eligible for Bay In (status: ${activeRecord.status})`
        : 'Rejected at bay by operator';
    setRejectModalOpen(false);

    bayOpsHistoryService.addEntry({
      txnNumber: activeRecord.txnNumber,
      vehicleNumber: activeRecord.vehicleNumber,
      vehicleTypeLabel: activeRecord.vehicleTypeLabel || activeRecord.vehicleType,
      bayId: assignedBayId,
      bayName: assignedBayObj?.label || assignedBayId,
      operationType: activeRecord.entryReason || 'unloading',
      specialMicroWeighment: isSpecialMicro,
      entryMethod: entryMode,
      bayStatus: 'REJECTED',
      rejectionReason: finalReason,
      operatorName: session?.operatorName || 'Bay Operator',
      driverName: activeRecord.driverName,
      driverPhone: activeRecord.driverPhone,
      poNumber: getInvoicePoNumber(activeInvoice) || '—',
      invoiceNumber: getInvoiceNumber(activeInvoice) || '—',
      materialName: activeInvoice?.materialName || '—',
    });

    showToast({
      variant: 'error',
      title: 'Bay Entry Rejected',
      message: `${activeRecord.vehicleNumber} rejected: ${finalReason}`,
    });
    setSelectedVehicleId('');
    setRefreshTick((t) => t + 1);
  };

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={BAY_OPS_NAV}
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
            <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="font-display text-headline-lg text-ink-primary">
                      Bay In Terminal
                    </h1>
                    <span className="font-mono text-mono-sm font-bold px-2.5 py-0.5 bg-primary text-primary-foreground">
                      {assignedBayId}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-body-sm min-w-0">
                    <Icon name="warehouse" size={16} className="text-primary dark:text-primary-tint shrink-0" />
                    <span className="font-semibold text-ink-primary truncate">{assignedBay?.name || assignedBayId}</span>
                    {assignedBay?.zone && (
                      <span className="text-ink-secondary truncate">· {assignedBay.zone}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/bay-operator/records')}
                  className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
                >
                  <Icon name="receipt_long" size={17} />
                  Bay Entry Records
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT: Vehicle Number Lookup (QR slips are scanned by the Bay QR Scanner) */}
              <section className="lg:col-span-5 uws-card rounded-none p-4 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-2">
                    <Icon name="garage" size={19} className="text-primary dark:text-primary-tint" />
                    <h2 className="font-display text-title-md text-ink-primary font-bold">
                      Vehicle Lookup (Bay In)
                    </h2>
                  </div>
                </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        Allotment Date
                      </label>
                      <CustomDatePicker
                        value={lookupDate}
                        onChange={(v) => {
                          setLookupDate(v || '');
                          setSelectedVehicleId('');
                        }}
                        placeholder="All dates"
                      />
                    </div>
                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        Select Vehicle Number
                      </label>
                      <SearchableSelect
                        value={selectedVehicleId}
                        onChange={(val) => setSelectedVehicleId(val || '')}
                        options={vehicleOptions}
                        placeholder="Search by vehicle number or Visit ID..."
                        searchPlaceholder="Type vehicle number..."
                      />
                    </div>
                  </div>
              </section>

              {/* RIGHT: Vehicle & Bay Eligibility + Bay In / Reject */}
              <section className="lg:col-span-7 uws-card rounded-none p-4 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-2">
                    <Icon name="verified_user" size={19} className="text-primary dark:text-primary-tint" />
                    <h2 className="font-display text-title-md text-ink-primary font-bold">
                      Bay Eligibility & Details
                    </h2>
                  </div>
                  {activeRecord && (
                    <span className="font-mono text-mono-sm font-bold px-2.5 py-0.5 bg-[#FACC15] text-[#0F172A]">
                      {activeRecord.vehicleNumber}
                    </span>
                  )}
                </div>

                {!activeRecord ? (
                  <div className="py-12 text-center text-ink-secondary text-body-sm">
                    Search and select a vehicle number on the left to verify bay allotment and perform Bay In.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Eligibility Banners */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div
                        className={`p-3 border flex items-center gap-2 text-body-sm font-bold ${
                          bayMatchOk
                            ? 'bg-[#16A34A] text-white border-[#16A34A]'
                            : 'bg-[#DC2626] text-white border-[#DC2626]'
                        }`}
                      >
                        <Icon name={bayMatchOk ? 'check_circle' : 'error'} size={18} />
                        <span>
                          Bay Check:{' '}
                          {activeRecord.allotment?.bayId
                            ? bayMatchOk
                              ? `Allotted to ${assignedBayId}`
                              : `Allotted to ${activeRecord.allotment.bayId} (Wrong Bay)`
                            : 'No Bay Allotted'}
                        </span>
                      </div>

                      <div
                        className={`p-3 border flex items-center gap-2 text-body-sm font-bold ${
                          !statusBlocked
                            ? 'bg-[#16A34A] text-white border-[#16A34A]'
                            : 'bg-[#DC2626] text-white border-[#DC2626]'
                        }`}
                      >
                        <Icon name={!statusBlocked ? 'check_circle' : 'error'} size={18} />
                        <span>Status: {activeRecord.status}</span>
                      </div>
                    </div>

                    {/* Special micro-weighment + manual-entry override (one attached card) */}
                    {isSpecialMicro && (
                      <div className="border border-[#7C3AED]">
                        <div className="px-3 h-11 flex items-center gap-2 bg-[#7C3AED] text-white text-body-sm font-bold">
                          <Icon name="sensors" size={18} />
                          <span className="flex-1">Special Microweighment Required at Bay</span>
                          {showOverride && manualOverride.active && overrideReason && (
                            <span className="uws-pill bg-white text-[#7C3AED]">Override Ready</span>
                          )}
                        </div>
                        {showOverride && (
                        <div className="p-3.5 bg-surface-bright space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <div className="w-9 h-9 shrink-0 bg-[#EA580C] text-white flex items-center justify-center">
                                <Icon name="qr_code_scanner" size={18} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-label-sm uppercase font-bold text-ink-primary">QR verification required</div>
                                <div className="text-body-sm text-ink-secondary">
                                  Verified by the Bay QR Scanner. Override with fingerprint to check in by vehicle search.
                                </div>
                              </div>
                            </div>
                            {manualOverride.active ? (
                              <button
                                type="button"
                                onClick={() => setManualOverride({ active: false, reason: '', other: '' })}
                                className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm shrink-0"
                              >
                                <Icon name="undo" size={16} />
                                Cancel Override
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={handleStartOverride}
                                className="h-9 px-4 shrink-0 rounded-none bg-[#EA580C] hover:bg-[#C2410C] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <Icon name="fingerprint" size={16} />
                                Override
                              </button>
                            )}
                          </div>

                          {manualOverride.active && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-border-subtle">
                              <div className={manualOverride.reason === 'Others' ? '' : 'sm:col-span-2'}>
                                <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                                  Reason for Manual Entry <span className="text-status-error">*</span>
                                </label>
                                <SearchableSelect
                                  value={manualOverride.reason}
                                  onChange={(val) => setManualOverride((o) => ({ ...o, reason: val || '' }))}
                                  options={MANUAL_ENTRY_OVERRIDE_REASONS.map((r) => ({ value: r, label: r }))}
                                  placeholder="Select reason..."
                                />
                              </div>
                              {manualOverride.reason === 'Others' && (
                                <div>
                                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                                    Specify Reason <span className="text-status-error">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={manualOverride.other}
                                    onChange={(e) => setManualOverride((o) => ({ ...o, other: e.target.value }))}
                                    placeholder="Enter reason..."
                                    className="uws-input rounded-none h-9 text-body-sm"
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        )}
                      </div>
                    )}

                    {/* Vehicle & Invoice Details — tiles */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-body-sm">
                      {[
                        { label: 'Visit ID', value: activeRecord.txnNumber, tone: 'id' },
                        { label: 'Vehicle Type', value: activeRecord.vehicleTypeLabel || activeRecord.vehicleType },
                        { label: 'Operation', value: activeRecord.entryReason, capitalize: true },
                        { label: 'Driver', value: activeRecord.driverName },
                        { label: 'Material', value: activeInvoice?.materialName },
                        { label: 'Quantity', value: activeInvoice ? formatQuantityKg(activeInvoice.quantity, activeInvoice.unit) : '' },
                      ].map((item) => (
                        <div key={item.label} className="p-3 bg-surface-low border border-border-subtle min-w-0">
                          <div className="text-label-sm uppercase font-bold text-ink-secondary">{item.label}</div>
                          <div
                            className={`mt-1 truncate ${
                              item.tone === 'id'
                                ? 'font-mono font-bold text-primary dark:text-primary-tint'
                                : 'font-semibold text-ink-primary'
                            } ${item.capitalize ? 'capitalize' : ''}`}
                            title={item.value || '—'}
                          >
                            {item.value || '—'}
                          </div>
                        </div>
                      ))}
                      {activeInvoice && (
                        <div className="col-span-2 sm:col-span-3 p-3 bg-surface-low border border-border-subtle flex flex-wrap items-center gap-x-4 gap-y-2">
                          <span className="text-label-sm uppercase font-bold text-ink-secondary">Invoice / PO</span>
                          <InvoiceNumberBadge invoice={activeInvoice} />
                          <PoNumberBadge invoice={activeInvoice} />
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={() => setRejectModalOpen(true)}
                        className="h-9 px-4 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
                      >
                        <Icon name="cancel" size={17} />
                        Reject Bay Entry
                      </button>

                      <button
                        type="button"
                        onClick={() => setConfirmBayInOpen(true)}
                        disabled={!canBayIn}
                        className="h-9 px-5 rounded-none bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
                      >
                        <Icon name="login" size={17} />
                        Confirm Bay In
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>
      </div>

      <ConfirmModal
        open={confirmBayInOpen}
        onClose={() => setConfirmBayInOpen(false)}
        onConfirm={handleConfirmBayIn}
        icon="login"
        variant="primary"
        title="Confirm Vehicle Bay In?"
        description={
          activeRecord
            ? `Check in ${activeRecord.vehicleNumber} (${activeRecord.txnNumber}) to ${assignedBayId}?`
            : ''
        }
        confirmLabel="Confirm Bay In"
      />

      <ConfirmModal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={handleConfirmReject}
        icon="cancel"
        variant="danger"
        title="Reject Bay Entry?"
        description={
          activeRecord
            ? `Do you want to reject Bay In for ${activeRecord.vehicleNumber} (${activeRecord.txnNumber})?`
            : ''
        }
        confirmLabel="Reject"
      />
    </div>
  );
}
