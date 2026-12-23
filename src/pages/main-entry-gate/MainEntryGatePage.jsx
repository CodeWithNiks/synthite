import React, { useEffect, useMemo, useState } from 'react';
import { formatTime } from '../../utils/dateFormat';
import { PlateValidationHint } from '../../components/common/PlateValidationHint';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { mainGateHistoryService } from '../../services/mainGateHistoryService';
import {
  vehicleRegistrationService,
  createPlateCanvasDataUrl,
  createCroppedPlateDataUrl,
} from '../../services/vehicleRegistrationService';
import { useFingerprint } from '../../components/common/FingerprintScanner';
import { QrScannerViewport } from '../../components/common/QrScannerViewport';

const REJECT_ENTRY_REASON_OPTIONS = [
  'Unregistered vehicle',
  'Missing / invalid gate pass',
  'Slot overdue or not allotted',
  'Security check failed',
  'Suspicious transaction flagged',
  'Others',
];

function evaluateGateEntryStatus(record) {
  if (!record) {
    return {
      ok: false,
      label: 'FALSE',
      reason: 'Vehicle number not found in plant records.',
    };
  }

  const blockedStatuses = ['COMPLETED', 'SLOT OVERDUE', 'CANCELLED', 'SUSPICIOUS TRANSACTION'];
  if (blockedStatuses.includes(record.status)) {
    return {
      ok: false,
      label: 'FALSE',
      reason: `Vehicle status is ${record.status} — not cleared for gate entry.`,
    };
  }

  return {
    ok: true,
    label: 'OK',
    reason: 'Cleared to enter.',
  };
}

