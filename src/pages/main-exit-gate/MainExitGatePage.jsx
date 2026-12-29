import React, { useEffect, useMemo, useState } from 'react';
import { formatTime } from '../../utils/dateFormat';
import { PlateValidationHint } from '../../components/common/PlateValidationHint';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { validateIndianPlate, VALIDATION_STATUS } from '../../utils/plateValidation';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { mainExitGateHistoryService } from '../../services/mainExitGateHistoryService';
import { plantConfigService } from '../../services/plantConfigService';
import {
  vehicleRegistrationService,
  createPlateCanvasDataUrl,
  createCroppedPlateDataUrl,
} from '../../services/vehicleRegistrationService';
import { useFingerprint } from '../../components/common/FingerprintScanner';

const REJECT_REASON_OPTIONS = [
  'Missing weighment slip',
  'Pending bay clearance',
  'Unverified vehicle / gate pass mismatch',
  'Incomplete dispatch documentation',
  'Suspicious transaction flagged',
  'Others',
];

function evaluateExitGateStatus(record) {
  if (!record) {
    return { ok: false, label: 'FALSE', reason: 'Vehicle number not found in plant records.' };
  }
  const blockedStatuses = ['SUSPICIOUS TRANSACTION', 'SLOT OVERDUE'];
  if (blockedStatuses.includes(record.status)) {
    return {
      ok: false,
      label: 'FALSE',
      reason: `Vehicle status is ${record.status} — not cleared for gate exit.`,
    };
  }
  return { ok: true, label: 'OK', reason: 'Cleared to exit.' };
}

