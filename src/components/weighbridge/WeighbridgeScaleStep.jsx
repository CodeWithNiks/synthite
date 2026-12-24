import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { weighbridgeRecordsService } from '../../services/weighbridgeRecordsService';
import { plantConfigService } from '../../services/plantConfigService';
import { Icon } from '../common/Icon';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import { useFingerprint } from '../common/FingerprintScanner';
import { InvoiceRefBadges } from '../common/PoNumberBadge';
import { useResultPopup } from '../common/ResultPopup';

const TICK_MS = 250;

// Admin-configurable timings (Plant Configuration → Time Thresholds), in minutes.
function getWeighmentTimings() {
  const cfg = plantConfigService.getConfig();
  const toMs = (min, fallbackMin) => {
    const n = Number(min);
    return Math.max(0, Math.round((Number.isFinite(n) ? n : fallbackMin) * 60000));
  };
  return {
    startDelayMs: toMs(cfg.weighmentWaitingMinutes, 5 / 60),
    stabiliseMs: toMs(cfg.weighmentStabilisingMinutes, 10 / 60),
  };
}

const MICRO_OVERRIDE_REASONS = [
  { value: 'sensor_obstruction', label: 'Sensor Obstruction / Dust' },
  { value: 'sensor_calibration', label: 'Sensor Calibration Drift' },
  { value: 'physical_verified', label: 'Physically Verified Clear' },
  { value: 'other', label: 'Other' },
];

