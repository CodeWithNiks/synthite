import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatTime } from '../../utils/dateFormat';
import { InvoiceNumberBadge, PoNumberBadge } from '../../components/common/PoNumberBadge';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { useFingerprint } from '../../components/common/FingerprintScanner';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { BaseDrawer } from '../../drawers/common/BaseDrawer';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { toAppPath } from '../../utils/appPath';

const MASTER_CONTAINERS = [
  {
    value: 'wooden-crate-std',
    label: 'Wooden Crate (Standard)',
    weightKg: 45,
    dimensions: '120 × 100 × 90 cm',
  },
  {
    value: 'hdpe-drum-200',
    label: 'HDPE Drum (200L)',
    weightKg: 9.5,
    dimensions: '58 × 58 × 93 cm',
  },
  {
    value: 'steel-drum-210',
    label: 'Steel Drum (210L)',
    weightKg: 18,
    dimensions: '58 × 58 × 88 cm',
  },
  {
    value: 'ibc-tote-1000',
    label: 'IBC Tote Tank (1000L)',
    weightKg: 58,
    dimensions: '120 × 100 × 116 cm',
  },
  {
    value: 'corrugated-box',
    label: 'Corrugated Carton Box',
    weightKg: 1.8,
    dimensions: '60 × 40 × 40 cm',
  },
  {
    value: 'jumbo-fibc-1t',
    label: 'Jumbo FIBC Bag (1T)',
    weightKg: 2.5,
    dimensions: '90 × 90 × 110 cm',
  },
];

const MASTER_PALLETS = [
  {
    value: 'euro-pallet-epal',
    label: 'Euro Wooden Pallet (EPAL)',
    weightKg: 25,
    dimensions: '120 × 80 × 14.4 cm',
  },
  {
    value: 'std-block-pallet',
    label: 'Standard Block Pallet',
    weightKg: 28,
    dimensions: '120 × 100 × 14.5 cm',
  },
  {
    value: 'hd-plastic-pallet',
    label: 'Heavy-Duty Plastic Pallet',
    weightKg: 18,
    dimensions: '120 × 100 × 15 cm',
  },
  {
    value: 'export-2way-pallet',
    label: 'Two-Way Export Pallet',
    weightKg: 20,
    dimensions: '110 × 110 × 13 cm',
  },
];