export function MainEntryGatePage({ session }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();

  const [isScanning, setIsScanning] = useState(false);
  const [isQrScanning, setIsQrScanning] = useState(false);
  const [scanSource, setScanSource] = useState('OCR'); // 'OCR' (vehicle photo) | 'QR' (vehicle QR code)
  const [captureMode, setCaptureMode] = useState('PHOTO'); // 'PHOTO' (vehicle photo) | 'QR' (QR scanner)
  const [qrDetected, setQrDetected] = useState('');
  const [ocrCompleted, setOcrCompleted] = useState(false);
  const [ocrPlateNumber, setOcrPlateNumber] = useState('');
  const [plateInput, setPlateInput] = useState('');
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [isOverridden, setIsOverridden] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [previewImage, setPreviewImage] = useState(null);
  const [lastEntry, setLastEntry] = useState(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReasonChoice, setRejectReasonChoice] = useState('');
  const [rejectOtherReason, setRejectOtherReason] = useState('');

  useEffect(() => {
    if (!confirmSubmitOpen && !rejectModalOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmSubmitOpen(false);
        setRejectModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmSubmitOpen, rejectModalOpen]);

  useEffect(() => {
    if (searchParams.get('start') === '1') {
      setOcrCompleted(false);
      setOcrPlateNumber('');
      setPlateInput('');
      setIsManualEdit(false);
      setScanResult(null);
      setIsOverridden(false);
      setOverrideReason('');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const plantVehicles = useMemo(
    () => vehicleRegistrationService.getAll(session?.plantId),
    [session?.plantId, ocrCompleted]
  );

  const verifyPlate = (plate, images = {}) => {
    const cleaned = (plate || '').trim().toUpperCase();
    if (!cleaned) {
      showToast({
        variant: 'warning',
        title: 'Vehicle Number Required',
        message: 'Scan a plate or enter a vehicle number.',
      });
      return;
    }

    const matched = plantVehicles.find(
      (r) => (r.vehicleNumber || '').toUpperCase() === cleaned
    );
    const gateCheck = evaluateGateEntryStatus(matched);

    setScanResult({
      plateNumber: cleaned,
      plateImageDataUrl:
        images.none || scanSource === 'QR'
          ? ''
          : images.plateImageDataUrl ||
        matched?.vehicleImageDataUrl ||
        scanResult?.plateImageDataUrl ||
        '',
      plateCroppedDataUrl:
        images.none || scanSource === 'QR'
          ? ''
          : images.plateCroppedDataUrl ||
        matched?.plateCroppedDataUrl ||
        scanResult?.plateCroppedDataUrl ||
        '',
      record: matched || null,
      gateCheck,
    });
    setIsOverridden(false);
    setOverrideReason('');
  };

  const handleCameraScan = async () => {
    setIsScanning(true);
    try {
      const ocr = await vehicleRegistrationService.runDemoPlateOcr();
      const okPool = plantVehicles.filter((v) => evaluateGateEntryStatus(v).ok);
      const errPool = plantVehicles.filter((v) => !evaluateGateEntryStatus(v).ok);
      const shouldPass = Math.random() < 0.7;

      // Real ANPR result (uws-backend) is always used as-is; the demo pool is only
      // used for the offline fallback when the backend is unavailable.
      let chosenPlate = ocr.plateNumber;
      if (ocr.source === 'anpr') {
        // keep the AI-read plate
      } else if (shouldPass && okPool.length > 0) {
        chosenPlate = okPool[Math.floor(Math.random() * okPool.length)].vehicleNumber;
      } else if (!shouldPass && errPool.length > 0) {
        chosenPlate = errPool[Math.floor(Math.random() * errPool.length)].vehicleNumber;
      }

      setScanSource('OCR');
      setOcrCompleted(true);
      setOcrPlateNumber(chosenPlate);
      setPlateInput(chosenPlate);
      setIsManualEdit(false);
      verifyPlate(chosenPlate, {
        plateImageDataUrl:
          chosenPlate === ocr.plateNumber ? ocr.imageDataUrl : createPlateCanvasDataUrl(chosenPlate),
        plateCroppedDataUrl:
          chosenPlate === ocr.plateNumber
            ? ocr.plateCroppedDataUrl
            : createCroppedPlateDataUrl(chosenPlate),
      });
    } finally {
      setIsScanning(false);
    }
  };

  // Vehicle QR code scan: the QR slip carries the Visit ID, from which the vehicle number is fetched.
  // Opens the QR scanner camera; detection happens after a short scan.
  const handleQrScan = () => {
    setQrDetected('');
    setIsQrScanning(true);
  };

  // Inline QR scan takes a moment before the code is captured.
  useEffect(() => {
    if (!isQrScanning) return undefined;
    const timer = setTimeout(() => handleQrDetected(), 2500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isQrScanning]);

  const handleChangeCaptureMode = (mode) => {
    if (mode === captureMode || isScanning || isQrScanning) return;
    setCaptureMode(mode);
    setQrDetected('');
    setOcrCompleted(false);
    setOcrPlateNumber('');
    setPlateInput('');
    setIsManualEdit(false);
    setScanResult(null);
    setIsOverridden(false);
    setOverrideReason('');
  };

  const handleQrDetected = () => {
    setIsQrScanning(false);
    const registered = plantVehicles.filter((v) => v.vehicleNumber);
    if (registered.length === 0) {
      showToast({
        variant: 'error',
        title: 'QR Not Recognised',
        message: 'No registered vehicle found for this QR code.',
      });
      return;
    }
    const okPool = registered.filter((v) => evaluateGateEntryStatus(v).ok);
    const errPool = registered.filter((v) => !evaluateGateEntryStatus(v).ok);
    const pool = Math.random() < 0.7 && okPool.length > 0 ? okPool : errPool.length > 0 ? errPool : okPool;
    const rec = pool[Math.floor(Math.random() * pool.length)];
    const plate = rec.vehicleNumber.toUpperCase();

    setScanSource('QR');
    setQrDetected(`${rec.txnNumber || 'Visit ID'} → ${plate}`);
    setOcrCompleted(true);
    setOcrPlateNumber(plate);
    setPlateInput(plate);
    setIsManualEdit(false);
    // QR scan captures only the vehicle number — no vehicle photo or plate image.
    verifyPlate(plate, { none: true });
    showToast({
      variant: 'info',
      title: 'QR Code Scanned',
      message: `${rec.txnNumber || 'Visit ID'} → ${plate}`,
    });
  };

  const handleToggleManualEdit = async () => {
    if (isManualEdit) {
      setIsManualEdit(false);
      setPlateInput(ocrPlateNumber);
      if (ocrPlateNumber) verifyPlate(ocrPlateNumber);
    } else {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize manual plate edit',
      });
      setPlateInput(scanResult?.plateNumber || ocrPlateNumber);
      setIsManualEdit(true);
    }
  };

  const handleApplyManualPlate = () => {
    const cleaned = (plateInput || '').trim().toUpperCase();
    if (!cleaned) {
      showToast({
        variant: 'warning',
        title: 'Vehicle Number Required',
        message: 'Enter a valid vehicle number.',
      });
      return;
    }
    setPlateInput(cleaned);
    verifyPlate(cleaned);
  };

  const statusOk = Boolean(scanResult?.gateCheck?.ok);
  const canSubmit =
    ocrCompleted &&
    Boolean(scanResult?.plateNumber) &&
    (statusOk || (isOverridden && overrideReason.trim().length > 0));

  const resolvedRejectReason =
    rejectReasonChoice === 'Others' ? rejectOtherReason.trim() : rejectReasonChoice;

  const canConfirmReject = Boolean(resolvedRejectReason);

  const handleDiscardScan = () => {
    setConfirmSubmitOpen(false);
    setRejectModalOpen(false);
    setRejectReasonChoice('');
    setRejectOtherReason('');
    setOcrCompleted(false);
    setOcrPlateNumber('');
    setPlateInput('');
    setIsManualEdit(false);
    setScanResult(null);
    setIsOverridden(false);
    setOverrideReason('');
  };

  const handleRecordGateDecision = (decision, customReason = '') => {
    if (!ocrCompleted || !scanResult?.plateNumber) return;
    if (decision === 'ENTERED' && !canSubmit) return;
    setConfirmSubmitOpen(false);
    setRejectModalOpen(false);

    const now = new Date();
    const isRejected = decision === 'REJECTED';
    const entryRecord = {
      id: `GATE-${Date.now().toString(36).toUpperCase()}`,
      txnNumber: scanResult.record?.txnNumber || '—',
      plateNumber: scanResult.plateNumber,
      ocrPlateNumber,
      captureSource: scanSource,
      manuallyEdited: scanResult.plateNumber !== ocrPlateNumber,
      vehicleType: scanResult.record?.vehicleTypeLabel || 'Commercial Vehicle',
      entryReason: scanResult.record?.entryReason || 'unloading',
      transactionType: scanResult.record?.transactionType || 'normal',
      driverName: scanResult.record?.driverName || '—',
      driverPhone: scanResult.record?.driverPhone || '—',
      driverLicense: scanResult.record?.driverLicense || '',
      isLocalDriver: Boolean(scanResult.record?.isLocalDriver),
      plateImageDataUrl:
        scanSource === 'QR'
          ? ''
          : scanResult.plateImageDataUrl || scanResult.record?.plateImageDataUrl || '',
      plateCroppedDataUrl:
        scanSource === 'QR'
          ? ''
          : scanResult.plateCroppedDataUrl || scanResult.record?.plateCroppedDataUrl || '',
      driverPhotoDataUrl: scanResult.record?.driverPhotoDataUrl || '',
      gateStatus: decision,
      statusOk,
      overridden: !isRejected && !statusOk && isOverridden,
      overrideReason: isRejected
        ? customReason
        : !statusOk && isOverridden
          ? overrideReason.trim()
          : '',
      rejectReason: isRejected ? customReason : '',
      vehicleStatus: scanResult.record?.status || 'UNREGISTERED',
      terminalId: session?.terminalId || 'KAD-01-GATE01',
      enteredAt: now.toISOString(),
      enteredTime: now.toTimeString().slice(0, 5),
    };

    mainGateHistoryService.addEntry(entryRecord);

    if (scanResult.record?.id) {
      const allVehicles = vehicleRegistrationService.getAll();
      const updatedVehicles = allVehicles.map((item) => {
        if (item.id !== scanResult.record.id) return item;
        return {
          ...item,
          entryTime: item.entryTime || entryRecord.enteredTime,
          gateEntryPhotoDataUrl: entryRecord.plateImageDataUrl || item.gateEntryPhotoDataUrl,
          gateEntryPlateDataUrl: entryRecord.plateCroppedDataUrl || item.gateEntryPlateDataUrl,
          gateEntryStatus: decision,
          gateOverrideReason: entryRecord.overrideReason || item.gateOverrideReason,
        };
      });
      localStorage.setItem('synthite_uws_vehicle_registrations_v25', JSON.stringify(updatedVehicles));
    }

    showToast({
      variant: isRejected ? 'warning' : 'success',
      title: isRejected ? 'Entry Rejected' : 'Entry Submitted',
      message: isRejected
        ? `${entryRecord.plateNumber} rejected at main gate.`
        : entryRecord.overridden
          ? `${entryRecord.plateNumber} entered via manual override.`
          : `${entryRecord.plateNumber} entered main gate.`,
    });

    setLastEntry(entryRecord);
    setOcrCompleted(false);
    setOcrPlateNumber('');
    setPlateInput('');
    setIsManualEdit(false);
    setScanResult(null);
    setIsOverridden(false);
    setOverrideReason('');
  };

  return (
    <div className="min-h-screen lg:h-screen bg-surface text-ink-primary flex flex-col lg:overflow-hidden">
      <Navbar session={session} />

      <main className="flex-1 min-h-0 flex flex-col p-3 sm:p-4 lg:p-6">
        <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto flex flex-col gap-3">
          {/* Compact Top Bar: Gate Terminal Title + Last Entry Badge + History Button */}
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Icon name="garage" size={20} className="text-primary shrink-0" />
              <h1 className="font-display text-title-lg sm:text-headline-md text-ink-primary">
                Gate Entry
              </h1>
              <span className="font-mono text-mono-sm font-semibold px-2.5 py-0.5 bg-primary text-primary-foreground">
                {session?.terminalId || 'KAD-01-GATE01'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-between sm:justify-end">
              {lastEntry && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-bright border border-border-subtle text-body-sm">
                  <Icon name="check_circle" size={16} className="text-status-success shrink-0" />
                  <span className="text-ink-secondary">Last Entry:</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    {lastEntry.plateNumber}
                  </span>
                  <span className="text-ink-secondary">• {formatTime(lastEntry.enteredTime)}</span>
                  {lastEntry.overridden && (
                    <span className="uws-pill bg-[#D97706] text-white">
                      Override
                    </span>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate('/main-entry-gate/history')}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-2 shrink-0"
              >
                <Icon name="receipt_long" size={18} />
                <span>Entry Records</span>
              </button>
            </div>
          </div>

          {/* Main Responsive Grid: Mobile/Tablet 1-col stacked, Laptop 12-col split */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            {/* Left / Top: Capture — vehicle photo OR QR code scanner (same position) */}
            <section className="lg:col-span-6 uws-card rounded-none p-3 sm:p-4 flex flex-col gap-3 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <Icon
                    name={captureMode === 'QR' ? 'qr_code_scanner' : 'photo_camera'}
                    size={19}
                    className="text-primary dark:text-primary-tint"
                  />
                  <h2 className="font-display text-title-md text-ink-primary">
                    {captureMode === 'QR' ? 'Gate QR Scanner' : 'Gate Vehicle Photo'}
                  </h2>
                </div>
              </div>

              {/* Capture mode: Take Photo | Scan QR Code */}
              <div className="shrink-0 grid grid-cols-2 border border-border-subtle">
                {[
                  { mode: 'PHOTO', icon: 'photo_camera', label: 'Take Photo' },
                  { mode: 'QR', icon: 'qr_code_scanner', label: 'Scan QR Code' },
                ].map((opt) => (
                  <button
                    key={opt.mode}
                    type="button"
                    onClick={() => handleChangeCaptureMode(opt.mode)}
                    disabled={isScanning || isQrScanning}
                    aria-pressed={captureMode === opt.mode}
                    className={`h-9 inline-flex items-center justify-center gap-1.5 text-body-sm font-semibold transition-colors disabled:cursor-not-allowed ${
                      captureMode === opt.mode
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-surface-bright text-ink-primary hover:bg-surface-low'
                    }`}
                  >
                    <Icon name={opt.icon} size={17} />
                    {opt.label}
                  </button>
                ))}
              </div>

              {captureMode === 'QR' ? (
                <QrScannerViewport
                  scanning={isQrScanning}
                  detected={qrDetected}
                  className="aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:flex-1 lg:min-h-0"
                />
              ) : (
                <>
                  <div className="aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:flex-1 lg:min-h-0 bg-[#0F172A] flex items-center justify-center overflow-hidden border border-border-subtle">
                    {scanResult?.plateImageDataUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: scanResult.plateImageDataUrl,
                            title: `Vehicle Photo — ${scanResult.plateNumber}`,
                          })
                        }
                        className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <img
                          src={scanResult.plateImageDataUrl}
                          alt="Vehicle at entry gate"
                          className="w-full h-full object-contain"
                        />
                      </button>
                    ) : (
                      <div className="text-center text-[#94A3B8] space-y-2 p-4">
                        <Icon name="photo_camera" size={44} />
                        <div className="font-mono text-mono-sm sm:text-mono-md uppercase">
                          Ready to Take Photo
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 w-full h-12 sm:h-14 bg-[#0F172A] border border-border-subtle flex items-center justify-center overflow-hidden">
                    {scanResult?.plateCroppedDataUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: scanResult.plateCroppedDataUrl,
                            title: `Number Plate — ${scanResult.plateNumber}`,
                          })
                        }
                        className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <img
                          src={scanResult.plateCroppedDataUrl}
                          alt="Number plate"
                          className="w-full h-full object-contain"
                        />
                      </button>
                    ) : (
                      <span className="font-mono text-mono-sm uppercase text-[#64748B]">
                        Number Plate Preview
                      </span>
                    )}
                  </div>
                </>
              )}

              {captureMode === 'QR' ? (
                <button
                  type="button"
                  onClick={handleQrScan}
                  disabled={isQrScanning}
                  className="shrink-0 w-full uws-btn-primary rounded-none text-body-sm"
                >
                  <Icon name={isQrScanning ? 'sync' : qrDetected ? 'refresh' : 'qr_code_scanner'} size={18} />
                  {isQrScanning ? 'Scanning QR...' : qrDetected ? 'Rescan QR Code' : 'Scan QR Code'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCameraScan}
                  disabled={isScanning}
                  className="shrink-0 w-full uws-btn-primary rounded-none text-body-sm"
                >
                  <Icon name={isScanning ? 'sync' : ocrCompleted ? 'refresh' : 'photo_camera'} size={18} />
                  {isScanning ? 'Scanning Vehicle...' : ocrCompleted ? 'Retake Photo' : 'Take Photo'}
                </button>
              )}
            </section>

            {/* Right / Bottom: Vehicle OCR, Status Check, Override & Submit */}
            <section className="lg:col-span-6 uws-card rounded-none p-3 sm:p-4 flex flex-col gap-3.5 min-h-0">
              <div className="flex items-center gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                <Icon name="verified_user" size={19} className="text-primary" />
                <h2 className="font-display text-title-md text-ink-primary">
                  Gate Entry Verification
                </h2>
              </div>

              {/* Vehicle Number Input & Manual Update */}
              {ocrCompleted && isManualEdit ? (
                <div className="shrink-0 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        {scanSource === 'QR' ? 'QR Scanned' : 'OCR Scanned'}
                      </label>
                      <input
                        type="text"
                        value={ocrPlateNumber}
                        disabled
                        className="uws-input rounded-none h-10 lg:h-9 font-mono text-mono-md uppercase bg-surface-low text-ink-secondary"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="gatePlateInput"
                        className="block text-label-sm uppercase text-ink-primary mb-1"
                      >
                        Updated Number
                      </label>
                      <div className="relative">
                        <input
                          id="gatePlateInput"
                          type="text"
                          value={plateInput}
                          onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleApplyManualPlate();
                          }}
                          placeholder="Enter number"
                          className="uws-input rounded-none h-10 lg:h-9 pr-9 font-mono text-mono-md uppercase"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={handleToggleManualEdit}
                          title="Revert"
                          aria-label="Revert"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6 flex items-center justify-center text-primary-container hover:bg-secondary-container"
                        >
                          <Icon name="undo" size={16} />
                        </button>
                      </div>
                      <PlateValidationHint plate={plateInput} />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleApplyManualPlate}
                    className="w-full uws-btn-secondary rounded-none lg:h-9 text-body-sm"
                  >
                    Update & Verify
                  </button>
                </div>
              ) : (
                <div className="shrink-0 space-y-1">
                  <label
                    htmlFor="gatePlateInput"
                    className="block text-label-sm uppercase font-bold text-ink-secondary"
                  >
                    Vehicle Number
                  </label>
                  <div className="relative">
                    <input
                      id="gatePlateInput"
                      type="text"
                      value={plateInput}
                      disabled
                      placeholder="Scan vehicle or QR code to capture"
                      className="uws-input rounded-none h-10 lg:h-9 pr-9 font-mono text-mono-md uppercase disabled:bg-surface-low"
                    />
                    {ocrCompleted && scanSource !== 'QR' && (
                      <button
                        type="button"
                        onClick={handleToggleManualEdit}
                        title="Edit Manually"
                        aria-label="Edit Manually"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 w-6 flex items-center justify-center text-primary-container hover:bg-secondary-container"
                      >
                        <Icon name="edit" size={16} />
                      </button>
                    )}
                  </div>
                  <PlateValidationHint plate={plateInput} />
                </div>
              )}

              {/* Gate Entry Status: OK or FALSE */}
              {ocrCompleted && scanResult && (
                <div className="flex-1 flex flex-col gap-3 min-h-0">
                  <div
                    className={`px-3 h-12 border flex items-center justify-between gap-2.5 shrink-0 ${
                      statusOk
                        ? 'border-[#16A34A] bg-gradient-to-r from-[#16A34A] to-[#22C55E] text-white'
                        : 'border-[#DC2626] bg-gradient-to-r from-[#DC2626] to-[#EF4444] text-white'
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
                      {!statusOk && isOverridden && (
                        <span className="uws-pill bg-[#D97706] text-white border border-[#D97706]">
                          Manual Override
                        </span>
                      )}
                    </div>

                    {!statusOk && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!isOverridden) {
                            await verifyFingerprint({
                              title: 'Override Authorization',
                              message: 'Scan fingerprint to authorize the gate override',
                            });
                          }
                          setIsOverridden((v) => !v);
                          if (isOverridden) setOverrideReason('');
                        }}
                        className={`h-9 px-3 rounded-none text-body-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 border transition-colors ${
 isOverridden
 ? 'bg-surface-bright text-ink-primary border-border-subtle hover:bg-surface-low'
 : 'bg-[#EA580C] hover:bg-[#C2410C] text-white border-[#C2410C]'
 }`}
                      >
                        <Icon name={isOverridden ? 'close' : 'admin_panel_settings'} size={15} />
                        {isOverridden ? 'Cancel Override' : 'Override'}
                      </button>
                    )}
                  </div>

                  {/* Manual Override Reason Input */}
                  {!statusOk && isOverridden && (
                    <div className="p-3 sm:p-3.5 border border-status-warning/50 bg-surface-low space-y-1.5">
                      <label
                        htmlFor="gateOverrideReason"
                        className="block text-label-sm uppercase font-bold text-ink-secondary"
                      >
                        Manual Override Reason (Why Entered) <span className="text-status-error">*</span>
                      </label>
                      <input
                        id="gateOverrideReason"
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Enter reason why vehicle is allowed to enter..."
                        className="uws-input rounded-none h-10 text-body-sm"
                        autoFocus
                      />
                    </div>
                  )}

                  {/* Matched Vehicle Summary (when available) */}
                  {scanResult.record && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 p-3 border border-border-subtle bg-surface-low text-body-sm">
                      <div>
                        <div className="text-label-sm uppercase text-ink-secondary">Visit ID</div>
                        <div className="font-mono text-ink-primary truncate">
                          {scanResult.record.txnNumber}
                        </div>
                      </div>
                      <div>
                        <div className="text-label-sm uppercase text-ink-secondary">Vehicle Type</div>
                        <div className="text-ink-primary truncate">
                          {scanResult.record.vehicleTypeLabel || '—'}
                        </div>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <div className="text-label-sm uppercase text-ink-secondary">Driver</div>
                        <div className="text-ink-primary truncate">
                          {scanResult.record.driverName || '—'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Submit / Reject Entry Actions (both always visible after scan) */}
                  <div className="mt-auto pt-2 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRejectReasonChoice('');
                        setRejectOtherReason('');
                        setRejectModalOpen(true);
                      }}
                      className="h-9 flex-1 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Icon name="block" size={18} />
                      Reject Entry
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmSubmitOpen(true)}
                      disabled={!canSubmit}
                      className="h-9 flex-1 rounded-none bg-[#14B8A6] hover:bg-[#0D9488] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Icon name="login" size={18} />
                      Submit Entry
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />

      {confirmSubmitOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm Gate Entry"
          >
            <div
              className="fixed inset-0"
              onClick={() => setConfirmSubmitOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
              <div className="space-y-2">
                <h3 className="font-display text-headline-md text-ink-primary">
                  Confirm Gate Entry?
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  Are you sure you want to record entry for
                  {!statusOk && isOverridden ? ' (via manual override)' : ''}:
                </p>
                <div className="font-mono text-[20px] font-bold tracking-wider text-primary dark:text-primary-tint pt-0.5">
                  {scanResult?.plateNumber}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleRecordGateDecision('ENTERED')}
                  className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
                >
                  Confirm Entry
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {rejectModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Reject Entry"
          >
            <div
              className="fixed inset-0"
              onClick={() => setRejectModalOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl overflow-visible animate-modal-in">
              <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Icon name="block" size={18} className="shrink-0" />
                  <span className="font-display text-title-md font-bold truncate">
                    Reject Vehicle Entry
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(false)}
                  className="uws-close-btn"
                  aria-label="Close modal"
                >
                  <Icon name="close" size={18} />
                </button>
              </header>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 text-body-sm">
                  <span className="text-ink-secondary">Vehicle Number</span>
                  <span className="bg-[#FACC15] text-[#0F172A] border border-[#0F172A] px-3 py-1 font-mono text-mono-md font-bold tracking-wider">
                    {scanResult?.plateNumber}
                  </span>
                </div>

                <div>
                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    Reason for Rejection <span className="text-status-error">*</span>
                  </label>
                  <SearchableSelect
                    value={rejectReasonChoice}
                    onChange={setRejectReasonChoice}
                    options={REJECT_ENTRY_REASON_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                    placeholder="Select a reason..."
                    triggerClassName="h-10"
                  />
                </div>

                {rejectReasonChoice === 'Others' && (
                  <div>
                    <label
                      htmlFor="entryRejectOtherReason"
                      className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                    >
                      Specify Reason <span className="text-status-error">*</span>
                    </label>
                    <input
                      id="entryRejectOtherReason"
                      type="text"
                      value={rejectOtherReason}
                      onChange={(e) => setRejectOtherReason(e.target.value)}
                      placeholder="Enter rejection reason..."
                      className="uws-input rounded-none h-10 text-body-sm"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2.5 pt-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setRejectModalOpen(false)}
                    className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canConfirmReject}
                    onClick={() => handleRecordGateDecision('REJECTED', resolvedRejectReason)}
                    className="h-9 px-4 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm transition-colors"
                  >
                    Confirm Reject
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
