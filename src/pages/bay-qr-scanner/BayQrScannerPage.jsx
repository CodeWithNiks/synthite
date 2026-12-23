import React, { useEffect, useMemo, useState } from 'react';
import { formatTime } from '../../utils/dateFormat';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { INSIDE_COMPANIES } from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { weighbridgeRecordsService } from '../../services/weighbridgeRecordsService';
import { PoNumberBadge } from '../../components/common/PoNumberBadge';

function evaluateBayQrScannerStatus(record) {
  if (!record) return { ok: false, label: 'FALSE' };
  const blocked = ['SUSPICIOUS TRANSACTION', 'COMPLETED', 'SLOT OVERDUE', 'EXITED'];
  if (blocked.includes(record.status)) {
    return { ok: false, label: 'FALSE' };
  }
  return { ok: true, label: 'OK' };
}

function getCompanyLabel(code) {
  const found = INSIDE_COMPANIES.find((c) => c.value === code);
  return found ? found.label : code || '—';
}

export function BayQrScannerPage({ session }) {
  const { showToast } = useToast();

  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [manualQrInput, setManualQrInput] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastAction, setLastAction] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const plantVehicles = useMemo(
    () => vehicleRegistrationService.getAll(session?.plantId),
    [session?.plantId, lastAction]
  );

  const weighbridgeRecords = useMemo(() => weighbridgeRecordsService.getAll(), [lastAction]);

  useEffect(() => {
    if (!confirmOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setConfirmOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmOpen]);

  const handleScanQr = async () => {
    setIsScanning(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 450));
      const okPool = plantVehicles.filter((v) => evaluateBayQrScannerStatus(v).ok);
      const errPool = plantVehicles.filter((v) => !evaluateBayQrScannerStatus(v).ok);
      const shouldPass = Math.random() < 0.8;

      let chosen = null;
      if (shouldPass && okPool.length > 0) {
        chosen = okPool[Math.floor(Math.random() * okPool.length)];
      } else if (!shouldPass && errPool.length > 0) {
        chosen = errPool[Math.floor(Math.random() * errPool.length)];
      } else if (plantVehicles.length > 0) {
        chosen = plantVehicles[Math.floor(Math.random() * plantVehicles.length)];
      }

      if (!chosen) return;
      const qrCode = `UWS-QR-${(chosen.txnNumber || 'Visit ID').replace('SYN-', '')}`;
      setManualQrInput(qrCode);
      setScanResult({
        qrCode,
        record: chosen,
        check: evaluateBayQrScannerStatus(chosen),
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleManualLookup = (e) => {
    e.preventDefault();
    const q = manualQrInput.trim().toUpperCase();
    if (!q) return;

    const matched = plantVehicles.find(
      (v) =>
        (v.txnNumber || '').toUpperCase().includes(q.replace('UWS-QR-', '')) ||
        (v.vehicleNumber || '').toUpperCase() === q
    );

    setScanResult({
      qrCode: q,
      record: matched || null,
      check: evaluateBayQrScannerStatus(matched),
    });
  };

  const handleStartBayAction = () => {
    if (!scanResult?.record || !scanResult?.check?.ok) return;
    setConfirmOpen(false);

    const rec = scanResult.record;
    const isCurrentlyInBay = rec.status === 'BAY IN';
    const nextStatus = isCurrentlyInBay ? 'BAY OUT' : 'BAY IN';
    const nowTime = new Date().toTimeString().slice(0, 5);

    const all = vehicleRegistrationService.getAll();
    const updated = all.map((item) => {
      if (item.id !== rec.id) return item;
      return {
        ...item,
        status: nextStatus,
        bayInTime: isCurrentlyInBay ? item.bayInTime : nowTime,
        bayOutTime: isCurrentlyInBay ? nowTime : item.bayOutTime,
      };
    });
    localStorage.setItem('synthite_uws_vehicle_registrations_v25', JSON.stringify(updated));

    showToast({
      variant: 'success',
      title: isCurrentlyInBay ? 'Bay Out Recorded' : 'Bay Allocation Started',
      message: `${rec.vehicleNumber} updated to ${nextStatus}.`,
    });

    setLastAction({
      vehicleNumber: rec.vehicleNumber,
      status: nextStatus,
      time: nowTime,
    });
    setScanResult(null);
    setManualQrInput('');
  };

  const rec = scanResult?.record || null;
  const statusOk = Boolean(scanResult?.check?.ok);
  const isBayIn = rec?.status === 'BAY IN';

  const wbRecord = useMemo(() => {
    if (!rec) return null;
    return (
      weighbridgeRecords.find(
        (w) =>
          (rec.txnNumber && w.txnNumber === rec.txnNumber) ||
          (rec.vehicleNumber && w.vehicleNumber === rec.vehicleNumber)
      ) || null
    );
  }, [rec, weighbridgeRecords]);

  return (
    <div className="min-h-screen lg:h-screen bg-surface text-ink-primary flex flex-col lg:overflow-hidden">
      <Navbar session={session} />

      <main className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 lg:p-6">
        <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto flex flex-col gap-3">
          {/* Header Row */}
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Icon name="qr_code_scanner" size={20} className="text-primary dark:text-primary-tint shrink-0" />
              <h1 className="font-display text-title-lg sm:text-headline-md text-ink-primary">
                Bay QR Scanner
              </h1>
              <span className="font-mono text-mono-sm font-semibold px-2.5 py-0.5 bg-primary text-primary-foreground">
                {session?.terminalId || 'KAD-01-BAYQR01'}
              </span>
            </div>

            {lastAction && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-bright border border-border-subtle text-body-sm">
                <Icon name="check_circle" size={16} className="text-[#16A34A] shrink-0" />
                <span className="text-ink-secondary">Last:</span>
                <span className="font-mono font-semibold text-ink-primary">
                  {lastAction.vehicleNumber}
                </span>
                <span className="text-ink-secondary">• {formatTime(lastAction.time)}</span>
                <span className="uws-pill font-mono bg-primary text-white">
                  {lastAction.status}
                </span>
              </div>
            )}
          </div>

          {/* Responsive Grid */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            {/* LEFT: QR Scanner */}
            <section className="lg:col-span-5 uws-card rounded-none p-3 sm:p-4 flex flex-col gap-3 min-h-0">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <Icon name="qr_code_scanner" size={19} className="text-primary dark:text-primary-tint" />
                  <h2 className="font-display text-title-md text-ink-primary">QR Code Scanner</h2>
                </div>
                <span className="font-mono text-mono-sm text-ink-secondary">CAM-BAY-QR01</span>
              </div>

              {/* Scanner Viewport */}
              <div className="aspect-square sm:aspect-[16/10] lg:aspect-auto lg:flex-1 lg:min-h-0 bg-[#0F172A] border border-border-subtle flex items-center justify-center p-6 relative overflow-hidden">
                {scanResult ? (
                  <div className="text-center space-y-3">
                    <div className="w-36 h-36 sm:w-44 sm:h-44 mx-auto bg-white p-3 flex items-center justify-center border-2 border-[#16A34A]">
                      <Icon name="qr_code_2" size={120} className="text-[#0F172A]" />
                    </div>
                    <div className="font-mono text-mono-sm font-bold text-[#FACC15]">
                      {scanResult.qrCode}
                    </div>
                  </div>
                ) : (
                  <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex flex-col items-center justify-center text-[#94A3B8] gap-2">
                    <span className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#3B82F6]" />
                    <span className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#3B82F6]" />
                    <span className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#3B82F6]" />
                    <span className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#3B82F6]" />
                    <Icon name={isScanning ? 'sync' : 'qr_code_scanner'} size={44} />
                    <div className="font-mono text-mono-sm uppercase">
                      {isScanning ? 'Scanning...' : 'Ready to Scan QR'}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleScanQr}
                disabled={isScanning}
                className="shrink-0 w-full uws-btn-primary rounded-none text-body-sm"
              >
                <Icon
                  name={isScanning ? 'sync' : scanResult ? 'refresh' : 'qr_code_scanner'}
                  size={18}
                />
                {isScanning ? 'Scanning QR...' : scanResult ? 'Scan Next QR' : 'Scan QR Code'}
              </button>

              <form onSubmit={handleManualLookup} className="shrink-0 flex gap-2">
                <input
                  type="text"
                  value={manualQrInput}
                  onChange={(e) => setManualQrInput(e.target.value.toUpperCase())}
                  placeholder="Enter QR / Visit ID / Plate"
                  className="uws-input rounded-none h-10 lg:h-9 font-mono text-mono-sm flex-1"
                />
                <button
                  type="submit"
                  className="uws-btn-secondary rounded-none lg:h-9 px-3.5 text-body-sm shrink-0"
                >
                  Check
                </button>
              </form>
            </section>

            {/* RIGHT: Scanned Vehicle, Status, Materials & Start Bay Allocation */}
            <section className="lg:col-span-7 uws-card rounded-none p-3 sm:p-4 flex flex-col gap-3 min-h-0">
              <div className="flex items-center gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                <Icon name="local_parking" size={19} className="text-primary dark:text-primary-tint" />
                <h2 className="font-display text-title-md text-ink-primary">
                  Vehicle & Allocation Details
                </h2>
              </div>

              {!scanResult ? (
                <div className="flex-1 flex items-center justify-center text-center text-ink-secondary text-body-sm py-12">
                  Scan a QR slip to verify status, materials, and start bay allocation.
                </div>
              ) : (
                <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto">
                  {/* Status Banner (constant height h-12) */}
                  <div
                    className={`px-3 h-12 border flex items-center justify-between gap-2.5 shrink-0 ${
                      statusOk
                        ? 'border-[#16A34A] bg-gradient-to-r from-[#16A34A] to-[#15803D] text-white'
                        : 'border-[#DC2626] bg-gradient-to-r from-[#DC2626] to-[#B91C1C] text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon
                        name={statusOk ? 'check_circle' : 'cancel'}
                        size={20}
                        className="shrink-0"
                      />
                      <span className="font-display text-title-sm sm:text-title-md font-bold">
                        Status: {statusOk ? 'OK' : 'FALSE'}
                      </span>
                    </div>
                  </div>

                  {!rec ? (
                    <div className="p-4 bg-surface-low border border-border-subtle text-body-sm text-ink-secondary">
                      No vehicle found for QR / ID{' '}
                      <span className="font-mono font-bold text-ink-primary">
                        {scanResult.qrCode}
                      </span>
                      .
                    </div>
                  ) : (
                    <>
                      {/* Key Vehicle / Visit ID / Bay Summary */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-body-sm">
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Vehicle Number
                          </div>
                          <div className="mt-1 inline-block bg-[#FACC15] text-[#0F172A] border border-[#0F172A] px-2.5 py-0.5 font-mono text-mono-sm font-bold tracking-wider">
                            {rec.vehicleNumber}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">Visit ID</div>
                          <div className="font-mono font-bold text-primary dark:text-primary-tint mt-1 truncate">
                            {rec.txnNumber}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle col-span-2 sm:col-span-1">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Allotted Bay
                          </div>
                          <div className="font-mono font-bold text-ink-primary mt-1 truncate">
                            {rec.allotment?.bayId || 'Not Allotted'}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Vehicle Type
                          </div>
                          <div className="font-medium text-ink-primary mt-1 truncate">
                            {rec.vehicleTypeLabel || '—'}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Reason / Type
                          </div>
                          <div className="font-medium text-ink-primary mt-1 capitalize truncate">
                            {rec.entryReason} · {(rec.transactionType || 'normal').replace('_', ' ')}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle col-span-2 sm:col-span-1">
                          <div className="text-label-sm uppercase text-ink-secondary">Driver</div>
                          <div className="font-medium text-ink-primary mt-1 truncate">
                            {rec.driverName || '—'}
                          </div>
                        </div>
                      </div>

                      {/* Weighment Details */}
                      <div className="border border-border-subtle bg-surface-low overflow-hidden">
                        <div className="px-3 py-2 bg-primary text-primary-foreground flex items-center justify-between text-label-sm uppercase font-mono">
                          <span>Weighment Details</span>
                          {wbRecord?.terminalId && <span>{wbRecord.terminalId}</span>}
                        </div>
                        <div className="p-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-body-sm">
                          <div>
                            <div className="text-label-sm uppercase text-ink-secondary">
                              Recorded Weight
                            </div>
                            <div className="font-mono font-bold text-ink-primary mt-0.5">
                              {wbRecord?.weightKg > 0
                                ? `${Number(wbRecord.weightKg).toLocaleString()} KG`
                                : rec.transactionType === 'no_weighment'
                                  ? 'No Weighment'
                                  : '—'}
                            </div>
                          </div>
                          <div>
                            <div className="text-label-sm uppercase text-ink-secondary">
                              First Weight Time
                            </div>
                            <div className="font-mono font-bold text-ink-primary mt-0.5">
                              {rec.firstWeightTime || '—'}
                            </div>
                          </div>
                          <div className="col-span-2 sm:col-span-1">
                            <div className="text-label-sm uppercase text-ink-secondary">
                              Weighment Status
                            </div>
                            <div className="font-mono font-bold text-ink-primary mt-0.5">
                              {wbRecord?.result ||
                                (rec.firstWeightTime
                                  ? 'RECORDED'
                                  : rec.transactionType === 'no_weighment'
                                    ? 'EXEMPT'
                                    : 'PENDING')}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Materials / Invoices List */}
                      <div className="border border-border-subtle bg-surface-low overflow-hidden">
                        <div className="px-3 py-2 bg-primary text-primary-foreground flex items-center justify-between text-label-sm uppercase font-mono">
                          <span>Materials & Invoices</span>
                          <span>{(rec.invoices || []).length} ITEM(S)</span>
                        </div>
                        <div className="divide-y divide-border-subtle">
                          {(rec.invoices || []).length === 0 ? (
                            <div className="p-3 text-body-sm text-ink-secondary">
                              No materials attached to this transaction.
                            </div>
                          ) : (
                            rec.invoices.map((inv, idx) => (
                              <div
                                key={`${inv.invoiceNumber || idx}`}
                                className="p-3 flex items-center justify-between gap-3 text-body-sm"
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  {inv.billImageDataUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewImage({
                                          src: inv.billImageDataUrl,
                                          title: `Invoice Image — ${inv.invoiceNumber || `Invoice #${idx + 1}`}`,
                                        })
                                      }
                                      className="shrink-0 focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                                      title="View invoice image"
                                    >
                                      <img
                                        src={inv.billImageDataUrl}
                                        alt={`Invoice ${idx + 1}`}
                                        className="w-16 h-12 object-contain bg-surface-bright border border-border-subtle"
                                      />
                                    </button>
                                  )}
                                  <div className="min-w-0">
                                    <div className="font-semibold text-ink-primary truncate">
                                      {inv.materialName || 'Material'}
                                    </div>
                                    <div className="font-mono text-[11px] text-ink-secondary">
                                      {inv.invoiceNumber || '—'} · {getCompanyLabel(inv.insideCompany)}
                                    </div>
                                    <PoNumberBadge invoice={inv} className="mt-0.5" />
                                    {inv.weightTime && (
                                      <div className="font-mono text-[10px] text-ink-secondary mt-0.5">
                                        WEIGHT TIME: <strong className="text-ink-primary">{inv.weightTime}</strong>
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="font-mono font-bold text-ink-primary shrink-0">
                                  {inv.quantity || '—'} {inv.unit || ''}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Action Button */}
                  <div className="mt-auto pt-2 shrink-0">
                    {statusOk && rec ? (
                      <button
                        type="button"
                        onClick={() => setConfirmOpen(true)}
                        className="h-9 w-full rounded-none bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Icon name={isBayIn ? 'logout' : 'play_arrow'} size={18} />
                        {isBayIn ? 'Complete Bay (Bay Out)' : 'Start Bay Allocation'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setScanResult(null);
                          setManualQrInput('');
                        }}
                        className="h-9 w-full rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Icon name="close" size={18} />
                        Discard Scan
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      {confirmOpen &&
        rec &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Bay Action"
          >
            <div
              className="fixed inset-0"
              onClick={() => setConfirmOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
              <div className="space-y-2">
                <h3 className="font-display text-headline-md text-ink-primary">
                  {isBayIn ? 'Mark Bay Out?' : 'Start Bay Allocation?'}
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  {isBayIn
                    ? 'Update vehicle status to BAY OUT for:'
                    : 'Update vehicle status to BAY IN for:'}
                </p>
                <div className="font-mono text-[20px] font-bold tracking-wider text-primary dark:text-primary-tint pt-0.5">
                  {rec.vehicleNumber}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleStartBayAction}
                  className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
                >
                  {isBayIn ? 'Confirm Bay Out' : 'Confirm Bay In'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}
