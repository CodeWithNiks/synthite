import React, { useEffect, useMemo, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { PlateValidationHint } from '../../components/common/PlateValidationHint';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { WeighbridgeApplicationStep } from '../../components/weighbridge/WeighbridgeApplicationStep';
import { WeighbridgeMicroSensorStep } from '../../components/weighbridge/WeighbridgeMicroSensorStep';
import { WeighbridgeQrSlipStep } from '../../components/weighbridge/WeighbridgeQrSlipStep';
import { WeighbridgeScaleStep } from '../../components/weighbridge/WeighbridgeScaleStep';
import {
  vehicleRegistrationService,
  createPlateCanvasDataUrl,
  createCroppedPlateDataUrl,
} from '../../services/vehicleRegistrationService';
import { weighbridgeRecordsService } from '../../services/weighbridgeRecordsService';
import { useFingerprint } from '../../components/common/FingerprintScanner';
import { useResultPopup } from '../../components/common/ResultPopup';
import { getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';
import { formatQuantityKg } from '../../utils/quantity';
import { validateIndianPlate, VALIDATION_STATUS } from '../../utils/plateValidation';

const ALLOCATION_WINDOW_MINUTES = 30;


// A wrongly formatted vehicle number never passes verification (no auto-proceed).
const isPlateFormatOk = (plate) => validateIndianPlate(plate).status === VALIDATION_STATUS.VALID;

function evaluateWeighbridgeChecks(record) {
  if (!record) {
    return {
      found: false,
      statusOk: false,
      statusLabel: 'NOT REGISTERED',
      statusMessage: 'Vehicle number not found in plant records (wrong or unregistered vehicle).',
      timeOk: false,
      timeLabel: 'N/A',
      timeMessage: 'No allotment record available.',
      canProceed: false,
    };
  }

  const validStatuses = [
    'WEIGHMENT BRIDGE',
    'ALLOTTED',
    'PREMISES',
    'RE-ENTRY',
    'EXITED',
    'BAY OUT',
  ];
  const isReentry = (record.reentryCount || 0) > 0 || record.status === 'RE-ENTRY';
  const isBlocked =
    record.status === 'AWAITING ALLOTMENT' ||
    record.status === 'SLOT OVERDUE' ||
    record.status === 'COMPLETED' ||
    record.transactionType === 'no_weighment';

  const statusOk = !isBlocked && (validStatuses.includes(record.status) || isReentry);

  let statusMessage = '';
  if (record.status === 'COMPLETED') {
    statusMessage = 'Weighbridge process is already COMPLETED for this trip.';
  } else if (record.transactionType === 'no_weighment') {
    statusMessage = 'Transaction type is No Weighment — weighbridge not required.';
  } else if (record.status === 'AWAITING ALLOTMENT' || record.status === 'SLOT OVERDUE') {
    statusMessage = `Status is ${record.status}. Bay must be allotted before weighbridge.`;
  } else if (isReentry) {
    statusMessage = `Re-entry vehicle (Trip #${(record.reentryCount || 0) + 1}) eligible for weighbridge.`;
  } else if (statusOk) {
    statusMessage = `Status ${record.status} is valid for gate weighbridge.`;
  } else {
    statusMessage = `Status ${record.status} is not eligible for gate weighbridge.`;
  }

  let timeOk = true;
  let timeLabel = 'NO ALLOTMENT';
  let timeMessage = 'No fixed bay time slot required.';

  if (record.allotment?.date && record.allotment?.time) {
    const slotDt = new Date(`${record.allotment.date}T${record.allotment.time}:00`);
    const diffMins = Math.round((Date.now() - slotDt.getTime()) / 60000);
    const absMins = Math.abs(diffMins);

    if (absMins <= ALLOCATION_WINDOW_MINUTES) {
      timeOk = true;
      timeLabel = 'WITHIN WINDOW';
      timeMessage = `Within ±${ALLOCATION_WINDOW_MINUTES} min of allotted time (${formatDateTime(record.allotment.date, record.allotment.time)}).`;
    } else if (diffMins < -ALLOCATION_WINDOW_MINUTES) {
      timeOk = false;
      timeLabel = 'EARLY';
      timeMessage = `${absMins} min before allotted time (${formatDateTime(record.allotment.date, record.allotment.time)}). Allowed window: ±${ALLOCATION_WINDOW_MINUTES} min.`;
    } else {
      timeOk = false;
      timeLabel = 'OUTSIDE WINDOW';
      timeMessage = `${absMins} min after allotted time (${formatDateTime(record.allotment.date, record.allotment.time)}). Allowed window: ±${ALLOCATION_WINDOW_MINUTES} min.`;
    }
  }

  return {
    found: true,
    statusOk,
    statusLabel: isReentry ? `${record.status} (RE-ENTRY)` : record.status,
    statusMessage,
    timeOk,
    timeLabel,
    timeMessage,
    canProceed: statusOk,
  };
}

export function WeighbridgeTerminalPage({ session }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();
  const { showResult } = useResultPopup();
  const [activeStep, setActiveStep] = useState('verify'); // 'verify' | 'cameras' | 'weighbridge' | 'qr'
  const [isScanning, setIsScanning] = useState(false);
  const [liveCaptureActive, setLiveCaptureActive] = useState(true);
  const [autoAdvanceSeconds, setAutoAdvanceSeconds] = useState(null);
  const [ocrCompleted, setOcrCompleted] = useState(false);
  const [ocrPlateNumber, setOcrPlateNumber] = useState('');
  const [plateInput, setPlateInput] = useState('');
  const [isManualEdit, setIsManualEdit] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [weighmentSummary, setWeighmentSummary] = useState(null);
  const [cameraMeta, setCameraMeta] = useState({});
  const [microMeta, setMicroMeta] = useState({});

  const plantVehicles = useMemo(
    () => vehicleRegistrationService.getAll(session?.plantId),
    [session?.plantId, activeStep]
  );

  const [confirmNewOpen, setConfirmNewOpen] = useState(false);
  const hasActiveTransaction = activeStep !== 'verify' || ocrCompleted;

  // Leave guard while a weighbridge transaction is in progress (refresh, Back, links).
  const leaveGuard = useLeaveGuard({
    when: hasActiveTransaction,
    label: 'weighbridge transaction',
    fallbackPath: '/weighment-terminal/home',
  });

  // Ask before discarding an in-progress transaction; from idle start right away.
  const requestStartNewWeighbridge = () => {
    if (hasActiveTransaction) {
      setConfirmNewOpen(true);
    } else {
      handleStartNewWeighbridge();
    }
  };

  useEffect(() => {
    if (searchParams.get('start') === '1') {
      handleStartNewWeighbridge();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleStartNewWeighbridge = () => {
    setConfirmNewOpen(false);
    setActiveStep('verify');
    setLiveCaptureActive(true);
    setAutoAdvanceSeconds(null);
    setOcrCompleted(false);
    setOcrPlateNumber('');
    setPlateInput('');
    setIsManualEdit(false);
    setScanResult(null);
    setWeighmentSummary(null);
  };


  const handleToggleManualEdit = async () => {
    if (isManualEdit) {
      setIsManualEdit(false);
      setPlateInput(ocrPlateNumber);
      if (ocrPlateNumber) {
        const ok = verifyPlate(ocrPlateNumber);
        if (!ok) setLiveCaptureActive(true);
      } else {
        setLiveCaptureActive(true);
      }
    } else {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize manual plate edit',
      });
      setLiveCaptureActive(false);
      setIsManualEdit(true);
    }
  };

  const verifyPlate = (plate, images = {}) => {
    const cleaned = (plate || '').trim().toUpperCase();
    if (!cleaned) {
      showToast({
        variant: 'warning',
        title: 'Vehicle Number Required',
        message: 'Scan a plate or enter a vehicle number to verify.',
      });
      return false;
    }

    const matched = plantVehicles.find(
      (r) => (r.vehicleNumber || '').toUpperCase() === cleaned
    );
    const baseChecks = evaluateWeighbridgeChecks(matched);
    const formatOk = isPlateFormatOk(cleaned);
    const checks = formatOk
      ? { ...baseChecks, formatOk: true }
      : {
          ...baseChecks,
          formatOk: false,
          canProceed: false,
          statusMessage: 'Vehicle number format is wrong — correct it before proceeding.',
        };

    setScanResult({
      plateNumber: cleaned,
      plateImageDataUrl:
        images.plateImageDataUrl ||
        matched?.vehicleImageDataUrl ||
        scanResult?.plateImageDataUrl ||
        '',
      plateCroppedDataUrl:
        images.plateCroppedDataUrl ||
        matched?.plateCroppedDataUrl ||
        scanResult?.plateCroppedDataUrl ||
        '',
      record: matched || null,
      checks,
    });

    if (checks.canProceed) {
      setLiveCaptureActive(false);
    }

    showResult(
      checks.canProceed
        ? { variant: 'success', title: 'Vehicle Verified', message: `${cleaned} — ${checks.statusMessage}` }
        : { variant: 'error', title: 'Vehicle Not Cleared', message: `${cleaned} — ${checks.statusMessage}` }
    );
    return checks.canProceed;
  };

  const handleCameraOcrScan = async () => {
    if (isScanning) return;
    setIsScanning(true);
    try {
      const ocr = await vehicleRegistrationService.runDemoPlateOcr();
      const okPool = plantVehicles.filter(
        (v) => evaluateWeighbridgeChecks(v).statusOk && isPlateFormatOk(v.vehicleNumber)
      );
      const errPool = plantVehicles.filter((v) => !evaluateWeighbridgeChecks(v).statusOk);
      const isRetry = Boolean(scanResult);
      const shouldPass = Math.random() < (isRetry ? 0.9 : 0.8);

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

      setOcrCompleted(true);
      setOcrPlateNumber(chosenPlate);
      setPlateInput(chosenPlate);
      setIsManualEdit(false);
      const passed = verifyPlate(chosenPlate, {
        plateImageDataUrl:
          chosenPlate === ocr.plateNumber ? ocr.imageDataUrl : createPlateCanvasDataUrl(chosenPlate),
        plateCroppedDataUrl:
          chosenPlate === ocr.plateNumber
            ? ocr.plateCroppedDataUrl
            : createCroppedPlateDataUrl(chosenPlate),
      });
      setLiveCaptureActive(!passed);
    } finally {
      setIsScanning(false);
    }
  };

  // Continuous AI live capturing on Step 1 until a valid vehicle is found (or user overrides)
  useEffect(() => {
    if (
      activeStep !== 'verify' ||
      !liveCaptureActive ||
      isManualEdit ||
      scanResult?.checks?.canProceed ||
      isScanning
    ) {
      return undefined;
    }
    const timer = setTimeout(() => {
      handleCameraOcrScan();
    }, 3000);
    return () => clearTimeout(timer);
  }, [activeStep, liveCaptureActive, isManualEdit, scanResult, isScanning]);

  // 10-second automatic countdown once vehicle verification passes (including after override)
  useEffect(() => {
    if (activeStep !== 'verify' || !scanResult?.checks?.canProceed) {
      setAutoAdvanceSeconds(null);
      return undefined;
    }
    setAutoAdvanceSeconds(10);
    const interval = setInterval(() => {
      setAutoAdvanceSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          setActiveStep('cameras');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [activeStep, scanResult]);

  const handleOpenWeighbridgeCapture = () => {
    setActiveStep('cameras');
  };

  const handleCompleteScaleWeight = (weightKg, scaleMeta = {}) => {
    const rec = scanResult?.record;
    if (!rec) return;
    const prevStatus = rec.status;
    const recon = scaleMeta.reconciliation || null;
    const isFinal =
      prevStatus === 'EXITED' || prevStatus === 'BAY OUT' || prevStatus === 'FINAL WEIGHMENT';
    const nextStatus = isFinal ? 'COMPLETED' : 'WEIGHMENT DONE';
    const nowTime = new Date().toTimeString().slice(0, 5);
    const recordedAt = `${new Date().toISOString().slice(0, 10)} ${nowTime}`;

    const all = vehicleRegistrationService.getAll();
    const updated = all.map((item) => {
      if (item.id !== rec.id) return item;
      return {
        ...item,
        status: nextStatus,
        firstWeightTime: item.firstWeightTime || nowTime,
        finalExitTime: isFinal ? nowTime : item.finalExitTime,
        lastWeighmentKg: Number(weightKg) || 0,
      };
    });
    localStorage.setItem('synthite_uws_vehicle_registrations_v25', JSON.stringify(updated));

    const skipQr = prevStatus === 'EXITED' || prevStatus === 'PREMISES';
    const terminalId = session?.terminalId || 'KAD-01-WB04';
    const qrId = skipQr
      ? null
      : `UWS-QR-${rec.txnNumber?.replace('SYN-', '') || 'WB04'}-${terminalId.slice(-4)}`;

    const activeInv = recon?.currentInvoice || rec.invoices?.[0];

    weighbridgeRecordsService.addRecord({
      txnNumber: rec.txnNumber,
      vehicleNumber: rec.vehicleNumber,
      vehicleType: rec.vehicleTypeLabel,
      entryReason: rec.entryReason,
      driverName: rec.driverName,
      driverPhone: rec.driverPhone,
      initialStatus: prevStatus,
      finalStatus: nextStatus,
      weightKg: Number(weightKg) || 0,
      isFinalWeighment: Boolean(recon?.isFinalWeighment),
      isReentry: Boolean(recon?.isReentry),
      previousWeightKg: recon?.previousWeightKg ?? null,
      bridgeDiffKg: recon?.bridgeDiffKg ?? null,
      microNetKg: recon?.microNetKg ?? null,
      microVsMainDiffKg: recon?.microVsMainDiffKg ?? null,
      invoiceDeclaredKg: recon?.invoiceDeclaredKg ?? null,
      invoiceVarianceKg: recon?.invoiceVarianceKg ?? null,
      invoiceMatchStatus: recon?.invoiceMatchStatus ?? null,
      lastInvoiceNumber: recon?.lastInvoiceNumber ?? null,
      recordedAt,
      terminalId,
      qrId,
      objectOverrideReason: cameraMeta.objectOverrideReason || '',
      cabinOverrideReason: cameraMeta.cabinOverrideReason || '',
      cabinDetectedCount: cameraMeta.cabinDetectedCount || 1,
      microOverrideReason: scaleMeta.microOverrideReason || '',
      currentInvoice: activeInv
        ? {
            invoiceNumber: getInvoiceNumber(activeInv),
            poNumber: getInvoicePoNumber(activeInv),
            materialName: activeInv.materialName || 'Raw Black Pepper',
            quantity: formatQuantityKg(activeInv.quantity || 0, activeInv.unit),
            supplier: activeInv.outsideCompany || 'Synthite Spice Extracts',
          }
        : undefined,
      images: {
        anprFull: scanResult?.plateImageDataUrl,
        plateCropped: scanResult?.plateCroppedDataUrl,
      },
    });

    setWeighmentSummary({
      record: rec,
      previousStatus: prevStatus,
      weightKg,
      recordedAt,
      reconciliation: recon,
    });
    setActiveStep('qr');
  };

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} showWeighbridgeId />

      <main className="flex-1 min-w-0 overflow-hidden p-4 lg:p-5 flex flex-col">
        <div className="max-w-content w-full mx-auto flex-1 min-h-0 flex flex-col gap-4">
          {/* Step 1: Weighbridge Automatic AI Live Scan & Verification */}
          {activeStep === 'verify' && (
            <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left: Full Camera Feed + Cropped Plate + Live AI Status */}
              <section className="lg:col-span-6 uws-card rounded-none p-4 flex flex-col gap-3 min-h-0">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                  <div className="flex items-center gap-2">
                    <Icon name="photo_camera" size={19} className="text-primary" />
                    <h2 className="font-display text-title-md text-ink-primary">
                      ANPR Camera Feed
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    {liveCaptureActive && !scanResult?.checks?.canProceed && (
                      <span className="uws-pill inline-flex items-center gap-1.5 bg-[#DC2626] text-white font-mono">
                        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                        AI LIVE CAPTURING
                      </span>
                    )}
                    <span className="font-mono text-mono-sm text-ink-secondary">CAM-ANPR-WB04</span>
                  </div>
                </div>

                {/* Full-height camera viewport */}
                <div className="flex-1 min-h-0 bg-[#0F172A] flex items-center justify-center overflow-hidden border border-border-subtle relative">
                  {scanResult?.plateImageDataUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          src: scanResult.plateImageDataUrl,
                          title: `Full Vehicle — ${scanResult.plateNumber}`,
                        })
                      }
                      className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      <img
                        src={scanResult.plateImageDataUrl}
                        alt="Full vehicle"
                        className="w-full h-full object-contain"
                      />
                    </button>
                  ) : (
                    <div className="text-center text-[#94A3B8] space-y-2.5">
                      <Icon
                        name={isScanning ? 'sync' : 'videocam'}
                        size={44}
                        className={isScanning ? 'animate-spin text-[#14B8A6]' : 'text-[#14B8A6]'}
                      />
                      <div className="font-mono text-mono-md uppercase text-white">
                        {isScanning ? 'AI Capturing Vehicle Plate...' : 'AI Live Camera Active — Waiting for Vehicle...'}
                      </div>
                      <div className="text-[12px] text-[#94A3B8]">
                        Continuous automatic ANPR detection running
                      </div>
                    </div>
                  )}
                </div>

                {/* Reserved Number Plate strip (always present so layout never shifts on scan) */}
                <div className="shrink-0 w-full h-14 bg-[#0F172A] border border-border-subtle flex items-center justify-center overflow-hidden">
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

              </section>

              {/* Right: Vehicle Number Update + Verification Checks + Weighbridge Application */}
              <section className="lg:col-span-6 uws-card rounded-none p-4 flex flex-col gap-3 min-h-0">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon name="verified_user" size={19} className="text-primary" />
                    <h2 className="font-display text-title-md text-ink-primary truncate">
                      Vehicle Verification
                    </h2>
                  </div>
                  <button
                  type="button"
                  onClick={requestStartNewWeighbridge}
                  className="h-9 px-4 rounded-none bg-gradient-to-r from-[#6D28D9] to-[#A855F7] hover:from-[#5B21B6] hover:to-[#9333EA] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
                >
                  <Icon name="restart_alt" size={16} />
                  Restart New
                </button>
                </div>

                {/* Vehicle Number Input & Manual Update (moved to right side) */}
                {ocrCompleted && isManualEdit ? (
                  <div className="shrink-0 space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                          OCR Scanned
                        </label>
                        <input
                          type="text"
                          value={ocrPlateNumber}
                          disabled
                          className="uws-input rounded-none h-9 font-mono text-mono-md uppercase bg-surface-low text-ink-secondary"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="wbPlateInput"
                          className="block text-label-sm uppercase text-ink-primary mb-1"
                        >
                          Updated Number
                        </label>
                        <div className="relative">
                          <input
                            id="wbPlateInput"
                            type="text"
                            value={plateInput}
                            onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
                            placeholder="Enter number"
                            className="uws-input rounded-none h-9 pr-9 font-mono text-mono-md uppercase"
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
                      onClick={() => verifyPlate(plateInput)}
                      className="w-full uws-btn-secondary rounded-none h-9 text-body-sm"
                    >
                      Update & Verify
                    </button>
                  </div>
                ) : (
                  <div className="shrink-0 space-y-1">
                    <label
                      htmlFor="wbPlateInput"
                      className="block text-label-sm uppercase font-bold text-ink-secondary"
                    >
                      Vehicle Number
                    </label>
                    <div className="relative">
                      <input
                        id="wbPlateInput"
                        type="text"
                        value={plateInput}
                        disabled
                        placeholder="Run OCR scan to capture"
                        className="uws-input rounded-none h-9 pr-9 font-mono text-mono-md uppercase disabled:bg-surface-low"
                      />
                      {ocrCompleted && (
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

                {!scanResult ? (
                  <div className="flex-1 flex items-center justify-center text-center text-ink-secondary text-body-md">
                    Scan or enter a vehicle number to check allocated time window and status.
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col justify-between gap-3 min-h-0">
                    <div className="space-y-2.5">
                      {/* Light Blue Gradient Vehicle Number Banner with Yellow Text */}
                      <div className="p-3.5 border border-[#3B82F6] bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#60A5FA] text-white flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-[22px] leading-tight font-bold tracking-wider text-[#FACC15]">
                            {scanResult.plateNumber}
                          </div>
                          {scanResult.record && (
                            <div className="text-body-sm text-white/95 mt-0.5">
                              {scanResult.record.txnNumber} · {scanResult.record.vehicleTypeLabel} ·{' '}
                              <span className="capitalize">{scanResult.record.entryReason}</span>
                            </div>
                          )}
                        </div>
                        {scanResult.record?.allotment && (
                          <div className="text-right font-mono text-mono-sm">
                            <div className="text-[#FEF08A] font-bold">
                              {scanResult.record.allotment.bayId}
                            </div>
                            <div className="text-white/95">
                              {formatDateTime(scanResult.record.allotment.date, scanResult.record.allotment.time)}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Check 1: Vehicle & Status */}
                      <div
                        className={`p-3 border flex items-center gap-2.5 ${
                          scanResult.checks.statusOk
                            ? 'border-[#16A34A] bg-gradient-to-r from-[#16A34A] to-[#22C55E] text-white'
                            : 'border-[#DC2626] bg-gradient-to-r from-[#DC2626] to-[#EF4444] text-white'
                        }`}
                      >
                        <Icon
                          name={scanResult.checks.statusOk ? 'check_circle' : 'error'}
                          size={19}
                          className="shrink-0"
                        />
                        <div className="text-body-sm font-bold">
                          Status: {scanResult.checks.statusLabel}
                        </div>
                      </div>

                      {/* Check 2: Allocated Time (+/- 30 min window) */}
                      <div
                        className={`p-3 border flex items-center gap-2.5 ${
                          scanResult.checks.timeOk
                            ? 'border-[#16A34A] bg-gradient-to-r from-[#16A34A] to-[#22C55E] text-white'
                            : 'border-[#D97706] bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white'
                        }`}
                      >
                        <Icon
                          name={scanResult.checks.timeOk ? 'schedule' : 'warning'}
                          size={19}
                          className="shrink-0"
                        />
                        <div className="text-body-sm font-bold">
                          Allocated Time (±{ALLOCATION_WINDOW_MINUTES} min):{' '}
                          {scanResult.checks.timeLabel}
                        </div>
                      </div>
                    </div>

                    {/* Weighbridge Application Action */}
                    {/* Automatic 10-second advance banner when verified; NO Next button when failed */}
                    {scanResult.checks.canProceed ? (
                      <div className="shrink-0 p-3 border flex items-center justify-between gap-3 bg-[#0D9488] text-white border-[#0D9488]">
                        <div className="text-body-sm font-semibold">
                          Vehicle verified — Automatically proceeding in{' '}
                          <strong className="font-mono">{autoAdvanceSeconds ?? 10} sec</strong>
                        </div>
                        <button
                          type="button"
                          onClick={handleOpenWeighbridgeCapture}
                          className="h-9 px-4 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors dark:bg-white dark:hover:bg-[#CCFBF1] dark:text-[#0F766E] text-white font-semibold text-body-sm shrink-0"
                        >
                          Proceed Now
                        </button>
                      </div>
                    ) : (
                      <div className="shrink-0 p-3 border text-body-sm font-medium flex items-center gap-2 bg-[#DC2626] text-white border-[#DC2626]">
                        <Icon name="info" size={18} className="shrink-0" />
                        {scanResult.checks.formatOk === false ? (
                          <span>
                            Vehicle number format is wrong. Use <strong>Edit Manually</strong> (override)
                            above to correct the number — it cannot proceed until the format is valid.
                          </span>
                        ) : (
                          <span>
                            Live scan failed verification. Use <strong>Edit Manually</strong> (override)
                            above to correct the vehicle number.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>
              </div>
            </div>
          )}

          {/* Step 2: Two Cameras Component (same route) */}
          {activeStep === 'cameras' && (
            <WeighbridgeApplicationStep
              record={scanResult?.record}
              onRestart={requestStartNewWeighbridge}
              onComplete={(meta) => {
                setCameraMeta(meta || {});
                setActiveStep('micro');
              }}
            />
          )}

          {/* Step 3: Micro Sensor Page (single page, starts NOT OK, AI auto-scans after 3s) */}
          {activeStep === 'micro' && (
            <WeighbridgeMicroSensorStep
              record={scanResult?.record}
              onRestart={requestStartNewWeighbridge}
              onNext={(meta) => {
                setMicroMeta(meta || {});
                setActiveStep('weighbridge');
              }}
            />
          )}

          {/* Step 4: Automatic Weighbridge Scale Page */}
          {activeStep === 'weighbridge' && (
            <WeighbridgeScaleStep
              record={scanResult?.record}
              session={session}
              microMeta={microMeta}
              onDiscard={handleStartNewWeighbridge}
              onRestart={requestStartNewWeighbridge}
              onNext={handleCompleteScaleWeight}
            />
          )}

          {/* Step 4: QR PDF Slip / Completion (same route) */}
          {activeStep === 'qr' && (
            <WeighbridgeQrSlipStep
              record={weighmentSummary?.record}
              previousStatus={weighmentSummary?.previousStatus}
              weightKg={weighmentSummary?.weightKg}
              recordedAt={weighmentSummary?.recordedAt}
              reconciliation={weighmentSummary?.reconciliation}
              session={session}
              onReset={handleStartNewWeighbridge}
              onRestart={requestStartNewWeighbridge}
            />
          )}
        </div>
      </main>

      <ImagePreviewModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
      />

      <ConfirmDialog
        isOpen={confirmNewOpen}
        title="Start New Weighbridge?"
        message="The current weighbridge transaction will be discarded and you will start again from vehicle scan. Do you want to continue?"
        confirmLabel="Yes, Start New"
        cancelLabel="Cancel"
        onConfirm={handleStartNewWeighbridge}
        onCancel={() => setConfirmNewOpen(false)}
      />

      {leaveGuard.dialog}
    </div>
  );
}