function createMicroWeighSnapshotSvg(weightKg, timestamp) {
  const safeWeight = Number(weightKg || 0).toFixed(2);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="#0F172A"/>
    <rect x="20" y="20" width="600" height="320" fill="#1E293B" stroke="#334155" stroke-width="2"/>
    <rect x="170" y="130" width="300" height="145" fill="#334155" stroke="#22C55E" stroke-width="3"/>
    <rect x="210" y="155" width="90" height="100" fill="#0F3D7A" stroke="#60A5FA" stroke-width="2"/>
    <rect x="315" y="175" width="115" height="80" fill="#B45309" stroke="#FACC15" stroke-width="2"/>
    <rect x="170" y="275" width="300" height="16" fill="#475569"/>
    <text x="36" y="48" fill="#60A5FA" font-family="monospace" font-size="14" font-weight="bold">CAM-BAY-01 • MICRO-WEIGHMENT SNAPSHOT</text>
    <text x="604" y="48" fill="#94A3B8" font-family="monospace" font-size="13" text-anchor="end">${timestamp}</text>
    <rect x="170" y="96" width="175" height="28" fill="#22C55E"/>
    <text x="180" y="115" fill="#052E16" font-family="monospace" font-size="13" font-weight="bold">WEIGHT: ${safeWeight} KG</text>
    <text x="320" y="320" fill="#CBD5E1" font-family="monospace" font-size="12" text-anchor="middle">AUTO-CAPTURED FROM SCALE &amp; CAMERA</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function CameraFeedCard({
  title,
  camId,
  isActive,
  badgeText,
  aiLabel,
  idleLabel,
  startLabel,
  stopLabel,
  disabled = false,
  onToggle,
  isError = false,
  errorLabel = 'AI anomaly detected — camera feed frozen',
}) {
  return (
    <div className="border border-border-subtle bg-surface-bright flex flex-col min-h-0 h-full overflow-hidden">
      {/* Camera Header */}
      <div className="px-3 py-2 bg-[#1E293B] border-b border-[#334155] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Icon name="videocam" size={16} className="text-[#60A5FA] shrink-0" />
          <span className="font-mono text-[12px] font-bold text-white truncate">{title}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-[11px] text-[#94A3B8]">{camId}</span>
          {isError ? (
            <span className="uws-pill inline-flex items-center gap-1 bg-[#DC2626] text-white font-mono">
              <Icon name="error" size={12} />
              AI Error
            </span>
          ) : isActive ? (
            <span className="uws-pill inline-flex items-center gap-1 bg-[#DC2626] text-white font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              Live AI
            </span>
          ) : (
            <span className="uws-pill bg-[#334155] text-[#CBD5E1] font-mono">
              Idle
            </span>
          )}
        </div>
      </div>

      {/* Camera Feed Viewport */}
      <div className="flex-1 min-h-0 bg-[#0F172A] flex flex-col items-center justify-center p-4 text-center relative overflow-hidden">
        {isError ? (
          <>
            <div className="relative w-3/4 max-w-sm h-2/3 border-2 border-[#DC2626] bg-[#DC2626]/10 flex items-center justify-center">
              <span className="uws-pill absolute -top-5 left-0 bg-[#DC2626] text-white font-mono">
                Anomaly Detected
              </span>
              <div className="text-center space-y-1">
                <Icon name="warning" size={32} className="text-[#F87171] mx-auto" />
                <div className="font-mono text-[11px] text-[#FECACA]">{errorLabel}</div>
              </div>
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#F87171] uppercase">
              Feed Frozen • New Weighment Required
            </div>
          </>
        ) : isActive ? (
          <>
            <div className="relative w-3/4 max-w-sm h-2/3 border-2 border-[#22C55E] flex items-center justify-center">
              <span className="uws-pill absolute -top-5 left-0 bg-[#22C55E] text-[#052E16] font-mono">
                {badgeText}
              </span>
              <div className="text-center space-y-1">
                <Icon name="center_focus_strong" size={32} className="text-[#22C55E] mx-auto" />
                <div className="font-mono text-[11px] text-[#DCFCE7]">{aiLabel}</div>
              </div>
            </div>
            <div className="mt-2 font-mono text-[10px] text-[#94A3B8] uppercase">
              Auto-Monitoring Active • Real-Time Stream
            </div>
          </>
        ) : (
          <div className="text-[#94A3B8] space-y-2">
            <Icon name="videocam_off" size={32} className="mx-auto opacity-80" />
            <div className="font-mono text-[11px] uppercase">{idleLabel}</div>
          </div>
        )}
      </div>
    </div>
  );
}

// Anomaly types the camera AI can report (demo).
const ANOMALY_TYPES = [
  'Items on the weighing platform were moved after the weight was captured',
  'Weighment altered — material added or removed during capture',
  'Person interfered with the items on the weighing platform',
  'Camera view blocked or covered during weighment',
  'Camera position changed — scene does not match the weighment',
];

export function BayOperatorMonitoringPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const location = useLocation();
  const routeState = location.state || {};

  const initialRecord = useMemo(() => {
    if (routeState.record) return routeState.record;
    if (routeState.recordId) {
      return (
        vehicleRegistrationService
          .getAll(session?.plantId)
          .find((v) => v.id === routeState.recordId) || null
      );
    }
    return null;
  }, [routeState.record, routeState.recordId, session?.plantId]);

  const [record, setRecord] = useState(initialRecord);
  const [newInvoiceFound, setNewInvoiceFound] = useState(Boolean(initialRecord));

  // When no active vehicle/invoice is loaded, keep camera open and auto-detect a New Invoice after random 1-20s
  useEffect(() => {
    if (record) return undefined;
    const delayMs = (Math.floor(Math.random() * 20) + 1) * 1000;
    const timer = setTimeout(() => {
      const all = vehicleRegistrationService.getAll(session?.plantId);
      const specialPool = all.filter(
        (v) => v.entryReason !== 'loading' && v.allotment?.specialWeighment
      );
      const pool = specialPool.length > 0 ? specialPool : all;
      if (pool.length === 0) return;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      const nowTime = new Date().toTimeString().slice(0, 5);
      const updated = vehicleRegistrationService.getAll().map((item) =>
        item.id === picked.id ? { ...item, status: 'BAY IN', bayInTime: nowTime } : item
      );
      localStorage.setItem('synthite_uws_vehicle_registrations_v37', JSON.stringify(updated));

      setRecord(picked);
      setNewInvoiceFound(true);
      setIsDockMonitoring(true);
      setHasStartedMonitoring(true);

      showToast({
        variant: 'success',
        title: 'New Invoice Found',
        message: `${picked.vehicleNumber} (${picked.txnNumber}) — monitoring started.`,
      });
    }, delayMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record, session?.plantId]);

  const operationType =
    routeState.operationType || (record?.entryReason === 'loading' ? 'loading' : 'unloading');
  const operationTitle = operationType === 'loading' ? 'Loading' : 'Unloading';
  const isUnloading = operationType === 'unloading';
  const isSpecialMicroUnloading = !record || (isUnloading && Boolean(record?.allotment?.specialWeighment));

  // Separate camera states — auto-start monitoring when arriving from QR scan
  const [isDockMonitoring, setIsDockMonitoring] = useState(true);
  const [hasStartedMonitoring, setHasStartedMonitoring] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [completeModalOpen, setCompleteModalOpen] = useState(false);

  // Current micro-weight form state (inside drawer)
  const [grossWeightKg, setGrossWeightKg] = useState(0);
  const [isCapturingWeight, setIsCapturingWeight] = useState(false);
  const [capturedImage, setCapturedImage] = useState('');
  const [previewImage, setPreviewImage] = useState(null);
  const [selectedContainer, setSelectedContainer] = useState('');
  const [containerCount, setContainerCount] = useState('1');
  const [containers, setContainers] = useState([]);

  const [selectedPallet, setSelectedPallet] = useState('');
  const [palletCount, setPalletCount] = useState('1');
  const [pallets, setPallets] = useState([]);

  const [recordedWeights, setRecordedWeights] = useState([]);
  // Simulated camera AI anomaly: freezes the screen until weighment is restarted.
  const [anomalyEvent, setAnomalyEvent] = useState(null);
  // Runs stopped by an anomaly, grouped as Anomaly Weighment 1, #2… (last weight = anomaly).
  const [anomalyGroups, setAnomalyGroups] = useState([]);
  const [simulateConfirmOpen, setSimulateConfirmOpen] = useState(false);
  const { verifyFingerprint } = useFingerprint();
  const [expandedWeightId, setExpandedWeightId] = useState(null);
  const [leaveTarget, setLeaveTarget] = useState(null);
  const isExitingRef = useRef(false);

  // Guard against reloading, closing tab, browser Back, or clicking links while operation is active
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isExitingRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    const handlePopState = () => {
      if (isExitingRef.current) return;
      window.history.pushState({ bayOpGuard: true }, '', window.location.href);
      setLeaveTarget({ type: 'back' });
    };

    const handleLinkClick = (e) => {
      if (isExitingRef.current) return;
      const anchor = e.target.closest('a[href]');
      if (!anchor) return;
      const href = toAppPath(anchor.getAttribute('href'));
      if (!href || href.startsWith('#') || anchor.target === '_blank') return;
      if (href === toAppPath(window.location.pathname)) return;
      e.preventDefault();
      e.stopPropagation();
      setLeaveTarget({ type: 'path', path: href });
    };

    window.history.pushState({ bayOpGuard: true }, '', window.location.href);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('click', handleLinkClick, true);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('click', handleLinkClick, true);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen && !historyDrawerOpen && !completeModalOpen && !leaveTarget) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setHistoryDrawerOpen(false);
        setCompleteModalOpen(false);
        setLeaveTarget(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, historyDrawerOpen, completeModalOpen, leaveTarget]);

  const containerOptions = useMemo(
    () =>
      MASTER_CONTAINERS.map((c) => ({
        value: c.value,
        label: `${c.label} — ${c.weightKg} KG | ${c.dimensions}`,
        searchText: `${c.label} ${c.weightKg} ${c.dimensions}`,
      })),
    []
  );

  const palletOptions = useMemo(
    () =>
      MASTER_PALLETS.map((p) => ({
        value: p.value,
        label: `${p.label} — ${p.weightKg} KG | ${p.dimensions}`,
        searchText: `${p.label} ${p.weightKg} ${p.dimensions}`,
      })),
    []
  );

  const containerTareKg = useMemo(
    () => containers.reduce((sum, item) => sum + item.weightKg * item.count, 0),
    [containers]
  );

  const palletTareKg = useMemo(
    () => pallets.reduce((sum, item) => sum + item.weightKg * item.count, 0),
    [pallets]
  );

  const totalTareKg = containerTareKg + palletTareKg;
  const parsedGross = Number(grossWeightKg) || 0;
  const netWeightKg = parsedGross > 0 ? Math.max(0, parsedGross - totalTareKg) : 0;

  const handleAddContainer = () => {
    const master = MASTER_CONTAINERS.find((c) => c.value === selectedContainer);
    const qty = Math.max(1, parseInt(containerCount, 10) || 1);
    if (!master) {
      showToast({
        variant: 'error',
        title: 'Select Container',
        message: 'Please choose a container type.',
      });
      return;
    }

    setContainers((prev) => {
      const idx = prev.findIndex((item) => item.value === master.value);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], count: next[idx].count + qty };
        return next;
      }
      return [...prev, { ...master, count: qty }];
    });
    setSelectedContainer('');
    setContainerCount('1');
  };

  const handleAddPallet = () => {
    const master = MASTER_PALLETS.find((p) => p.value === selectedPallet);
    const qty = Math.max(1, parseInt(palletCount, 10) || 1);
    if (!master) {
      showToast({
        variant: 'error',
        title: 'Select Pallet',
        message: 'Please choose a pallet type.',
      });
      return;
    }

    setPallets((prev) => {
      const idx = prev.findIndex((item) => item.value === master.value);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], count: next[idx].count + qty };
        return next;
      }
      return [...prev, { ...master, count: qty }];
    });
    setSelectedPallet('');
    setPalletCount('1');
  };

  const handleCaptureMachineWeight = async (tareOverride = null) => {
    setIsCapturingWeight(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 350));
      const baseTare = tareOverride !== null ? tareOverride : totalTareKg;
      const simulated = Math.round((baseTare + 180 + Math.random() * 650) * 100) / 100;
      const ts = new Date().toTimeString().slice(0, 8);
      setGrossWeightKg(simulated);
      setCapturedImage(createMicroWeighSnapshotSvg(simulated, ts));
    } finally {
      setIsCapturingWeight(false);
    }
  };

  const handleCaptureImageOnly = () => {
    const ts = new Date().toTimeString().slice(0, 8);
    setCapturedImage(createMicroWeighSnapshotSvg(grossWeightKg || 0, ts));
  };

  const handleOpenDrawer = () => {
    setDrawerOpen(true);
    if (!grossWeightKg || !capturedImage) {
      handleCaptureMachineWeight();
    }
  };

  const resetWeightForm = () => {
    setGrossWeightKg(0);
    setCapturedImage('');
    setSelectedContainer('');
    setContainerCount('1');
    setContainers([]);
    setSelectedPallet('');
    setPalletCount('1');
    setPallets([]);
  };

  const handleSaveWeight = () => {
    if (parsedGross <= 0) {
      showToast({
        variant: 'error',
        title: 'Gross Weight Required',
        message: 'Capture weight from machine before saving.',
      });
      return;
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const entry = {
      id: `MW-${Date.now()}`,
      index: recordedWeights.length + 1,
      time: nowTime,
      grossWeightKg: parsedGross,
      containerTareKg,
      palletTareKg,
      totalTareKg,
      netWeightKg,
      containers,
      pallets,
      imageDataUrl: capturedImage,
    };

    setRecordedWeights((prev) => [entry, ...prev]);
    setExpandedWeightId(entry.id);
    resetWeightForm();
    setDrawerOpen(false);

    showToast({
      variant: 'success',
      title: 'Micro-Weight Recorded',
      message: `Weight ${entry.index} saved — Net: ${entry.netWeightKg.toFixed(2)} KG.`,
    });
  };

  // Recorded Weights drawer: ongoing weighment first, then each anomaly group.
  const weightRows = useMemo(() => {
    if (recordedWeights.length === 0 && anomalyGroups.length === 0) return [];
    const rows = [
      { __header: true, key: 'hdr-ongoing', label: 'Ongoing Weighment', note: `${recordedWeights.length} weight(s)` },
    ];
    if (recordedWeights.length === 0) rows.push({ __empty: true, key: 'empty-ongoing' });
    rows.push(...recordedWeights);
    [...anomalyGroups].reverse().forEach((g) => {
      rows.push({
        __header: true,
        anomaly: true,
        key: `hdr-${g.id}`,
        label: `Anomaly Weighment ${g.run}`,
        note: `Anomaly at Weight ${g.anomalyIndex}`,
      });
      rows.push(...[...g.weights].reverse());
    });
    return rows;
  }, [recordedWeights, anomalyGroups]);

  // Demo: camera AI throws an anomaly. The scan in progress is discarded and every weight
  // recorded so far is registered as an anomaly weighment (kept, but not counted).
  const handleSimulateAnomaly = () => {
    setSimulateConfirmOpen(false);
    const reason = ANOMALY_TYPES[Math.floor(Math.random() * ANOMALY_TYPES.length)];
    const sorted = [...recordedWeights].sort((a, b) => a.index - b.index);
    const last = sorted[sorted.length - 1];
    let group = null;
    if (last) {
      group = {
        id: `ANOM-${Date.now()}`,
        run: anomalyGroups.length + 1,
        at: new Date().toISOString(),
        anomalyIndex: last.index,
        weights: sorted.map((w) =>
          w.id === last.id ? { ...w, anomalyDetected: true, anomalyReason: reason } : w
        ),
      };
      setAnomalyGroups((prev) => [...prev, group]);
    }
    setRecordedWeights([]);
    resetWeightForm();
    setDrawerOpen(false);
    setHistoryDrawerOpen(false);
    setAnomalyEvent({ group, reason, at: new Date().toISOString() });
    showToast({
      variant: 'error',
      title: 'Anomaly Detected',
      message: group
        ? `Weight ${group.anomalyIndex} registered as anomaly — run grouped as Anomaly Weighment ${group.run}.`
        : 'Camera AI anomaly — current scan discarded.',
    });
  };

  // Starting a new weighment after an anomaly needs fingerprint authorization.
  const handleRestartAfterAnomaly = async () => {
    await verifyFingerprint({
      title: 'Authorize New Weighment',
      message: 'Scan fingerprint to start a new weighment after the anomaly',
    });
    setAnomalyEvent(null);
    setIsDockMonitoring(true);
    showToast({
      variant: 'success',
      title: 'New Weighment Started',
      message: 'New weighment started from Weight 1.',
    });
  };

  const handleRejectProduct = (reason) => {
    setRejectOpen(false);
    setIsDockMonitoring(false);

    const nowTime = new Date().toTimeString().slice(0, 5);
    if (record?.id) {
      const all = vehicleRegistrationService.getAll();
      const updated = all.map((item) => {
        if (item.id !== record.id) return item;
        return {
          ...item,
          status: 'BAY OUT',
          bayOutTime: nowTime,
          productRejected: true,
          productRejectionReason: reason,
        };
      });
      localStorage.setItem('synthite_uws_vehicle_registrations_v25', JSON.stringify(updated));
    }

    bayOperatorHistoryService.saveRecord({
      vehicleRecordId: record?.id,
      txnNumber: record?.txnNumber,
      vehicleNumber: record?.vehicleNumber,
      vehicleTypeLabel: record?.vehicleTypeLabel,
      transactionType: record?.transactionType,
      allottedBay: record?.allotment?.bayId,
      operationType,
      specialMicroWeighment: Boolean(record?.allotment?.specialWeighment),
      status: 'REJECTED',
      rejectionReason: reason,
      driverName: record?.driverName,
      driverPhone: record?.driverPhone,
      driverLicense: record?.driverLicense,
      isLocalDriver: record?.isLocalDriver,
      plateImageDataUrl: record?.plateImageDataUrl,
      plateCroppedDataUrl: record?.plateCroppedDataUrl,
      driverPhotoDataUrl: record?.driverPhotoDataUrl,
      invoices: record?.invoices || [],
      weights: recordedWeights,
      anomalyWeighments: anomalyGroups,
      anomalySummary: anomalyGroups.length
        ? anomalyGroups.map((g) => `Anomaly Weighment ${g.run}: Weight ${g.anomalyIndex}`).join(' · ')
        : '',
    });

    showToast({
      variant: 'error',
      title: 'Material Rejected & Bay Closed',
      message: `${record?.vehicleNumber || 'Vehicle'} rejected: ${reason}`,
    });

    isExitingRef.current = true;
    navigate('/microweighment-operator/terminal', { replace: true });
  };

  const handleConfirmCompleteProcess = () => {
    setCompleteModalOpen(false);
    setIsDockMonitoring(false);

    const nowTime = new Date().toTimeString().slice(0, 5);
    if (record?.id) {
      const all = vehicleRegistrationService.getAll();
      const updated = all.map((item) => {
        if (item.id !== record.id) return item;
        return {
          ...item,
          status: 'BAY OUT',
          bayOutTime: nowTime,
        };
      });
      localStorage.setItem('synthite_uws_vehicle_registrations_v25', JSON.stringify(updated));
    }

    bayOperatorHistoryService.saveRecord({
      vehicleRecordId: record?.id,
      txnNumber: record?.txnNumber,
      vehicleNumber: record?.vehicleNumber,
      vehicleTypeLabel: record?.vehicleTypeLabel,
      transactionType: record?.transactionType,
      allottedBay: record?.allotment?.bayId,
      operationType,
      specialMicroWeighment:
        isUnloading && Boolean(record?.allotment?.specialWeighment || recordedWeights.length > 0),
      status: 'COMPLETED',
      driverName: record?.driverName,
      driverPhone: record?.driverPhone,
      driverLicense: record?.driverLicense,
      isLocalDriver: record?.isLocalDriver,
      plateImageDataUrl: record?.plateImageDataUrl,
      plateCroppedDataUrl: record?.plateCroppedDataUrl,
      driverPhotoDataUrl: record?.driverPhotoDataUrl,
      invoices: record?.invoices || [],
      weights: isUnloading ? recordedWeights : [],
      anomalyWeighments: isUnloading ? anomalyGroups : [],
      anomalySummary: anomalyGroups.length
        ? anomalyGroups.map((g) => `Anomaly Weighment ${g.run}: Weight ${g.anomalyIndex}`).join(' · ')
        : '',
    });

    setAnomalyGroups([]);

    showToast({
      variant: 'success',
      title: `${operationTitle} Completed`,
      message: `${record?.vehicleNumber || 'Vehicle'} bay process completed. Camera ready for next invoice.`,
    });

    setRecordedWeights([]);
    setRecord(null);
    setNewInvoiceFound(false);
    setIsDockMonitoring(true);
    setHasStartedMonitoring(true);
  };

  const canCompleteProcess = Boolean(record);

  return (
    <div className="h-screen bg-surface text-ink-primary flex flex-col overflow-hidden">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 min-h-0 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
        {/* Header Row (NO Back button) */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Icon
              name="monitoring"
              size={20}
              className="text-primary dark:text-primary-tint shrink-0"
            />
            <h1 className="font-display text-title-lg sm:text-headline-md text-ink-primary">
              {isSpecialMicroUnloading
                ? 'Unloading & Micro-Weighment'
                : `${operationTitle} Operation`}
            </h1>
            {record?.vehicleNumber && (
              <span className="uws-pill bg-[#FACC15] text-[#0F172A] border-[#0F172A] font-mono">
                {record.vehicleNumber}
              </span>
            )}
            {record?.txnNumber && (
              <span className="uws-pill bg-primary text-primary-foreground font-mono">
                {record.txnNumber}
              </span>
            )}
            {!record ? (
              <span className="uws-pill bg-[#0D9488] text-white font-mono inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                Camera Active — Waiting for New Invoice
              </span>
            ) : (
              newInvoiceFound && (
                <span className="uws-pill bg-[#16A34A] text-white font-mono inline-flex items-center gap-1">
                  <Icon name="check_circle" size={14} />
                  New Invoice Found
                </span>
              )
            )}
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            {record && isSpecialMicroUnloading && (
              <>
                <button
                  type="button"
                  onClick={() => setSimulateConfirmOpen(true)}
                  disabled={Boolean(anomalyEvent)}
                  className="h-9 px-4 rounded-none border border-[#DC2626] bg-surface-bright text-[#DC2626] hover:bg-[#DC2626] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
                >
                  <Icon name="warning" size={16} />
                  Simulate Anomaly
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryDrawerOpen(true)}
                  className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
                >
                  <Icon name="history" size={17} />
                  Recorded Weights
                </button>
                <button
                  type="button"
                  onClick={handleOpenDrawer}
                  className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5"
                >
                  <Icon name="add" size={18} />
                  Add New Weight
                </button>
              </>
            )}
            {record && canCompleteProcess && (
              <button
                type="button"
                onClick={() => setCompleteModalOpen(true)}
                className="h-9 px-4 rounded-none bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
              >
                <Icon name="check_circle" size={17} />
                Complete Process
              </button>
            )}
          </div>
        </div>

        {/* Always keep Live Camera Monitoring active while waiting and until Complete Process */}
        <section className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <CameraFeedCard
            title={
              record
                ? `Camera 1 — ${operationTitle} Dock${isSpecialMicroUnloading ? ' & Micro-Weighment' : ''}`
                : 'Camera 1 — Live Bay Monitoring'
            }
            camId="CAM-BAY-01"
            isActive={isDockMonitoring && !anomalyEvent}
            isError={Boolean(anomalyEvent)}
            badgeText={
              record
                ? `${operationTitle} • CONTAINER / PALLET AI`
                : 'AUTO-SCANNING • LIVE CAMERA'
            }
            aiLabel={
              record
                ? `Monitoring ${operationTitle.toLowerCase()}${isSpecialMicroUnloading ? ' & micro-weighment' : ''} (${record.vehicleNumber})`
                : 'Automatically scanning for New Invoice...'
            }
            idleLabel="Camera standby"
          />
        </section>

        {false && (
          <section className="flex-1 min-h-0 flex items-center justify-center">
            <div className="w-full max-w-xl uws-card rounded-none overflow-hidden">
              <div className="bg-primary text-primary-foreground px-5 py-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon name="local_shipping" size={20} />
                  <h2 className="font-display text-title-md font-bold">
                    {operationTitle} In Progress
                  </h2>
                </div>
                {record?.allotment?.bayId && (
                  <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                    {record.allotment.bayId}
                  </span>
                )}
              </div>

              <div className="p-5 space-y-4 text-body-sm">
                <dl className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Vehicle Number</dt>
                    <dd className="font-mono font-bold text-ink-primary">
                      {record?.vehicleNumber || '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Visit ID</dt>
                    <dd className="font-mono font-semibold text-primary dark:text-primary-tint">
                      {record?.txnNumber || '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-secondary">Driver</dt>
                    <dd className="font-medium text-ink-primary">{record?.driverName || '—'}</dd>
                  </div>
                  {record?.invoices?.[0] && (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">PO Number</dt>
                        <dd>
                          <PoNumberBadge invoice={record.invoices[0]} />
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Invoice Number</dt>
                        <dd>
                          <InvoiceNumberBadge invoice={record.invoices[0]} />
                        </dd>
                      </div>
                    </>
                  )}
                  {record?.invoices?.[0]?.materialName && (
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Material</dt>
                      <dd className="font-medium text-ink-primary">
                        {record.invoices[0].materialName}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => setCompleteModalOpen(true)}
                    className="h-9 flex-1 rounded-none bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Icon name="check_circle" size={18} />
                    Complete Process
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Slide-Over Drawer for Add New Weight (shared BaseDrawer, wide layout) */}
      <BaseDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        icon="scale"
        title="Add New Micro-Weight"
        widthClass="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={resetWeightForm}
              className="mr-auto uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveWeight}
              className="h-9 px-4 rounded-none bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
            >
              <Icon name="check_circle" size={18} />
              Save Weight
            </button>
          </>
        }
      >
        {/* Container */}
        <div className="border border-border-subtle bg-surface-low p-3.5 space-y-3">
          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-7">
              <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                Container (Weight | Dimensions)
              </label>
              <SearchableSelect
                value={selectedContainer}
                onChange={(val) => setSelectedContainer(val || '')}
                options={containerOptions}
                placeholder="Select container..."
                searchPlaceholder="Search container..."
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="drawerContainerCount"
                className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
              >
                Count
              </label>
              <input
                id="drawerContainerCount"
                type="text"
                inputMode="numeric"
                value={containerCount}
                onChange={(e) => setContainerCount(e.target.value.replace(/\D/g, ''))}
                className="uws-input rounded-none h-9 py-0 font-mono text-mono-sm"
              />
            </div>
            <div className="col-span-3">
              <button
                type="button"
                onClick={handleAddContainer}
                className="w-full uws-btn-primary rounded-none h-9 text-body-sm"
              >
                <Icon name="add" size={16} />
                Add
              </button>
            </div>
          </div>

          {containers.length > 0 && (
            <div className="border border-border-subtle bg-surface divide-y divide-border-subtle">
              {containers.map((item) => (
                <div
                  key={item.value}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-body-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-ink-primary truncate">
                      {item.label}
                    </div>
                    <div className="font-mono text-[11px] text-ink-secondary">
                      {item.weightKg} KG · {item.dimensions} · Qty: {item.count}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-ink-primary">
                      {(item.weightKg * item.count).toFixed(1)} KG
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setContainers((prev) => prev.filter((c) => c.value !== item.value))
                      }
                      className="text-[#DC2626] hover:opacity-80 p-1"
                      aria-label={`Remove ${item.label}`}
                    >
                      <Icon name="delete" size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pallet */}
        <div className="border border-border-subtle bg-surface-low p-3.5 space-y-3">
          <div className="grid grid-cols-12 gap-2 items-end">
            <div className="col-span-7">
              <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                Pallet (Weight | Dimensions)
              </label>
              <SearchableSelect
                value={selectedPallet}
                onChange={(val) => setSelectedPallet(val || '')}
                options={palletOptions}
                placeholder="Select pallet..."
                searchPlaceholder="Search pallet..."
              />
            </div>
            <div className="col-span-2">
              <label
                htmlFor="drawerPalletCount"
                className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
              >
                Count
              </label>
              <input
                id="drawerPalletCount"
                type="text"
                inputMode="numeric"
                value={palletCount}
                onChange={(e) => setPalletCount(e.target.value.replace(/\D/g, ''))}
                className="uws-input rounded-none h-9 py-0 font-mono text-mono-sm"
              />
            </div>
            <div className="col-span-3">
              <button
                type="button"
                onClick={handleAddPallet}
                className="w-full uws-btn-primary rounded-none h-9 text-body-sm"
              >
                <Icon name="add" size={16} />
                Add
              </button>
            </div>
          </div>

          {pallets.length > 0 && (
            <div className="border border-border-subtle bg-surface divide-y divide-border-subtle">
              {pallets.map((item) => (
                <div
                  key={item.value}
                  className="px-3 py-2 flex items-center justify-between gap-2 text-body-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-ink-primary truncate">
                      {item.label}
                    </div>
                    <div className="font-mono text-[11px] text-ink-secondary">
                      {item.weightKg} KG · {item.dimensions} · Qty: {item.count}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-ink-primary">
                      {(item.weightKg * item.count).toFixed(1)} KG
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPallets((prev) => prev.filter((p) => p.value !== item.value))
                      }
                      className="text-[#DC2626] hover:opacity-80 p-1"
                      aria-label={`Remove ${item.label}`}
                    >
                      <Icon name="delete" size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

          {/* Auto-Calculated Machine Weight & Captured Image */}
        <div className="border border-border-subtle bg-surface-low p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-label-lg text-ink-primary">
              <Icon
                name="scale"
                size={18}
                className="text-primary dark:text-primary-tint"
              />
              Machine Weight Reading
            </div>
            <span className="uws-pill font-mono bg-[#16A34A] text-white">
              Auto-Calculated
            </span>
          </div>

          {/* Read-only Auto Weight Display + Retake Weight */}
          <div className="flex items-center justify-between gap-3 p-3 bg-surface border border-border-subtle">
            <div>
              <div className="text-[10px] uppercase text-ink-secondary font-mono">
                Gross Weight (Machine)
              </div>
              <div className="font-mono text-[22px] font-bold text-ink-primary">
                {isCapturingWeight ? 'Reading...' : `${parsedGross.toFixed(2)} KG`}
              </div>
            </div>
            <button
              type="button"
              disabled={isCapturingWeight}
              onClick={() => handleCaptureMachineWeight()}
              className="uws-btn-primary rounded-none px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="refresh" size={17} />
              Retake Weight
            </button>
          </div>

          {/* Auto-Captured Image Preview + Capture Image Button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-sm uppercase text-ink-secondary">
                Captured Weight Image
              </span>
              <button
                type="button"
                onClick={handleCaptureImageOnly}
                className="uws-btn-secondary rounded-none px-3 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="photo_camera" size={15} />
                Capture Image
              </button>
            </div>
            {capturedImage ? (
              <button
                type="button"
                onClick={() =>
                  setPreviewImage({
                    src: capturedImage,
                    title: `Micro-Weighment Image — ${parsedGross.toFixed(2)} KG`,
                  })
                }
                className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
              >
                <img
                  src={capturedImage}
                  alt="Captured micro-weighment"
                  className="w-full h-36 object-cover bg-[#0F172A] border border-border-subtle"
                />
              </button>
            ) : (
              <div className="w-full h-28 bg-[#0F172A] border border-border-subtle flex items-center justify-center text-[#94A3B8] font-mono text-[11px] uppercase">
                No image captured yet
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 bg-surface border border-border-subtle">
              <div className="text-[10px] uppercase text-ink-secondary">Container Tare</div>
              <div className="font-mono text-body-sm font-bold text-ink-primary mt-0.5">
                {containerTareKg.toFixed(2)} KG
              </div>
            </div>
            <div className="p-2.5 bg-surface border border-border-subtle">
              <div className="text-[10px] uppercase text-ink-secondary">Pallet Tare</div>
              <div className="font-mono text-body-sm font-bold text-ink-primary mt-0.5">
                {palletTareKg.toFixed(2)} KG
              </div>
            </div>
            <div className="p-2.5 border bg-[#16A34A] text-white border-[#16A34A]">
              <div className="text-[10px] uppercase text-white/90">
                Net Weight
              </div>
              <div className="font-mono text-body-sm font-bold text-white mt-0.5">
                {netWeightKg.toFixed(2)} KG
              </div>
            </div>
          </div>
        </div>
      </BaseDrawer>

      {/* Slide-Over Drawer for Recorded Micro-Weights (shared BaseDrawer, wide layout) */}
      <BaseDrawer
        isOpen={historyDrawerOpen}
        onClose={() => setHistoryDrawerOpen(false)}
        icon="history"
        title="Recorded Micro-Weights"
        widthClass="max-w-3xl"
        bodyClassName="space-y-2.5"
        footer={
          <button
            type="button"
            onClick={() => setHistoryDrawerOpen(false)}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            Close
          </button>
        }
      >
        {weightRows.length === 0 ? (
          <div className="py-10 flex items-center justify-center text-body-sm text-ink-secondary p-6 text-center">
            No micro-weights recorded yet. Click Add New Weight to record one.
          </div>
        ) : (
          weightRows.map((w) => {
            if (w.__header) {
              return (
                <div
                  key={w.key}
                  className={`flex items-center justify-between gap-2 pt-1 ${w.anomaly ? 'text-[#DC2626]' : 'text-primary dark:text-primary-tint'}`}
                >
                  <span className="text-label-sm uppercase font-bold flex items-center gap-1.5">
                    <Icon name={w.anomaly ? 'warning' : 'scale'} size={16} />
                    {w.label}
                  </span>
                  <span className="font-mono text-[11px] text-ink-secondary">{w.note}</span>
                </div>
              );
            }
            if (w.__empty) {
              return (
                <div key={w.key} className="p-3 border border-dashed border-border-subtle text-body-sm text-ink-secondary text-center">
                  No weights in the ongoing weighment yet.
                </div>
              );
            }
            const isExpanded = expandedWeightId === w.id;
            return (
              <div
                key={w.id}
                className="border border-border-subtle bg-surface overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedWeightId((prev) => (prev === w.id ? null : w.id))
                  }
                  aria-expanded={isExpanded}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-low transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                      WEIGHT {w.index}
                    </span>
                    <span className="font-mono text-[11px] text-ink-secondary">
                      {formatTime(w.time)}
                    </span>
                    {w.anomalyDetected && (
                      <span className="uws-pill bg-[#DC2626] text-white font-mono">Anomaly</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`font-mono text-body-sm font-bold ${
                        w.anomalyDetected ? 'text-[#DC2626] line-through' : 'text-[#16A34A]'
                      }`}
                    >
                      Net: {w.netWeightKg.toFixed(2)} KG
                    </span>
                    <Icon
                      name="expand_more"
                      size={20}
                      className={`text-ink-secondary transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-border-subtle bg-surface-low space-y-3 text-body-sm">
                    <div className="flex flex-col sm:flex-row items-start gap-4">
                      {w.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: w.imageDataUrl,
                              title: `Weight ${w.index} — ${w.grossWeightKg.toFixed(2)} KG`,
                            })
                          }
                          className="shrink-0 focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                          title="View captured weight image"
                        >
                          <img
                            src={w.imageDataUrl}
                            alt={`Weight ${w.index}`}
                            className="w-40 h-24 object-cover bg-[#0F172A] border border-border-subtle"
                          />
                        </button>
                      )}

                      <div className="flex-1 min-w-0 grid grid-cols-3 gap-2 w-full">
                        <div className="p-2.5 bg-surface border border-border-subtle">
                          <div className="text-[10px] uppercase text-ink-secondary font-mono">
                            Gross
                          </div>
                          <div className="font-mono font-bold text-ink-primary mt-0.5">
                            {w.grossWeightKg.toFixed(2)} KG
                          </div>
                        </div>
                        <div className="p-2.5 bg-surface border border-border-subtle">
                          <div className="text-[10px] uppercase text-ink-secondary font-mono">
                            Tare
                          </div>
                          <div className="font-mono font-bold text-ink-primary mt-0.5">
                            {w.totalTareKg.toFixed(2)} KG
                          </div>
                        </div>
                        <div className="p-2.5 border bg-[#16A34A] text-white border-[#16A34A]">
                          <div className="text-[10px] uppercase text-white/90 font-mono">
                            Net
                          </div>
                          <div className="font-mono font-bold text-white mt-0.5">
                            {w.netWeightKg.toFixed(2)} KG
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                      <div className="p-2.5 bg-surface border border-border-subtle space-y-1">
                        <div className="text-[10px] uppercase font-mono font-bold text-primary dark:text-primary-tint">
                          Containers
                        </div>
                        {w.containers.length > 0 ? (
                          w.containers.map((c) => (
                            <div key={c.value} className="flex justify-between gap-2">
                              <span className="text-ink-primary truncate">
                                {c.label} (×{c.count})
                              </span>
                              <span className="font-mono text-ink-secondary shrink-0">
                                {(c.weightKg * c.count).toFixed(1)} KG
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-ink-secondary">None</div>
                        )}
                      </div>

                      <div className="p-2.5 bg-surface border border-border-subtle space-y-1">
                        <div className="text-[10px] uppercase font-mono font-bold text-primary dark:text-primary-tint">
                          Pallets
                        </div>
                        {w.pallets.length > 0 ? (
                          w.pallets.map((p) => (
                            <div key={p.value} className="flex justify-between gap-2">
                              <span className="text-ink-primary truncate">
                                {p.label} (×{p.count})
                              </span>
                              <span className="font-mono text-ink-secondary shrink-0">
                                {(p.weightKg * p.count).toFixed(1)} KG
                              </span>
                            </div>
                          ))
                        ) : (
                          <div className="text-ink-secondary">None</div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </BaseDrawer>

      {/* Warning before simulating an anomaly */}
      <ConfirmModal
        open={simulateConfirmOpen}
        onClose={() => setSimulateConfirmOpen(false)}
        onConfirm={handleSimulateAnomaly}
        icon="warning"
        variant="warning"
        title="Simulate Anomaly?"
        description="The bay camera will report an anomaly at the weighing platform (items moved or weighment altered). The screen freezes and a new weighment must be started."
        confirmLabel="Simulate Anomaly"
      />

      {/* Anomaly modal — freezes the screen (no backdrop close / Esc) until restart */}
      {anomalyEvent &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
            role="alertdialog"
            aria-modal="true"
            aria-label="Anomaly Detected"
          >
            <div className="relative z-10 w-full max-w-lg bg-surface-bright border border-[#DC2626] rounded-none shadow-2xl overflow-hidden animate-modal-in">
              <div className="px-5 py-4 bg-[#DC2626] text-white flex items-center gap-2">
                <Icon name="warning" size={20} />
                <h3 className="font-display text-title-md font-bold">Anomaly Detected</h3>
              </div>
              <div className="p-6 space-y-4 text-center">
                <p className="text-body-sm text-ink-secondary">
                  The bay camera detected an anomaly at the weighing platform. The screen is frozen and the
                  ongoing weighment has been stopped.
                </p>
                <div className="p-3 border border-[#B91C1C] bg-[#DC2626] text-white text-body-sm text-left space-y-0.5">
                  <div className="text-[11px] uppercase font-mono font-bold">Camera Anomaly</div>
                  <div className="font-semibold">{anomalyEvent.reason}</div>
                </div>

                <p className="text-[12px] text-ink-secondary">
                  Scan your fingerprint to start a new weighment.
                </p>
                {record?.vehicleNumber && (
                  <div className="font-mono text-[18px] font-bold tracking-wider text-primary dark:text-primary-tint">
                    {record.vehicleNumber}
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleRestartAfterAnomaly}
                  className="w-full h-9 px-4 rounded-none bg-gradient-to-r from-[#6D28D9] to-[#A855F7] hover:from-[#5B21B6] hover:to-[#9333EA] text-white font-semibold text-body-sm inline-flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Icon name="fingerprint" size={16} />
                  Start New Weighment
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Warning Modal for Complete Process (like signout) */}
      {completeModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Complete Process"
          >
            <div
              className="fixed inset-0"
              onClick={() => setCompleteModalOpen(false)}
              aria-hidden="true"
            />
            <div className={`relative z-10 w-full ${isUnloading && recordedWeights.length > 0 ? "max-w-lg" : "max-w-md"} bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in`}>
              <div className="mx-auto w-12 h-12 border flex items-center justify-center bg-[#0D9488] text-white border-[#0D9488]">
                <Icon name="task_alt" size={26} />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-headline-md text-ink-primary">
                  Complete {operationTitle} Process?
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  This will end the bay operation and return to the terminal screen.
                </p>
                {record?.vehicleNumber && (
                  <div className="font-mono text-[18px] font-bold tracking-wider text-primary dark:text-primary-tint pt-1">
                    {record.vehicleNumber}
                  </div>
                )}
              </div>

              {/* Weighment summary (ongoing weights only; anomaly weighments are not counted) */}
              {isUnloading && recordedWeights.length > 0 && (() => {
                const sum = (fn) => recordedWeights.reduce((t, w) => t + (Number(fn(w)) || 0), 0);
                const gross = sum((w) => w.grossWeightKg);
                const containerTare = sum((w) => w.containerTareKg);
                const palletTare = sum((w) => w.palletTareKg);
                const tare = sum((w) => w.totalTareKg);
                const net = sum((w) => w.netWeightKg);
                const kg = (v) => `${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} KG`;
                const cards = [
                  { label: "Total Gross", value: kg(gross), icon: "monitor_weight" },
                  { label: "Container Weight", value: kg(containerTare), icon: "inventory_2" },
                  { label: "Pallet Weight", value: kg(palletTare), icon: "pallet" },
                  { label: "Total Tare", value: kg(tare), icon: "remove_circle_outline" },
                ];
                return (
                  <div className="text-left space-y-2.5">
                    <div className="grid grid-cols-2 gap-2.5">
                      {cards.map((c) => (
                        <div key={c.label} className="p-3 border border-border-subtle bg-surface">
                          <div className="flex items-center gap-1.5 text-[10px] uppercase font-mono font-bold text-ink-secondary">
                            <Icon name={c.icon} size={14} />
                            {c.label}
                          </div>
                          <div className="font-mono text-title-md font-bold text-ink-primary mt-1">{c.value}</div>
                        </div>
                      ))}
                      <div className="col-span-2 p-3 border bg-[#16A34A] text-white border-[#15803D]">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase font-mono font-bold text-white/90">
                          <Icon name="check_circle" size={14} />
                          Total Net
                        </div>
                        <div className="font-mono text-title-md font-bold mt-1">{kg(net)}</div>
                      </div>
                    </div>
                    {anomalyGroups.length > 0 && (
                      <div className="text-[12px] text-[#DC2626] dark:text-[#F87171] font-semibold text-center">
                        {anomalyGroups.length} anomaly weighment(s) excluded from these totals.
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setCompleteModalOpen(false)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCompleteProcess}
                  className="h-9 px-4 rounded-none bg-[#0F766E] hover:bg-[#115E59] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
                >
                  <Icon name="check_circle" size={16} />
                  Confirm Complete
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Warning Modal for Leaving / Navigating Away */}
      {leaveTarget &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Leave Bay Operation"
          >
            <div
              className="fixed inset-0"
              onClick={() => setLeaveTarget(null)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
              <div className="mx-auto w-12 h-12 border flex items-center justify-center bg-[#DC2626] text-white border-[#DC2626]">
                <Icon name="exit_to_app" size={26} />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-headline-md text-ink-primary">
                  Leave Bay Operation?
                </h3>
                <p className="text-body-sm text-ink-secondary">
                  An operation is currently in progress. Leaving this page may discard unsaved
                  monitoring or micro-weighment progress.
                </p>
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setLeaveTarget(null)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Stay on Page
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = leaveTarget;
                    setLeaveTarget(null);
                    isExitingRef.current = true;
                    if (target?.type === 'path' && target.path) {
                      navigate(target.path);
                    } else {
                      navigate('/microweighment-operator/terminal', { replace: true });
                    }
                  }}
                  className="h-9 px-4 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
                >
                  Leave Page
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
