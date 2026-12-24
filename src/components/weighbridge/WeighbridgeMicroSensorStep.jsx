import React, { useEffect, useState } from 'react';
import { Icon } from '../common/Icon';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import { useFingerprint } from '../common/FingerprintScanner';
import { useResultPopup } from '../common/ResultPopup';

const MICRO_OVERRIDE_REASONS = [
  { value: 'sensor_dust', label: 'Sensor Dust / Debris Cleared' },
  { value: 'calibration_drift', label: 'Calibration Drift Verified' },
  { value: 'ambient_heat', label: 'Ambient Temperature Spike' },
  { value: 'other', label: 'Other (Specify)' },
];

export function WeighbridgeMicroSensorStep({ record, onNext, onRestart }) {
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();
  const { showResult } = useResultPopup();

  // Always starts as NOT OK on arrival, then AI auto-detects after 3 seconds
  const [microDetected, setMicroDetected] = useState('NOT OK');
  const [microStatus, setMicroStatus] = useState('NOT OK');
  const [microOverrideOpen, setMicroOverrideOpen] = useState(false);
  const [microReason, setMicroReason] = useState('');
  const [microReasonCustom, setMicroReasonCustom] = useState('');
  const [scanTick, setScanTick] = useState(0);
  const [autoAdvanceSeconds, setAutoAdvanceSeconds] = useState(null);

  const isMicroOk = microStatus === 'OK';

  // Show pop-up on every scan result
  useEffect(() => {
    if (scanTick === 0) return;
    if (microDetected === 'OK') {
      showResult({
        variant: 'success',
        title: 'Micro Sensor OK',
        message: 'Micro sensor verified. Proceeding to Weighbridge Scale.',
      });
    } else {
      showResult({
        variant: 'error',
        title: 'Micro Sensor Not OK',
        message: 'AI is re-scanning the micro sensor...',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanTick]);

  // Auto-scan micro sensor after 3 seconds while NOT OK (paused during manual override)
  useEffect(() => {
    if (isMicroOk || microOverrideOpen) return undefined;
    const timer = setTimeout(() => {
      const nextMicro = scanTick >= 1 || Math.random() > 0.25 ? 'OK' : 'NOT OK';
      setMicroDetected(nextMicro);
      setMicroStatus(nextMicro);
      setScanTick((t) => t + 1);
    }, 3000);
    return () => clearTimeout(timer);
  }, [isMicroOk, microOverrideOpen, scanTick]);

  const microOverrideReasonText = microOverrideOpen
    ? microReason === 'other'
      ? microReasonCustom.trim()
      : MICRO_OVERRIDE_REASONS.find((r) => r.value === microReason)?.label || microReason
    : '';

  // 10-second automatic advance to Weighment page once Micro Sensor is OK (without override)
  useEffect(() => {
    if (!isMicroOk || microOverrideOpen) {
      setAutoAdvanceSeconds(null);
      return undefined;
    }
    setAutoAdvanceSeconds(10);
    const interval = setInterval(() => {
      setAutoAdvanceSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          onNext?.({
            microOverrideReason: '',
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMicroOk, microOverrideOpen]);

  const handleRescanMicro = () => {
    const nextMicro = Math.random() > 0.15 ? 'OK' : 'NOT OK';
    setMicroDetected(nextMicro);
    setMicroStatus(nextMicro);
    setMicroOverrideOpen(false);
    setMicroReason('');
    setMicroReasonCustom('');
    setScanTick((t) => t + 1);
  };

  const handleToggleMicroOverride = async () => {
    if (microOverrideOpen) {
      setMicroOverrideOpen(false);
      setMicroStatus(microDetected);
      setMicroReason('');
      setMicroReasonCustom('');
    } else {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize the micro override',
      });
      setMicroOverrideOpen(true);
      setMicroStatus('OK');
    }
  };

  const handleProceedNow = () => {
    if (!isMicroOk) {
      showToast({
        variant: 'warning',
        title: 'Micro Sensor Not OK',
        message: 'Micro sensor must be OK or overridden before proceeding.',
      });
      return;
    }
    if (microOverrideOpen && !microReason) {
      showToast({
        variant: 'warning',
        title: 'Override Reason Required',
        message: 'Select a reason for overriding the micro sensor.',
      });
      return;
    }
    if (microOverrideOpen && microReason === 'other' && !microReasonCustom.trim()) {
      showToast({
        variant: 'warning',
        title: 'Custom Reason Required',
        message: 'Write the micro sensor override reason.',
      });
      return;
    }
    onNext?.({
      microOverrideReason: microOverrideReasonText,
    });
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
      {/* Top Bar: Status Pill + AI Scanning + Countdown + Proceed Now */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`h-7 px-2.5 border inline-flex items-center gap-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wide ${
              isMicroOk
                ? 'bg-[#16A34A] text-white border-[#15803D]'
                : 'bg-[#DC2626] text-white border-[#B91C1C]'
            }`}
          >
            <Icon name={isMicroOk ? 'check_circle' : 'error'} size={14} />
            <span>Micro Sensor: {microStatus}</span>
          </div>

          {!isMicroOk && !microOverrideOpen && (
            <span className="h-7 px-2.5 border inline-flex items-center gap-1.5 bg-[#DC2626] text-white border-[#B91C1C] font-mono text-[11.5px] font-bold uppercase">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              AUTO-SCANNING...
            </span>
          )}

          {isMicroOk && !microOverrideOpen && autoAdvanceSeconds !== null && (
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
            onClick={handleProceedNow}
            disabled={!isMicroOk}
            className="h-9 px-5 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
          >
            <Icon name="arrow_forward" size={17} />
            Proceed Now
          </button>
        </div>
      </div>

      {/* Centered Single-Page Micro Sensor Card */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        <section className="w-full max-w-2xl uws-card rounded-none p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-12 h-12 flex items-center justify-center border ${
                  isMicroOk
                    ? 'bg-[#16A34A] text-white border-[#16A34A]'
                    : 'bg-[#DC2626] text-white border-[#DC2626]'
                }`}
              >
                <Icon name="sensors" size={26} />
              </div>
              <div>
                <h2 className="font-display text-headline-md text-ink-primary">
                  Micro Sensor Verification
                </h2>
                <div className="font-mono text-mono-sm text-ink-secondary">
                  ID: MIC-WB04-01 · {record?.vehicleNumber} · {record?.txnNumber}
                </div>
              </div>
            </div>

            <span
              className={`h-7 px-2.5 border inline-flex items-center text-[11.5px] font-bold uppercase ${
                isMicroOk ? 'bg-[#16A34A] text-white border-[#15803D]' : 'bg-[#DC2626] text-white border-[#B91C1C]'
              }`}
            >
              {microStatus}
            </span>
          </div>

          <div className="p-4 border border-border-subtle bg-surface-low flex flex-wrap items-center justify-between gap-3">
            <div className="text-body-sm text-ink-secondary">
              {isMicroOk
                ? 'Micro weighbridge sensor alignment and zero-balance verified.'
                : 'Waiting for AI micro sensor alignment check...'}
            </div>
          </div>

          {/* Rescan + Override + Reason */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle">
            <button
              type="button"
              onClick={handleRescanMicro}
              className="uws-btn-primary rounded-none h-9 px-3 text-body-sm shrink-0"
            >
              <Icon name="refresh" size={15} />
              Rescan
            </button>

            <div className="flex items-center gap-2 ml-auto flex-1 justify-end min-w-0">
              {microOverrideOpen && (
                <>
                  <div className="flex-1 min-w-[240px] max-w-[360px]">
                    <SearchableSelect
                      value={microReason}
                      onChange={setMicroReason}
                      options={MICRO_OVERRIDE_REASONS}
                      placeholder="Select override reason"
                    />
                  </div>
                  {microReason === 'other' && (
                    <input
                      type="text"
                      value={microReasonCustom}
                      onChange={(e) => setMicroReasonCustom(e.target.value)}
                      placeholder="Write reason"
                      className="uws-input rounded-none h-9 flex-1 min-w-[200px] max-w-[300px]"
                    />
                  )}
                </>
              )}
              <button
                type="button"
                onClick={handleToggleMicroOverride}
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm shrink-0"
              >
                <Icon name={microOverrideOpen ? 'undo' : 'edit'} size={15} />
                {microOverrideOpen ? 'Revert' : 'Override'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