export function WeighbridgeScaleStep({
  record,
  session,
  microMeta,
  onReset,
  onRestart,
  onDiscard,
  onNext,
}) {
  const { showToast } = useToast();
  const { showResult } = useResultPopup();
  const [confirmRecordOpen, setConfirmRecordOpen] = useState(false);

  // Automatic Weighbridge Weight (no manual input)
  // phase: countdown -> stabilising -> stable
  const [phase, setPhase] = useState('countdown');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [liveKg, setLiveKg] = useState(null);
  const [weightKg, setWeightKg] = useState(null);
  const [cycle, setCycle] = useState(0);
  const [autoRecordSeconds, setAutoRecordSeconds] = useState(null);

  const isDetecting = phase === 'countdown' || phase === 'stabilising';

  // Weight capture cycle (starts immediately on Weighment page)
  useEffect(() => {
    const { startDelayMs: START_DELAY_MS, stabiliseMs: STABILISE_MS } = getWeighmentTimings();
    const target = Math.floor(14200 + Math.random() * 11800);
    const startedAt = Date.now();
    let done = false;
    setWeightKg(null);
    setLiveKg(null);
    setPhase('countdown');
    setSecondsLeft(Math.ceil(START_DELAY_MS / 1000));

    const id = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      if (elapsed < START_DELAY_MS) {
        setPhase('countdown');
        setSecondsLeft(Math.ceil((START_DELAY_MS - elapsed) / 1000));
      } else if (elapsed < START_DELAY_MS + STABILISE_MS) {
        const progress = STABILISE_MS ? (elapsed - START_DELAY_MS) / STABILISE_MS : 1;
        const amplitude = 400 * (1 - progress) + 10;
        setPhase('stabilising');
        setSecondsLeft(Math.ceil((START_DELAY_MS + STABILISE_MS - elapsed) / 1000));
        setLiveKg(Math.max(0, Math.round(target + (Math.random() * 2 - 1) * amplitude)));
      } else if (!done) {
        done = true;
        clearInterval(id);
        setLiveKg(target);
        setWeightKg(target);
        setPhase('stable');
        setSecondsLeft(0);
        showResult({
          variant: 'success',
          title: 'Weight Stabilised',
          message: `${target.toLocaleString()} KG captured.`,
        });
      }
    }, TICK_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cycle]);

  // Automatically record stabilised weight and advance to QR Slip after 10s
  useEffect(() => {
    if (phase !== 'stable' || weightKg === null) {
      setAutoRecordSeconds(null);
      return undefined;
    }
    setAutoRecordSeconds(10);
    const interval = setInterval(() => {
      setAutoRecordSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          onNext?.(weightKg, {
            microOverrideReason: microMeta?.microOverrideReason || '',
            reconciliation,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, weightKg]);

  const handleDetectOrRetake = () => {
    if (isDetecting) return;
    setCycle((c) => c + 1);
  };

  const handleProceedNext = () => {
    if (weightKg === null || phase !== 'stable') {
      showToast({
        variant: 'warning',
        title: 'Weight Not Stabilised',
        message: 'Wait for the weighbridge weight to stabilise before proceeding.',
      });
      return;
    }
    setConfirmRecordOpen(true);
  };

  const resolvedMicroReason = microMeta?.microOverrideReason || '';

  const displayKg = phase === 'stabilising' ? liveKg : weightKg;

  const reconciliation = useMemo(
    () =>
      weighbridgeRecordsService.calculateReconciliation({
        record,
        currentWeightKg: weightKg,
      }),
    [record, weightKg]
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
      {/* Top Bar: Scale Status + Auto-Proceed Countdown + Proceed Now */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`h-7 px-2.5 border inline-flex items-center gap-1.5 font-mono text-[11.5px] font-bold uppercase tracking-wide ${
              phase === 'stable'
                ? 'bg-[#16A34A] text-white border-[#15803D]'
                : 'bg-[#2563EB] text-white border-[#1D4ED8]'
            }`}
          >
            <Icon name={phase === 'stable' ? 'check_circle' : 'scale'} size={14} />
            <span>
              {phase === 'stable'
                ? 'Weight Captured'
                : phase === 'stabilising'
                  ? `Stabilising (${secondsLeft}s)`
                  : `Starting (${secondsLeft}s)`}
            </span>
          </div>

          {phase === 'stable' && weightKg !== null && autoRecordSeconds !== null && (
            <span className="h-7 px-2.5 inline-flex items-center border text-[11.5px] font-bold bg-[#0D9488] text-white border-[#0F766E]">
              Automatically proceeding in{' '}
              <strong className="font-mono ml-1">{autoRecordSeconds} sec</strong>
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
            onClick={handleProceedNext}
            disabled={weightKg === null || phase !== 'stable'}
            className="h-9 px-5 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
          >
            <Icon name="arrow_forward" size={17} />
            Proceed Now
          </button>
        </div>
      </div>

      {/* Automatic Weighbridge Weight Display (No Manual Input) */}
      <section className="flex-1 min-h-0 overflow-y-auto uws-card rounded-none p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 border flex items-center justify-center bg-[#0D9488] text-white border-[#0D9488]">
              <Icon name="scale" size={20} />
            </div>
            <div>
              <h2 className="font-display text-title-md text-ink-primary">
                Gate Weighbridge Weight
              </h2>
              <div className="font-mono text-mono-sm text-ink-secondary">
                {session?.terminalId || 'KAD-01-WB04'} · AUTO-DETECT
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDetectOrRetake}
              disabled={isDetecting}
              className="uws-btn-primary rounded-none h-9 px-4 text-body-sm disabled:opacity-50"
            >
              <Icon name={isDetecting ? 'sync' : 'refresh'} size={16} />
              {phase === 'countdown'
                ? `Starting in ${secondsLeft}s...`
                : phase === 'stabilising'
                  ? `Stabilising... ${secondsLeft}s`
                  : weightKg !== null
                    ? 'Retake Weight'
                    : 'Detect Weight'}
            </button>
          </div>
        </div>

        {/* Main Weight Readout + Multi-Unit Conversion Grid */}
        <div className="flex-1 flex flex-col justify-start gap-4">
          <div className="p-5 border border-[#3B82F6] bg-gradient-to-r from-[#2563EB] via-[#3B82F6] to-[#60A5FA] text-white flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-label-sm uppercase text-white/90 font-semibold">
                {phase === 'stabilising'
                  ? `Stabilising Weight · ${secondsLeft}s`
                  : phase === 'countdown'
                    ? 'Weight Machine Starting'
                    : phase === 'stable'
                      ? 'Stable Bridge Weight'
                      : 'Detected Bridge Weight'}
              </div>
              <div className="font-mono text-[38px] sm:text-[44px] leading-none font-bold text-[#FACC15] mt-1">
                {phase === 'countdown'
                  ? `STARTS IN ${secondsLeft}s`
                  : displayKg !== null
                    ? `${displayKg.toLocaleString()} KG`
                    : 'WAITING'}
              </div>
            </div>
            <div className="text-right font-mono text-mono-sm text-white/95">
              <div>{record?.vehicleNumber}</div>
              <div>{record?.txnNumber}</div>
            </div>
          </div>

          {/* Final / Re-entry Weight Difference, Micro vs Main Diff & Invoice Match */}
          {reconciliation?.isComparisonActive && (
            <div className="border border-border-subtle bg-surface-low p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-label-sm uppercase font-mono font-bold text-primary dark:text-primary-tint">
                  <Icon name="compare_arrows" size={16} />
                  {reconciliation.isReentry
                    ? 'Re-entry Weight Difference & Invoice Match'
                    : 'Final Weighment Difference & Invoice Match'}
                </div>
                <div className="flex items-center gap-2">
                <InvoiceRefBadges invoice={reconciliation.currentInvoice} />
                {reconciliation.invoiceMatchStatus && (
                  <span
                    className={`uws-pill font-mono text-white ${
                      reconciliation.invoiceMatchStatus === 'MATCHED'
                        ? 'bg-[#16A34A]'
                        : 'bg-[#DC2626]'
                    }`}
                  >
                    Invoice {reconciliation.invoiceMatchStatus}
                  </span>
                )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-body-sm">
                <div className="p-2.5 bg-surface border border-border-subtle">
                  <div className="text-[10px] uppercase font-mono text-ink-secondary">
                    {reconciliation.isReentry
                      ? `Last Invoice Final${reconciliation.lastInvoiceNumber ? ` (${reconciliation.lastInvoiceNumber})` : ''}`
                      : 'Initial Weight'}
                  </div>
                  <div className="font-mono font-bold text-ink-primary mt-0.5">
                    {reconciliation.previousWeightKg
                      ? `${reconciliation.previousWeightKg.toLocaleString()} KG`
                      : '—'}
                  </div>
                </div>

                <div className="p-2.5 border bg-[#2563EB] text-white border-[#2563EB]">
                  <div className="text-[10px] uppercase font-mono text-white/90">
                    Difference (Net)
                  </div>
                  <div className="font-mono font-bold text-white mt-0.5">
                    {reconciliation.bridgeDiffKg !== null
                      ? `${reconciliation.bridgeDiffKg.toLocaleString()} KG`
                      : '—'}
                  </div>
                </div>

                {reconciliation.microNetKg !== null ? (
                  <div className="p-2.5 border bg-[#7C3AED] text-white border-[#7C3AED]">
                    <div className="text-[10px] uppercase font-mono text-white/90">
                      Micro vs Main Diff
                    </div>
                    <div className="font-mono font-bold text-white mt-0.5">
                      {reconciliation.microVsMainDiffKg !== null
                        ? `${reconciliation.microVsMainDiffKg.toLocaleString()} KG`
                        : '—'}{' '}
                      <span className="text-[10px] font-normal opacity-80">
                        (Micro: {reconciliation.microNetKg.toLocaleString()} KG)
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 bg-surface border border-border-subtle">
                    <div className="text-[10px] uppercase font-mono text-ink-secondary">
                      Invoice Declared
                    </div>
                    <div className="font-mono font-bold text-ink-primary mt-0.5">
                      {reconciliation.invoiceDeclaredKg > 0
                        ? `${reconciliation.invoiceDeclaredKg.toLocaleString()} KG`
                        : '—'}
                    </div>
                  </div>
                )}

                <div className="p-2.5 bg-surface border border-border-subtle">
                  <div className="text-[10px] uppercase font-mono text-ink-secondary truncate">
                    {reconciliation.currentInvoice?.invoiceNumber || 'Invoice Variance'}
                  </div>
                  <div className="font-mono font-bold text-ink-primary mt-0.5">
                    {reconciliation.invoiceVarianceKg !== null
                      ? `${reconciliation.invoiceVarianceKg > 0 ? '+' : ''}${reconciliation.invoiceVarianceKg.toLocaleString()} KG`
                      : '—'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Final Confirmation Modal before recording weighment & QR (portaled to body for full-screen overlay) */}
      {confirmRecordOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="alertdialog"
            aria-modal="true"
            aria-label="Confirm Weighment"
          >
            <div
              className="fixed inset-0"
              onClick={() => setConfirmRecordOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-10 w-full max-w-[430px] bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 space-y-5 animate-modal-in">
              <div className="text-center space-y-1.5">
                <h2 className="font-display text-headline-md text-ink-primary font-bold">
                  Record Weighment?
                </h2>
                <p className="text-body-sm text-ink-secondary">
                  Are you sure you want to record{' '}
                  <strong className="font-mono text-ink-primary">
                    {weightKg?.toLocaleString()} KG
                  </strong>{' '}
                  for{' '}
                  <strong className="font-mono text-ink-primary">{record?.vehicleNumber}</strong>{' '}
                  in the system, or discard it?
                </p>
              </div>

              <div className="flex items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmRecordOpen(false)}
                  className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
                >
                  Cancel
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmRecordOpen(false);
                      onDiscard?.();
                    }}
                    className="h-9 px-4 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm"
                  >
                    Discard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmRecordOpen(false);
                      onNext?.(weightKg, {
                        microOverrideReason: resolvedMicroReason,
                        reconciliation,
                      });
                    }}
                    className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
                  >
                    Record Weighment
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