export function MainExitGatePage({ session }) {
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
  const [confirmDecision, setConfirmDecision] = useState(null); // 'EXITED' | 'RE-ENTRY' | null
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [quickRejectOpen, setQuickRejectOpen] = useState(false); // failed checks → confirm only
  const [rejectReasonChoice, setRejectReasonChoice] = useState('');
  const [rejectOtherReason, setRejectOtherReason] = useState('');

  useEffect(() => {
    if (searchParams.get('start') === '1') {
      handleDiscardScan();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!confirmDecision && !rejectModalOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmDecision(null);
        setRejectModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmDecision, rejectModalOpen]);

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
    // A wrongly formatted vehicle number never clears the gate check.
    const gateCheck =
      validateIndianPlate(cleaned).status === VALIDATION_STATUS.VALID
        ? evaluateExitGateStatus(matched)
        : { ok: false, label: 'FALSE', reason: 'Vehicle number format is wrong — correct it before proceeding.' };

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
      const okPool = plantVehicles.filter(
        (v) => evaluateExitGateStatus(v).ok && validateIndianPlate(v.vehicleNumber).status === VALIDATION_STATUS.VALID
      );
      const errPool = plantVehicles.filter((v) => !evaluateExitGateStatus(v).ok);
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
    const okPool = registered.filter((v) => evaluateExitGateStatus(v).ok);
    const errPool = registered.filter((v) => !evaluateExitGateStatus(v).ok);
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

  const handleDiscardScan = () => {
    setConfirmDecision(null);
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

  const resolvedRejectReason =
    rejectReasonChoice === 'Others' ? rejectOtherReason.trim() : rejectReasonChoice;

  const canConfirmReject = Boolean(resolvedRejectReason);

  const statusOk = Boolean(scanResult?.gateCheck?.ok);

  // When the vehicle number is wrong or any check failed, rejecting only asks for
  // confirmation and the reason is filled automatically from the failed checks.
  // When every check is OK, the reject-reason modal is used instead.
  const autoRejectReason = (() => {
    if (!scanResult?.plateNumber) return '';
    const reasons = [];
    const plateCheck = validateIndianPlate(scanResult.plateNumber);
    if (plateCheck.status !== VALIDATION_STATUS.VALID) {
      reasons.push(`Invalid vehicle number format (${scanResult.plateNumber}).`);
    }
    if (!statusOk) reasons.push(scanResult.gateCheck?.reason || 'Gate checks failed.');
    return reasons.join(' ');
  })();
  const canProceed =
    ocrCompleted &&
    Boolean(scanResult?.plateNumber) &&
    (statusOk || (isOverridden && overrideReason.trim().length > 0));

  const handleRecordExitDecision = (decision, customReason = '') => {
    setQuickRejectOpen(false);
    if (!ocrCompleted || !scanResult?.plateNumber) return;
    if ((decision === 'EXITED' || decision === 'RE-ENTRY') && !canProceed) return;
    setConfirmDecision(null);
    setRejectModalOpen(false);

    const now = new Date();
    const isRejected = decision === 'REJECTED';
    const isReentry = decision === 'RE-ENTRY';
    const entryRecord = {
      id: `EXIT-${Date.now().toString(36).toUpperCase()}`,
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
      exitStatus: decision,
      statusOk,
      overridden: !isRejected && !statusOk && isOverridden,
      overrideReason: isRejected
        ? customReason
        : !statusOk && isOverridden
          ? overrideReason.trim()
          : '',
      rejectReason: isRejected ? customReason : '',
      vehicleStatus: isReentry ? 'RE-ENTRY' : scanResult.record?.status || 'UNREGISTERED',
      terminalId: session?.terminalId || 'KAD-01-EXIT01',
      exitAt: now.toISOString(),
      exitTime: now.toTimeString().slice(0, 5),
    };

    mainExitGateHistoryService.addEntry(entryRecord);

    if (scanResult.record?.id) {
      const allVehicles = vehicleRegistrationService.getAll();
      const updatedVehicles = allVehicles.map((item) => {
        if (item.id !== scanResult.record.id) return item;
        return {
          ...item,
          exitTime: isReentry ? item.exitTime : entryRecord.exitTime,
          status: isReentry ? 'RE-ENTRY' : item.status,
          exitGateReentryApproved: isReentry ? true : item.exitGateReentryApproved,
          exitGatePhotoDataUrl: entryRecord.plateImageDataUrl || item.exitGatePhotoDataUrl,
          exitGatePlateDataUrl: entryRecord.plateCroppedDataUrl || item.exitGatePlateDataUrl,
          exitGateStatus: decision,
          exitOverrideReason: entryRecord.overrideReason || item.exitOverrideReason,
        };
      });
      localStorage.setItem('synthite_uws_vehicle_registrations_v25', JSON.stringify(updatedVehicles));
    }

    showToast({
      variant: isRejected ? 'warning' : 'success',
      title: isReentry ? 'Marked for Re-entry' : isRejected ? 'Exit Rejected' : 'Exit Submitted',
      message: isReentry
        ? `${entryRecord.plateNumber} set to RE-ENTRY.`
        : isRejected
          ? `${entryRecord.plateNumber} rejected at exit gate.`
          : `${entryRecord.plateNumber} exited through gate exit.`,
    });

    setLastEntry(entryRecord);
    handleDiscardScan();
  };

  return (
    <div className="min-h-screen lg:h-screen bg-surface text-ink-primary flex flex-col lg:overflow-hidden">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 min-h-0 flex flex-col p-3 sm:p-4 lg:p-6">
        <div className="flex-1 min-h-0 max-w-7xl w-full mx-auto flex flex-col gap-3">
          {/* Top Bar */}
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Icon name="logout" size={20} className="text-primary dark:text-primary-tint shrink-0" />
              <h1 className="font-display text-title-lg sm:text-headline-md text-ink-primary">
                Gate Exit
              </h1>
              <span className="uws-pill bg-primary text-primary-foreground font-mono">
                {session?.terminalId || 'KAD-01-EXIT01'}
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap justify-between sm:justify-end">
              {lastEntry && (
                <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-bright border border-border-subtle text-body-sm">
                  <Icon
                    name={lastEntry.exitStatus === 'RE-ENTRY' ? 'sync' : 'check_circle'}
                    size={16}
                    className={
                      lastEntry.exitStatus === 'RE-ENTRY'
                        ? 'text-[#7C3AED] shrink-0'
                        : 'text-status-success shrink-0'
                    }
                  />
                  <span className="text-ink-secondary">Last:</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    {lastEntry.plateNumber}
                  </span>
                  <span className="text-ink-secondary">• {formatTime(lastEntry.exitTime)}</span>
                  <span
                    className={`uws-pill text-white ${
                      lastEntry.exitStatus === 'RE-ENTRY'
                        ? 'bg-[#5B21B6]'
                        : lastEntry.exitStatus === 'REJECTED'
                          ? 'bg-[#DC2626]'
                          : 'bg-[#16A34A]'
                    }`}
                  >
                    {lastEntry.exitStatus}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate('/main-exit-gate/history')}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-2 shrink-0"
              >
                <Icon name="receipt_long" size={18} />
                <span>Exit Records</span>
              </button>
            </div>
          </div>

          {/* Main Responsive Grid */}
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4">
            {/* Left / Top: Capture — vehicle photo OR QR code scanner (same position) */}
            <section className="lg:col-span-6 uws-card rounded-none p-3 sm:p-4 flex flex-col gap-3 min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <Icon
                    name="photo_camera"
                    size={19}
                    className="text-primary dark:text-primary-tint"
                  />
                  <h2 className="font-display text-title-md text-ink-primary">
                    Exit Gate Vehicle Photo
                  </h2>
                </div>
              </div>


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
                          alt="Vehicle at exit gate"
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

                              <button
                  type="button"
                  onClick={handleCameraScan}
                  disabled={isScanning}
                  className="shrink-0 w-full uws-btn-primary rounded-none text-body-sm"
                >
                  <Icon name={isScanning ? 'sync' : ocrCompleted ? 'refresh' : 'photo_camera'} size={18} />
                  {isScanning ? 'Scanning Vehicle...' : ocrCompleted ? 'Retake Photo' : 'Take Photo'}
                </button>
            </section>

            {/* Right / Bottom: Exit Verification, Re-entry & Submit */}
            <section className="lg:col-span-6 uws-card rounded-none p-3 sm:p-4 flex flex-col gap-3.5 min-h-0">
              <div className="flex items-center gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                <Icon name="verified_user" size={19} className="text-primary dark:text-primary-tint" />
                <h2 className="font-display text-title-md text-ink-primary">
                  Exit Gate Verification
                </h2>
              </div>

              {/* Vehicle Number Input & Manual Edit */}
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
                        htmlFor="exitPlateInput"
                        className="block text-label-sm uppercase text-ink-primary mb-1"
                      >
                        Updated Number
                      </label>
                      <div className="relative">
                        <input
                          id="exitPlateInput"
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
                  <label htmlFor="exitPlateInput" className="block text-label-sm uppercase font-bold text-ink-secondary">
                    Vehicle Number
                  </label>
                  <div className="relative">
                    <input
                      id="exitPlateInput"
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

              {/* Compact Status Banner (OK or FALSE) */}
              {ocrCompleted && scanResult && (
                <div className="flex-1 flex flex-col gap-3 min-h-0">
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
                      {!statusOk && isOverridden && (
                        <span className="uws-pill bg-[#D97706] text-white border border-[#D97706]">
                          Manual Override
                        </span>
                      )}
                    </div>

                    {/* Plant Configuration › Gate Exit Operator › Exit Override Allowed */}
                    {!statusOk && plantConfigService.getConfig().exitOverrideAllowed !== false && (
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

                  {/* Manual Override Reason */}
                  {!statusOk && isOverridden && (
                    <div className="p-3 sm:p-3.5 border border-status-warning/50 bg-surface-low space-y-1.5">
                      <label
                        htmlFor="exitOverrideReason"
                        className="block text-label-sm uppercase font-bold text-ink-secondary"
                      >
                        Manual Override Reason <span className="text-status-error">*</span>
                      </label>
                      <input
                        id="exitOverrideReason"
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder="Enter override reason..."
                        className="uws-input rounded-none h-10 text-body-sm"
                        autoFocus
                      />
                    </div>
                  )}

                  {/* Matched Vehicle Summary */}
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

                  {/* Actions: Reject Exit (always shown) / Re-entry (Purple) / Submit Exit */}
                  <div className="mt-auto pt-2 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (autoRejectReason) {
                          setQuickRejectOpen(true);
                          return;
                        }
                        setRejectReasonChoice('');
                        setRejectOtherReason('');
                        setRejectModalOpen(true);
                      }}
                      className="h-9 flex-1 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Icon name="block" size={18} />
                      Reject Exit
                    </button>
                    {/* Plant Configuration › Gate Exit Operator › Re-entry Approval at Exit */}
                    {plantConfigService.getConfig().reentryApprovalAtExit !== false && (
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('RE-ENTRY')}
                      disabled={!canProceed}
                      className="h-9 flex-1 rounded-none bg-[#5B21B6] hover:bg-[#4C1D95] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Icon name="replay" size={18} />
                      Re-entry
                    </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDecision('EXITED')}
                      disabled={!canProceed}
                      className="h-9 flex-1 rounded-none bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Icon name="logout" size={18} />
                      Submit Exit
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />

      {confirmDecision &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={confirmDecision === 'RE-ENTRY' ? 'Confirm Re-entry' : 'Confirm Exit'}
          >
            <div
              className="fixed inset-0"
              onClick={() => setConfirmDecision(null)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
              <div className="space-y-2">
                <h3 className="font-display text-headline-md text-ink-primary">
                  {confirmDecision === 'RE-ENTRY' ? 'Confirm Re-entry?' : 'Confirm Vehicle Exit?'}
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  {confirmDecision === 'RE-ENTRY'
                    ? 'Mark this vehicle as RE-ENTRY'
                    : 'Record gate exit for'}
                  {!statusOk && isOverridden ? ' (via manual override)' : ''}:
                </p>
                <div className="font-mono text-[20px] font-bold tracking-wider text-primary dark:text-primary-tint pt-0.5">
                  {scanResult?.plateNumber}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmDecision(null)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleRecordExitDecision(confirmDecision)}
                  className={
                    confirmDecision === 'RE-ENTRY'
                      ? 'h-9 px-4 rounded-none bg-[#5B21B6] hover:bg-[#4C1D95] text-white font-semibold text-body-sm transition-colors'
                      : 'uws-btn-primary rounded-none h-9 px-4 text-body-sm'
                  }
                >
                  {confirmDecision === 'RE-ENTRY' ? 'Confirm Re-entry' : 'Confirm Exit'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <ConfirmModal
        open={quickRejectOpen}
        onClose={() => setQuickRejectOpen(false)}
        onConfirm={() => handleRecordExitDecision('REJECTED', autoRejectReason)}
        title="Reject Vehicle Exit?"
        description={`Do you want to reject ${scanResult?.plateNumber || 'this vehicle'}? Reason: ${autoRejectReason}`}
        icon="block"
        variant="danger"
        confirmLabel="Reject Exit"
        cancelLabel="Cancel"
      />

      {rejectModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Reject Exit"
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
                    Reject Vehicle Exit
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
                    options={REJECT_REASON_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                    placeholder="Select a reason..."
                    triggerClassName="h-10"
                  />
                </div>

                {rejectReasonChoice === 'Others' && (
                  <div>
                    <label
                      htmlFor="exitRejectOtherReason"
                      className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                    >
                      Specify Reason <span className="text-status-error">*</span>
                    </label>
                    <input
                      id="exitRejectOtherReason"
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
                    onClick={() => handleRecordExitDecision('REJECTED', resolvedRejectReason)}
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
