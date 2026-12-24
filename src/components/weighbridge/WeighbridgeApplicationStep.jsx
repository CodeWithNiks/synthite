import React, { useEffect, useState } from 'react';
import { Icon } from '../common/Icon';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import { WeighbridgeCameraExpandView } from './WeighbridgeCameraExpandView';
import { useFingerprint } from '../common/FingerprintScanner';
import { useResultPopup } from '../common/ResultPopup';

const OBJECT_OVERRIDE_REASONS = [
  { value: 'shadow_false_positive', label: 'Shadow / Lighting False Positive' },
  { value: 'water_puddle', label: 'Water / Rain Reflection' },
  { value: 'physically_cleared', label: 'Physically Verified Clear' },
  { value: 'other', label: 'Other' },
];

const CABIN_OVERRIDE_REASONS = [
  { value: 'driver_exited', label: 'Driver Exited Cabin' },
  { value: 'reflection_false_positive', label: 'Window Reflection / False Detection' },
  { value: 'helper_present', label: 'Helper / Co-driver Inside' },
  { value: 'other', label: 'Other' },
];

function createCleanCameraImage(type) {
  const svg =
    type === 'object'
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
          <rect width="640" height="360" fill="#0F172A"/>
          <rect x="60" y="250" width="520" height="18" fill="#1E293B" stroke="#334155" stroke-width="2"/>
          <rect x="135" y="130" width="270" height="112" rx="4" fill="#1E3A8A" stroke="#3B82F6" stroke-width="2"/>
          <rect x="410" y="155" width="95" height="87" rx="4" fill="#1D4ED8" stroke="#60A5FA" stroke-width="2"/>
          <rect x="435" y="168" width="50" height="32" fill="#93C5FD" opacity="0.65"/>
          <circle cx="195" cy="248" r="22" fill="#0F172A" stroke="#64748B" stroke-width="5"/>
          <circle cx="355" cy="248" r="22" fill="#0F172A" stroke="#64748B" stroke-width="5"/>
          <circle cx="465" cy="248" r="22" fill="#0F172A" stroke="#64748B" stroke-width="5"/>
        </svg>`
      : `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
          <rect width="640" height="360" fill="#0F172A"/>
          <rect x="110" y="55" width="420" height="250" rx="8" fill="#111827" stroke="#334155" stroke-width="2"/>
          <rect x="140" y="80" width="360" height="130" rx="4" fill="#1E293B" stroke="#475569" stroke-width="2"/>
          <circle cx="245" cy="138" r="26" fill="#3B82F6" opacity="0.85"/>
          <path d="M195 208 C195 174, 295 174, 295 208 Z" fill="#3B82F6" opacity="0.85"/>
          <rect x="200" y="232" width="240" height="14" rx="2" fill="#334155"/>
        </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function WeighbridgeApplicationStep({
  record,
  onBack,
  onReset,
  onRestart,
  onComplete,
}) {
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();
  const { showResult } = useResultPopup();
  const [scanTick, setScanTick] = useState(0); // bumps on every (re)scan to show the result pop-up
  const [expandedCamera, setExpandedCamera] = useState(null); // 'object' | 'cabin' | null
  const [autoAdvanceSeconds, setAutoAdvanceSeconds] = useState(null);

  // Camera 1: Weigh Object Detection + Override (starts failed, AI auto-scans after 3s)
  const [objectDetected, setObjectDetected] = useState('FOREIGN OBJECT');
  const [objectStatus, setObjectStatus] = useState('FOREIGN OBJECT');
  const [objectOverrideOpen, setObjectOverrideOpen] = useState(false);
  const [objectReason, setObjectReason] = useState('');
  const [objectReasonCustom, setObjectReasonCustom] = useState('');
  const [objectImg] = useState(() => createCleanCameraImage('object'));

  // Camera 2: Cabin Person Detection + Override (starts failed, AI auto-scans after 3s)
  const [cabinDetectedCount, setCabinDetectedCount] = useState(2);
  const [cabinCount, setCabinCount] = useState('2');
  const [cabinOverrideOpen, setCabinOverrideOpen] = useState(false);
  const [cabinReasonCode, setCabinReasonCode] = useState('');
  const [cabinReasonCustom, setCabinReasonCustom] = useState('');
  const [cabinImg] = useState(() => createCleanCameraImage('cabin'));

  const handleRescanObject = () => {
    const nextObject = Math.random() > 0.2 ? 'CLEAR' : 'FOREIGN OBJECT';
    setObjectDetected(nextObject);
    setObjectStatus(nextObject);
    setScanTick((t) => t + 1);
    setObjectOverrideOpen(false);
    setObjectReason('');
    setObjectReasonCustom('');
  };

  const handleRescanCabin = () => {
    const nextCabin = Math.random() > 0.2 ? 1 : 2;
    setCabinDetectedCount(nextCabin);
    setCabinCount(String(nextCabin));
    setScanTick((t) => t + 1);
    setCabinOverrideOpen(false);
    setCabinReasonCode('');
    setCabinReasonCustom('');
  };

  const handleToggleObjectOverride = async () => {
    if (objectOverrideOpen) {
      setObjectOverrideOpen(false);
      setObjectStatus(objectDetected);
      setObjectReason('');
      setObjectReasonCustom('');
    } else {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize the object override',
      });
      setObjectOverrideOpen(true);
      setObjectStatus('CLEAR');
    }
  };

  const handleToggleCabinOverride = async () => {
    if (cabinOverrideOpen) {
      setCabinOverrideOpen(false);
      setCabinCount(String(cabinDetectedCount));
      setCabinReasonCode('');
      setCabinReasonCustom('');
    } else {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize the cabin override',
      });
      setCabinOverrideOpen(true);
      setCabinCount('1');
    }
  };

  // Pop-up with the camera detection result after each scan.
  useEffect(() => {
    if (scanTick === 0) return;
    const objectOk = objectDetected === 'CLEAR';
    const cabinOk = Number(cabinDetectedCount) === 1;
    if (objectOk && cabinOk) {
      showResult({
        variant: 'success',
        title: 'Camera Check OK',
        message: 'No foreign object on the bridge and 1 person in the cabin.',
      });
    } else {
      const issues = [];
      if (!objectOk) issues.push('Foreign object detected on the weighbridge');
      if (!cabinOk) issues.push(`${cabinDetectedCount} persons detected in the cabin`);
      showResult({
        variant: 'error',
        title: 'Camera Check Failed',
        message: `${issues.join(' · ')}. Rescan or override to continue.`,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanTick]);

  const isObjectOk = objectStatus === 'CLEAR';
  const isCabinOk = Number(cabinCount) === 1 || cabinOverrideOpen;
  const bothOk = isObjectOk && isCabinOk;

  // Automatically re-scan failed cameras every 3s until all are OK (paused during manual override)
  useEffect(() => {
    if (bothOk || objectOverrideOpen || cabinOverrideOpen) return undefined;
    const timer = setTimeout(() => {
      if (!isObjectOk) {
        const nextObject = scanTick >= 1 || Math.random() > 0.25 ? 'CLEAR' : 'FOREIGN OBJECT';
        setObjectDetected(nextObject);
        setObjectStatus(nextObject);
      }
      if (!isCabinOk) {
        const nextCabin = scanTick >= 1 || Math.random() > 0.25 ? 1 : 2;
        setCabinDetectedCount(nextCabin);
        setCabinCount(String(nextCabin));
      }
      setScanTick((t) => t + 1);
    }, 3000);
    return () => clearTimeout(timer);
  }, [bothOk, isObjectOk, isCabinOk, objectOverrideOpen, cabinOverrideOpen, scanTick]);

  // 10-second automatic advance to Weighbridge Scale once both cameras are OK (without override)
  useEffect(() => {
    if (!bothOk || objectOverrideOpen || cabinOverrideOpen) {
      setAutoAdvanceSeconds(null);
      return undefined;
    }
    setAutoAdvanceSeconds(10);
    const interval = setInterval(() => {
      setAutoAdvanceSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          onComplete?.({
            objectOverrideReason: '',
            cabinOverrideReason: '',
            cabinDetectedCount,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bothOk, objectOverrideOpen, cabinOverrideOpen]);

  const handleContinue = () => {
    if (objectOverrideOpen && !objectReason) {
      showToast({
        variant: 'warning',
        title: 'Object Override Reason Required',
        message: 'Select a reason for overriding the foreign object detection.',
      });
      return;
    }
    if (objectOverrideOpen && objectReason === 'other' && !objectReasonCustom.trim()) {
      showToast({
        variant: 'warning',
        title: 'Custom Reason Required',
        message: 'Please write the foreign object override reason.',
      });
      return;
    }
    if (cabinOverrideOpen && !cabinReasonCode) {
      showToast({
        variant: 'warning',
        title: 'Override Reason Required',
        message: 'Select a reason for overriding the cabin person detection.',
      });
      return;
    }
    if (cabinOverrideOpen && cabinReasonCode === 'other' && !cabinReasonCustom.trim()) {
      showToast({
        variant: 'warning',
        title: 'Custom Reason Required',
        message: 'Please write the cabin override reason.',
      });
      return;
    }

    onComplete?.({
      objectOverrideReason: objectOverrideOpen
        ? objectReason === 'other'
          ? objectReasonCustom.trim()
          : OBJECT_OVERRIDE_REASONS.find((r) => r.value === objectReason)?.label || objectReason
        : '',
      cabinOverrideReason: cabinOverrideOpen
        ? cabinReasonCode === 'other'
          ? cabinReasonCustom.trim()
          : CABIN_OVERRIDE_REASONS.find((r) => r.value === cabinReasonCode)?.label || cabinReasonCode
        : '',
      cabinDetectedCount: Number(cabinCount) || 1,
    });
  };

  if (expandedCamera) {
    const isObj = expandedCamera === 'object';
    return (
      <WeighbridgeCameraExpandView
        cameraType={expandedCamera}
        imageSrc={isObj ? objectImg : cabinImg}
        record={record}
        objectStatus={objectStatus}
        cabinCount={cabinCount}
        isOk={isObj ? isObjectOk : isCabinOk}
        overrideOpen={isObj ? objectOverrideOpen : cabinOverrideOpen}
        reasonCode={isObj ? objectReason : cabinReasonCode}
        reasonCustom={isObj ? objectReasonCustom : cabinReasonCustom}
        reasonOptions={isObj ? OBJECT_OVERRIDE_REASONS : CABIN_OVERRIDE_REASONS}
        onRescan={isObj ? handleRescanObject : handleRescanCabin}
        onToggleOverride={isObj ? handleToggleObjectOverride : handleToggleCabinOverride}
        onChangeReasonCode={isObj ? setObjectReason : setCabinReasonCode}
        onChangeReasonCustom={isObj ? setObjectReasonCustom : setCabinReasonCustom}
        onBack={() => setExpandedCamera(null)}
      />
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
      {/* Top Bar: Per-Camera OK/NOT OK Pills + Next + Start New Weighbridge */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`h-7 px-2.5 border inline-flex items-center gap-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wide ${
              isObjectOk
                ? 'bg-[#16A34A] text-white border-[#15803D]'
                : 'bg-[#DC2626] text-white border-[#B91C1C]'
            }`}
          >
            <Icon name={isObjectOk ? 'check_circle' : 'error'} size={14} />
            <span>Object: {isObjectOk ? 'OK' : 'NOT OK'}</span>
          </div>

          <div
            className={`h-7 px-2.5 border inline-flex items-center gap-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wide ${
              isCabinOk
                ? 'bg-[#16A34A] text-white border-[#15803D]'
                : 'bg-[#DC2626] text-white border-[#B91C1C]'
            }`}
          >
            <Icon name={isCabinOk ? 'check_circle' : 'error'} size={14} />
            <span>Cabin: {isCabinOk ? 'OK' : 'NOT OK'}</span>
          </div>

          {!bothOk && !objectOverrideOpen && !cabinOverrideOpen && (
            <span className="h-7 px-2.5 border inline-flex items-center gap-1.5 bg-[#DC2626] text-white border-[#B91C1C] font-mono text-[11.5px] font-bold uppercase">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              AUTO-SCANNING...
            </span>
          )}

          {bothOk && !objectOverrideOpen && !cabinOverrideOpen && autoAdvanceSeconds !== null && (
            <span className="h-7 px-2.5 inline-flex items-center border text-[11.5px] font-bold bg-[#0D9488] text-white border-[#0F766E]">
              Automatically proceeding in{' '}
              <strong className="font-mono ml-1">{autoAdvanceSeconds} sec</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 ml-auto">
          {onRestart && (
            <button
              type="button"
              onClick={onRestart}
              className="h-9 px-4 rounded-none bg-gradient-to-r from-[#6D28D9] to-[#A855F7] hover:from-[#5B21B6] hover:to-[#9333EA] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
            >
              <Icon name="restart_alt" size={16} />
              Restart New
            </button>
          )}
          <button
            type="button"
            onClick={handleContinue}
            disabled={!bothOk}
            className="h-9 px-5 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
          >
            <Icon name="arrow_forward" size={17} />
            Proceed Now
          </button>
        </div>
      </div>

      {/* Two Cameras Row */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Camera 1: Weigh Object Camera Detection */}
        <section className="uws-card rounded-none p-4 flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 border flex items-center justify-center shrink-0 bg-[#0D9488] text-white border-[#0D9488]">
                <Icon name="videocam" size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-title-md text-ink-primary truncate">
                  Weigh Object Camera Detection
                </h3>
                <div className="font-mono text-mono-sm text-ink-secondary">CAM-OBJ-WB04</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`uws-pill inline-flex items-center font-mono ${
                  isObjectOk
                    ? 'bg-[#16A34A] text-white'
                    : 'bg-[#DC2626] text-white'
                }`}
              >
                {isObjectOk ? 'OK' : 'NOT OK'}
              </span>
              <button
                type="button"
                onClick={() => setExpandedCamera('object')}
                title="Expand"
                aria-label="Expand Weigh Object Camera"
                className="h-9 px-2.5 border border-border-subtle bg-surface-low hover:bg-secondary-container inline-flex items-center gap-1 text-label-sm font-semibold text-ink-primary transition-colors"
              >
                <Icon name="open_in_full" size={14} />
                <span>Expand</span>
              </button>
            </div>
          </div>

          {/* Standard 16:9 camera feed */}
          <div className="flex-1 min-h-0 bg-[#0F172A] border border-border-subtle overflow-hidden">
            <img
              src={objectImg}
              alt="Weigh object detection camera"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Single-line Rescan (blue) + Override + Reason (+ Other text input) */}
          <div className="shrink-0 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRescanObject}
              className="uws-btn-primary rounded-none h-9 px-3 text-body-sm shrink-0"
            >
              <Icon name="refresh" size={15} />
              Rescan
            </button>

            <div className="flex items-center gap-2 ml-auto flex-1 justify-end min-w-0">
              {objectOverrideOpen && (
                <>
                  <div className="flex-1 min-w-[140px]">
                    <SearchableSelect
                      value={objectReason}
                      onChange={setObjectReason}
                      options={OBJECT_OVERRIDE_REASONS}
                      placeholder="Select reason"
                    />
                  </div>
                  {objectReason === 'other' && (
                    <input
                      type="text"
                      value={objectReasonCustom}
                      onChange={(e) => setObjectReasonCustom(e.target.value)}
                      placeholder="Write reason"
                      className="uws-input rounded-none h-9 w-36 shrink-0"
                    />
                  )}
                </>
              )}
              <button
                type="button"
                onClick={handleToggleObjectOverride}
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm shrink-0"
              >
                <Icon name={objectOverrideOpen ? 'undo' : 'edit'} size={15} />
                {objectOverrideOpen ? 'Revert' : 'Override'}
              </button>
            </div>
          </div>
        </section>

        {/* Camera 2: Cabin Person Detection */}
        <section className="uws-card rounded-none p-4 flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 border flex items-center justify-center shrink-0 bg-primary text-white border-primary">
                <Icon name="groups" size={18} />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-title-md text-ink-primary truncate">
                  Cabin Person Detection
                </h3>
                <div className="font-mono text-mono-sm text-ink-secondary">CAM-CAB-WB04</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span
                className={`uws-pill inline-flex items-center font-mono ${
                  isCabinOk ? 'bg-[#16A34A] text-white' : 'bg-[#DC2626] text-white'
                }`}
              >
                {isCabinOk ? 'OK' : 'NOT OK'}
              </span>
              <button
                type="button"
                onClick={() => setExpandedCamera('cabin')}
                title="Expand"
                aria-label="Expand Cabin Person Camera"
                className="h-9 px-2.5 border border-border-subtle bg-surface-low hover:bg-secondary-container inline-flex items-center gap-1 text-label-sm font-semibold text-ink-primary transition-colors"
              >
                <Icon name="open_in_full" size={14} />
                <span>Expand</span>
              </button>
            </div>
          </div>

          {/* Standard 16:9 camera feed */}
          <div className="flex-1 min-h-0 bg-[#0F172A] border border-border-subtle overflow-hidden">
            <img
              src={cabinImg}
              alt="Cabin person detection camera"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Single-line Rescan (blue) + Override + Reason (+ Other text input) */}
          <div className="shrink-0 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRescanCabin}
              className="uws-btn-primary rounded-none h-9 px-3 text-body-sm shrink-0"
            >
              <Icon name="refresh" size={15} />
              Rescan
            </button>

            <div className="flex items-center gap-2 ml-auto flex-1 justify-end min-w-0">
              {cabinOverrideOpen && (
                <>
                  <div className="flex-1 min-w-[140px]">
                    <SearchableSelect
                      value={cabinReasonCode}
                      onChange={setCabinReasonCode}
                      options={CABIN_OVERRIDE_REASONS}
                      placeholder="Select reason"
                    />
                  </div>
                  {cabinReasonCode === 'other' && (
                    <input
                      type="text"
                      value={cabinReasonCustom}
                      onChange={(e) => setCabinReasonCustom(e.target.value)}
                      placeholder="Write reason"
                      className="uws-input rounded-none h-9 w-36 shrink-0"
                    />
                  )}
                </>
              )}
              <button
                type="button"
                onClick={handleToggleCabinOverride}
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm shrink-0"
              >
                <Icon name={cabinOverrideOpen ? 'undo' : 'edit'} size={15} />
                {cabinOverrideOpen ? 'Revert' : 'Override'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
