import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { PoNumberBadge } from '../../components/common/PoNumberBadge';
import { QrScannerViewport } from '../../components/common/QrScannerViewport';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { BAY_MASTER } from '../../models/vehicleRegistrationModel';
import { bayOpsHistoryService } from '../../services/bayOpsHistoryService';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { BAY_OPS_NAV } from './bayOpsNav';

const BAY_REJECT_REASONS = [
  { value: 'Wrong bay allotment', label: 'Wrong bay allotment' },
  { value: 'Bay currently occupied / full', label: 'Bay currently occupied / full' },
  { value: 'Weighment pending before Bay In', label: 'Weighment pending before Bay In' },
  { value: 'Documentation / PO mismatch', label: 'Documentation / PO mismatch' },
  { value: 'Safety / PPE non-compliance', label: 'Safety / PPE non-compliance' },
  { value: 'Others', label: 'Others' },
];

export function BayOpsTerminalPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();

  const assignedBayId = session?.assignedBayId || 'BAY-01';
  const assignedBayObj = BAY_MASTER.find((b) => b.value === assignedBayId) || BAY_MASTER[0];

  const [entryMode, setEntryMode] = useState('VEHICLE_NUMBER'); // 'VEHICLE_NUMBER' | 'QR'
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [isQrScanning, setIsQrScanning] = useState(false);
  const [qrDetected, setQrDetected] = useState('');
  const [confirmBayInOpen, setConfirmBayInOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectOther, setRejectOther] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const vehicles = useMemo(
    () => vehicleRegistrationService.getAll(session?.plantId),
    [session?.plantId, refreshTick]
  );

  // Vehicles eligible or allotted to this Bay (or all normal vehicles so wrong-bay can be flagged)
  const vehicleOptions = useMemo(() => {
    return vehicles
      .filter((v) => v.transactionType === 'normal')
      .map((v) => {
        const bayTag = v.allotment?.bayId ? ` · ${v.allotment.bayId}` : ' · No Bay';
        const microTag = v.allotment?.specialWeighment ? ' · Special Micro' : '';
        return {
          value: v.id,
          label: `${v.vehicleNumber} — ${v.txnNumber}${bayTag}${microTag}`,
          searchText: `${v.vehicleNumber} ${v.txnNumber} ${v.allotment?.bayId || ''} ${v.driverName || ''}`,
        };
      });
  }, [vehicles]);

  const activeRecord = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  const activeInvoice = activeRecord?.invoices?.[0] || null;
  const isSpecialMicro = Boolean(
    activeRecord?.entryReason !== 'loading' && activeRecord?.allotment?.specialWeighment
  );

  const bayMatchOk = !activeRecord?.allotment?.bayId || activeRecord.allotment.bayId === assignedBayId;
  const statusBlocked =
    !activeRecord ||
    activeRecord.status === 'REJECTED' ||
    activeRecord.status === 'COMPLETED' ||
    activeRecord.status === 'AWAITING ALLOTMENT' ||
    activeRecord.status === 'SLOT OVERDUE';
  const canBayIn = Boolean(activeRecord && bayMatchOk && !statusBlocked);

  const handleScanQr = () => {
    setIsQrScanning(true);
    setTimeout(() => {
      const bayMatches = vehicles.filter(
        (v) => v.transactionType === 'normal' && v.allotment?.bayId === assignedBayId
      );
      const pool = bayMatches.length > 0 ? bayMatches : vehicles.filter((v) => v.transactionType === 'normal');
      const picked = pool[Math.floor(Math.random() * pool.length)];
      setIsQrScanning(false);
      if (!picked) {
        showToast({
          variant: 'warning',
          title: 'No Vehicle Found',
          message: 'No matching QR vehicle found.',
        });
        return;
      }
      setSelectedVehicleId(picked.id);
      setQrDetected(`UWS-QR-${picked.txnNumber?.replace('SYN-', '')}-${assignedBayId}`);
      showToast({
        variant: 'success',
        title: 'QR Scanned',
        message: `Detected ${picked.vehicleNumber} (${picked.txnNumber}).`,
      });
    }, 900);
  };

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
      bayStatus: 'BAY IN',
      operatorName: session?.operatorName || 'Bay Operator',
      driverName: activeRecord.driverName,
      driverPhone: activeRecord.driverPhone,
      poNumber: activeInvoice?.poNumber || activeInvoice?.ocrPoNumber || '—',
      materialName: activeInvoice?.materialName || '—',
    });

    showToast({
      variant: 'success',
      title: 'Vehicle Bay In Recorded',
      message: `${activeRecord.vehicleNumber} checked into ${assignedBayId} at ${nowTime}.`,
    });
    setSelectedVehicleId('');
    setQrDetected('');
    setRefreshTick((t) => t + 1);
  };

  const handleConfirmReject = () => {
    if (!activeRecord) return;
    if (!rejectReason) {
      showToast({
        variant: 'warning',
        title: 'Reason Required',
        message: 'Select a rejection reason.',
      });
      return;
    }
    if (rejectReason === 'Others' && !rejectOther.trim()) {
      showToast({
        variant: 'warning',
        title: 'Other Reason Required',
        message: 'Enter the custom rejection reason.',
      });
      return;
    }
    const finalReason = rejectReason === 'Others' ? rejectOther.trim() : rejectReason;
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
      poNumber: activeInvoice?.poNumber || activeInvoice?.ocrPoNumber || '—',
      materialName: activeInvoice?.materialName || '—',
    });

    showToast({
      variant: 'error',
      title: 'Bay Entry Rejected',
      message: `${activeRecord.vehicleNumber} rejected: ${finalReason}`,
    });
    setRejectReason('');
    setRejectOther('');
    setSelectedVehicleId('');
    setQrDetected('');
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

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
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
                  <div className="font-mono text-mono-sm text-ink-secondary mt-0.5">
                    ASSIGNED BAY: {assignedBayObj?.label || assignedBayId} · NO OCR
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
              {/* LEFT: Vehicle Number Lookup OR QR Scan (NO OCR) */}
              <section className="lg:col-span-5 uws-card rounded-none p-4 space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div className="flex items-center gap-2">
                    <Icon name="garage" size={19} className="text-primary dark:text-primary-tint" />
                    <h2 className="font-display text-title-md text-ink-primary font-bold">
                      Vehicle Lookup (Bay In)
                    </h2>
                  </div>
                </div>

                {/* Mode Switch: Vehicle Number | QR */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEntryMode('VEHICLE_NUMBER')}
                    className={`h-9 px-3 rounded-none text-body-sm font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      entryMode === 'VEHICLE_NUMBER'
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface-bright text-ink-primary border-border-subtle hover:bg-surface-low'
                    }`}
                  >
                    <Icon name="directions_car" size={16} />
                    Vehicle Number
                  </button>
                  <button
                    type="button"
                    onClick={() => setEntryMode('QR')}
                    className={`h-9 px-3 rounded-none text-body-sm font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                      entryMode === 'QR'
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-surface-bright text-ink-primary border-border-subtle hover:bg-surface-low'
                    }`}
                  >
                    <Icon name="qr_code_scanner" size={16} />
                    Scan QR
                  </button>
                </div>

                {entryMode === 'VEHICLE_NUMBER' ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        Select Vehicle Number
                      </label>
                      <SearchableSelect
                        value={selectedVehicleId}
                        onChange={(val) => {
                          setSelectedVehicleId(val || '');
                          setQrDetected('');
                        }}
                        options={vehicleOptions}
                        placeholder="Search by vehicle number or Visit ID..."
                        searchPlaceholder="Type vehicle number..."
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <QrScannerViewport
                      isScanning={isQrScanning}
                      qrText={qrDetected}
                      idleLabel="Ready to scan vehicle QR slip"
                    />
                    <button
                      type="button"
                      onClick={handleScanQr}
                      disabled={isQrScanning}
                      className="w-full uws-btn-primary rounded-none h-9 text-body-sm"
                    >
                      <Icon name="qr_code_scanner" size={17} />
                      {isQrScanning ? 'Scanning QR...' : 'Scan Vehicle QR'}
                    </button>
                  </div>
                )}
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
                    Select a vehicle number or scan a QR slip on the left to verify bay allotment and perform Bay In.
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

                    {isSpecialMicro && (
                      <div className="p-3 border flex items-center gap-2 text-body-sm font-bold bg-[#7C3AED] text-white border-[#7C3AED]">
                        <Icon name="sensors" size={18} />
                        <span>Special Microweighment Required at Bay</span>
                      </div>
                    )}

                    {/* Vehicle & Invoice Details */}
                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-body-sm p-3.5 border border-border-subtle bg-surface-low">
                      <div>
                        <dt className="text-[11px] uppercase font-bold text-ink-secondary">Visit ID</dt>
                        <dd className="font-mono font-bold text-primary dark:text-primary-tint mt-0.5">
                          {activeRecord.txnNumber}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase font-bold text-ink-secondary">Vehicle Type</dt>
                        <dd className="text-ink-primary font-medium mt-0.5">
                          {activeRecord.vehicleTypeLabel || activeRecord.vehicleType}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase font-bold text-ink-secondary">Operation</dt>
                        <dd className="capitalize font-semibold text-ink-primary mt-0.5">
                          {activeRecord.entryReason}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[11px] uppercase font-bold text-ink-secondary">Driver</dt>
                        <dd className="text-ink-primary font-medium mt-0.5">
                          {activeRecord.driverName}
                        </dd>
                      </div>
                      {activeInvoice && (
                        <>
                          <div>
                            <dt className="text-[11px] uppercase font-bold text-ink-secondary">Invoice Number</dt>
                            <dd className="mt-0.5">
                              <PoNumberBadge invoice={activeInvoice} />
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[11px] uppercase font-bold text-ink-secondary">Material</dt>
                            <dd className="text-ink-primary font-medium mt-0.5">
                              {activeInvoice.materialName || '—'}
                            </dd>
                          </div>
                        </>
                      )}
                    </dl>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-border-subtle">
                      <button
                        type="button"
                        onClick={() => {
                          setRejectReason('');
                          setRejectOther('');
                          setRejectModalOpen(true);
                        }}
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
            ? `Reject Bay In for ${activeRecord.vehicleNumber} (${activeRecord.txnNumber})?`
            : ''
        }
        confirmLabel="Confirm Reject"
      >
        <div className="space-y-3">
          <div>
            <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
              Rejection Reason
            </label>
            <SearchableSelect
              value={rejectReason}
              onChange={(val) => setRejectReason(val || '')}
              options={BAY_REJECT_REASONS}
              includeAllOption={false}
              placeholder="Select rejection reason..."
              searchable={false}
            />
          </div>
          {rejectReason === 'Others' && (
            <div>
              <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                Specify Reason
              </label>
              <input
                type="text"
                value={rejectOther}
                onChange={(e) => setRejectOther(e.target.value)}
                placeholder="Enter custom reason..."
                className="uws-input rounded-none h-9 text-body-sm"
              />
            </div>
          )}
        </div>
      </ConfirmModal>
    </div>
  );
}
