import React, { useEffect, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { Icon } from '../common/Icon';
import { useResultPopup } from '../common/ResultPopup';

function createMockQrSvg(value) {
  const cells = [];
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 9973;
  }
  const size = 21;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const inFinder =
        (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
      const finderBorder =
        inFinder &&
        (r === 0 ||
          r === 6 ||
          c === 0 ||
          c === 6 ||
          r === size - 1 ||
          r === size - 7 ||
          c === size - 1 ||
          c === size - 7 ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4) ||
          (r >= 2 && r <= 4 && c >= size - 5 && c <= size - 3) ||
          (r >= size - 5 && r <= size - 3 && c >= 2 && c <= 4));
      const filled = inFinder ? finderBorder : ((r * 17 + c * 31 + hash) % 3) === 0;
      if (filled) {
        cells.push(
          `<rect x="${16 + c * 8}" y="${16 + r * 8}" width="8" height="8" fill="#0F172A"/>`
        );
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#FFFFFF"/>
    ${cells.join('')}
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function WeighbridgeQrSlipStep({
  record,
  previousStatus,
  weightKg,
  recordedAt,
  reconciliation,
  session,
  onBack,
  onReset,
  onRestart,
}) {
  const skipQr = previousStatus === 'EXITED' || previousStatus === 'PREMISES';
  const qrId = `UWS-QR-${record?.txnNumber?.replace('SYN-', '') || 'WB04'}-${session?.terminalId?.slice(-4) || 'WB04'}`;
  const qrSrc = createMockQrSvg(`${qrId}|${record?.vehicleNumber}|${weightKg}|${recordedAt}`);

  const { showResult } = useResultPopup();
  const [printStatus, setPrintStatus] = useState(skipQr ? 'done' : 'printing'); // 'printing' | 'failed' | 'done'
  const [printAttempt, setPrintAttempt] = useState(0);
  const [nextVehicleSeconds, setNextVehicleSeconds] = useState(null);

  // Success pop-up on arrival
  useEffect(() => {
    showResult({
      variant: 'success',
      title: 'Weighment Recorded',
      message: `${Number(weightKg || 0).toLocaleString()} KG recorded for ${record?.vehicleNumber || 'vehicle'}.`,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simulated thermal printer (no browser PDF dialog) with automatic retry on failure
  useEffect(() => {
    if (skipQr || printStatus === 'done') return undefined;

    if (printStatus === 'failed') {
      const retryTimer = setTimeout(() => {
        setPrintStatus('printing');
        setPrintAttempt((a) => a + 1);
      }, 2200);
      return () => clearTimeout(retryTimer);
    }

    const printTimer = setTimeout(() => {
      const didFail = printAttempt === 0 && Math.random() < 0.25;
      setPrintStatus(didFail ? 'failed' : 'done');
    }, 1800);
    return () => clearTimeout(printTimer);
  }, [skipQr, printStatus, printAttempt]);

  // 20-second countdown to return to first camera once printing is complete (or skipped)
  useEffect(() => {
    if (printStatus !== 'done') {
      setNextVehicleSeconds(null);
      return undefined;
    }
    setNextVehicleSeconds(20);
    const countdown = setInterval(() => {
      setNextVehicleSeconds((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(countdown);
          onReset?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(countdown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printStatus]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
      {/* Top Right Actions */}
      <div className="shrink-0 flex flex-wrap items-center justify-end gap-2.5">
        {!skipQr && printStatus === 'printing' && (
          <span className="h-7 px-2.5 inline-flex items-center gap-1.5 border text-[11.5px] font-bold bg-[#2563EB] text-white border-[#1D4ED8]">
            <Icon name="print" size={14} className="animate-pulse" />
            Printing QR Slip...
          </span>
        )}
        {!skipQr && printStatus === 'failed' && (
          <span className="h-7 px-2.5 border inline-flex items-center gap-1.5 bg-[#DC2626] text-white border-[#B91C1C] text-[11.5px] font-bold">
            <Icon name="error" size={14} />
            Printing failed — retrying automatically...
          </span>
        )}
        {!skipQr && printStatus === 'done' && (
          <span className="h-7 px-2.5 inline-flex items-center gap-1.5 border text-[11.5px] font-bold bg-[#16A34A] text-white border-[#15803D]">
            <Icon name="check_circle" size={14} />
            QR Slip Printed
          </span>
        )}

        {printStatus === 'done' && nextVehicleSeconds !== null && (
          <span className="h-7 px-2.5 inline-flex items-center border text-[11.5px] font-bold bg-[#0D9488] text-white border-[#0F766E]">
            Automatically proceeding in{' '}
            <strong className="font-mono ml-1">{nextVehicleSeconds} sec</strong>
          </span>
        )}

        {!skipQr && (
          <button
            type="button"
            onClick={() => {
              setPrintStatus('printing');
              setPrintAttempt((a) => a + 1);
            }}
            disabled={printStatus === 'printing'}
            className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            <Icon name="print" size={17} />
            {printStatus === 'printing' ? 'Printing...' : 'Print QR'}
          </button>
        )}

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
          onClick={onReset}
          className="h-9 px-4 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors text-white font-semibold text-body-sm inline-flex items-center gap-1.5 shrink-0"
        >
          <Icon name="arrow_forward" size={17} />
          Proceed Now
        </button>
      </div>

      {/* Centered Container View (print still prints only .qr-print-area) */}
      <div className="flex-1 min-h-0 flex items-center justify-center">
        {skipQr ? (
          <section className="w-full max-w-[520px] uws-card rounded-none p-6 space-y-4">
            <div className="text-center space-y-2 border-b border-border-subtle pb-4">
              <Icon name="check_circle" size={40} className="text-[#16A34A] mx-auto" />
              <div className="font-display text-headline-md text-ink-primary font-bold">
                Weighment Completed
              </div>
              <div className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                {weightKg?.toLocaleString()} KG · {formatDateTime(recordedAt)}
              </div>
            </div>

            {/* Vehicle & Weighment Details */}
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-secondary">Vehicle Number</div>
                <div className="font-mono font-bold text-ink-primary mt-0.5">{record?.vehicleNumber || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-secondary">Visit ID</div>
                <div className="font-mono font-semibold text-primary dark:text-primary-tint mt-0.5">{record?.txnNumber || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-secondary">Vehicle Type</div>
                <div className="text-ink-primary font-medium mt-0.5">{record?.vehicleTypeLabel || record?.vehicleType || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-secondary">Entry Reason</div>
                <div className="capitalize text-ink-primary font-medium mt-0.5">{record?.entryReason || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-secondary">Driver Name</div>
                <div className="text-ink-primary font-medium mt-0.5">{record?.driverName || '—'}</div>
              </div>
              <div>
                <div className="text-[11px] uppercase font-bold text-ink-secondary">Weighbridge Terminal</div>
                <div className="font-mono text-ink-primary mt-0.5">{session?.terminalId || 'KAD-01-WB04'}</div>
              </div>
            </div>

            {reconciliation?.isComparisonActive && (
              <div className="pt-2 border-t border-border-subtle space-y-1.5 text-body-sm text-left">
                {reconciliation.bridgeDiffKg !== null && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-secondary">Weight Difference (Net)</span>
                    <strong className="font-mono text-ink-primary">
                      {reconciliation.bridgeDiffKg.toLocaleString()} KG
                    </strong>
                  </div>
                )}
                {reconciliation.microVsMainDiffKg !== null && (
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-secondary">Micro vs Main Diff</span>
                    <strong className="font-mono text-ink-primary">
                      {reconciliation.microVsMainDiffKg.toLocaleString()} KG
                    </strong>
                  </div>
                )}
                {reconciliation.invoiceMatchStatus && (
                  <div className="flex justify-between gap-2 items-center">
                    <span className="text-ink-secondary">Invoice Match</span>
                    <span
                      className={`uws-pill font-mono text-white ${
                        reconciliation.invoiceMatchStatus === 'MATCHED'
                          ? 'bg-[#16A34A]'
                          : 'bg-[#DC2626]'
                      }`}
                    >
                      {reconciliation.invoiceMatchStatus}
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>
        ) : (
          <section className="w-full max-w-[420px] uws-card rounded-none p-6">
            <div className="qr-print-area flex flex-col items-center text-center gap-4">
              <img src={qrSrc} alt="Weighbridge QR Code" className="w-52 h-52 bg-white p-2" />

              <div className="space-y-1 font-mono text-mono-md">
                <div className="text-headline-md font-bold text-ink-primary">
                  {record?.vehicleNumber}
                </div>
                <div className="font-bold text-primary">{record?.txnNumber}</div>
                <div className="text-ink-secondary">{qrId}</div>
                <div className="text-ink-secondary">
                  {formatDateTime(recordedAt)} · {weightKg?.toLocaleString()} KG
                </div>
              </div>

              {reconciliation?.isComparisonActive && (
                <div className="w-full pt-3 border-t border-border-subtle space-y-1.5 text-body-sm text-left">
                  {reconciliation.bridgeDiffKg !== null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-secondary">Weight Difference (Net)</span>
                      <strong className="font-mono text-ink-primary">
                        {reconciliation.bridgeDiffKg.toLocaleString()} KG
                      </strong>
                    </div>
                  )}
                  {reconciliation.microVsMainDiffKg !== null && (
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-secondary">Micro vs Main Diff</span>
                      <strong className="font-mono text-ink-primary">
                        {reconciliation.microVsMainDiffKg.toLocaleString()} KG
                      </strong>
                    </div>
                  )}
                  {reconciliation.invoiceMatchStatus && (
                    <div className="flex justify-between gap-2 items-center">
                      <span className="text-ink-secondary">Invoice Match</span>
                      <span
                        className={`uws-pill font-mono text-white ${
                          reconciliation.invoiceMatchStatus === 'MATCHED'
                            ? 'bg-[#16A34A]'
                            : 'bg-[#DC2626]'
                        }`}
                      >
                        {reconciliation.invoiceMatchStatus}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
