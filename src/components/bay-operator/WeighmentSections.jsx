import React, { useState } from "react";
import { formatTime } from "../../utils/dateFormat";
import { Icon } from "../common/Icon";

/**
 * Weighment sections of a bay operation record: totals, recorded micro-weights and
 * anomaly weighments (accordions). Shared by Bay Operation Details and Bay Entry details.
 * Anomaly weights are shown but never counted in the totals.
 */
export function WeighmentSections({ record, setPreviewImage }) {
  const [expandedWeightId, setExpandedWeightId] = useState(null);
  const [expandedAnomalyId, setExpandedAnomalyId] = useState(null);
  // Section headers are accordions too (open by default).
  const [microOpen, setMicroOpen] = useState(true);
  const [anomalyOpen, setAnomalyOpen] = useState(true);
  if (!record) return null;

  return (
    <>
    {record.operationType !== 'loading' && (
      <>
        {/* Total Summary */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="uws-card rounded-none p-3.5">
        <div className="text-[10px] uppercase font-mono text-ink-secondary">
          Weights Taken
        </div>
        <div className="font-mono text-headline-md font-bold text-ink-primary mt-1">
          {record.weights.length}
        </div>
      </div>
      <div className="uws-card rounded-none p-3.5">
        <div className="text-[10px] uppercase font-mono text-ink-secondary">
          Total Gross
        </div>
        <div className="font-mono text-title-lg font-bold text-ink-primary mt-1">
          {record.totalGrossKg.toFixed(2)} KG
        </div>
      </div>
      <div className="uws-card rounded-none p-3.5">
        <div className="text-[10px] uppercase font-mono text-ink-secondary">
          Total Tare
        </div>
        <div className="font-mono text-title-lg font-bold text-ink-primary mt-1">
          {record.totalTareKg.toFixed(2)} KG
        </div>
      </div>
      <div className="p-3.5 border bg-[#16A34A] text-white border-[#16A34A]">
        <div className="text-[10px] uppercase font-mono text-white/90">
          Total Net
        </div>
        <div className="font-mono text-title-lg font-bold text-white mt-1">
          {record.totalNetKg.toFixed(2)} KG
        </div>
      </div>
    </section>

    {/* Micro-Weights Breakdown */}
    <section className="uws-card rounded-none overflow-hidden">
      <button
        type="button"
        onClick={() => setMicroOpen((v) => !v)}
        aria-expanded={microOpen}
        className="w-full text-left bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          <Icon name="scale" size={19} />
          <h2 className="font-display text-title-md font-bold">
            Recorded Micro-Weights & Screening
          </h2>
        </div>
        <span className="flex items-center gap-2 font-mono text-mono-sm font-bold text-primary-tint">
          {record.weights.length} WEIGHT(S)
          <Icon name="expand_more" size={20} className={`text-primary-foreground transition-transform ${microOpen ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {microOpen && (
      <div className="p-4 space-y-2.5">
        {record.weights.length === 0 ? (
          <div className="p-4 bg-surface-low border border-border-subtle text-body-sm text-ink-secondary text-center">
            {record.status === 'BAY IN'
              ? 'Vehicle is currently in Bay In — micro-weighment has not started yet.'
              : 'No micro-weight entries recorded for this operation.'}
          </div>
        ) : (
          record.weights.map((w) => {
            const isExpanded = expandedWeightId === w.id || expandedWeightId === null && w.index === 1;
            return (
              <div
                key={w.id}
                className="border border-border-subtle bg-surface overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedWeightId((prev) => (prev === w.id ? '__none__' : w.id))
                  }
                  className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left bg-[#FACC15] text-[#0F172A]"
                >
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="font-mono font-bold text-[#0F172A]">
                      WEIGHT {w.index}
                    </span>
                    <span className="font-mono text-[11px] text-[#0F172A]/80 font-medium">
                      Taken at {formatTime(w.time)}
                    </span>
                    {w.anomalyDetected ? (
                      <span className="uws-pill bg-[#DC2626] text-white font-mono">
                        Anomaly
                      </span>
                    ) : (
                      <span className="uws-pill bg-[#16A34A] text-white font-mono">
                        Screening OK
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono font-bold text-[#0F172A]">
                      Net: {Number(w.netWeightKg).toFixed(2)} KG
                    </span>
                    <Icon
                      name="expand_more"
                      size={20}
                      className={`text-[#0F172A] transition-transform ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-border-subtle bg-surface-low space-y-3 text-body-sm">
                    {w.anomalyDetected && w.anomalyReason && (
                      <div className="p-2.5 border text-[12px] bg-[#DC2626] text-white border-[#DC2626]">
                        <strong>Anomaly Reason:</strong> {w.anomalyReason}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-start gap-4">
                      {w.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: w.imageDataUrl,
                              title: `Weight ${w.index} — ${Number(w.grossWeightKg).toFixed(2)} KG`,
                            })
                          }
                          className="shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <img
                            src={w.imageDataUrl}
                            alt={`Weight ${w.index}`}
                            className="w-44 h-24 object-cover bg-[#0F172A] border border-border-subtle"
                          />
                        </button>
                      )}

                      <div className="flex-1 min-w-0 grid grid-cols-3 gap-2 w-full">
                        <div className="p-2.5 bg-surface border border-border-subtle">
                          <div className="text-[10px] uppercase text-ink-secondary font-mono">
                            Gross
                          </div>
                          <div className="font-mono font-bold text-ink-primary mt-0.5">
                            {Number(w.grossWeightKg).toFixed(2)} KG
                          </div>
                        </div>
                        <div className="p-2.5 bg-surface border border-border-subtle">
                          <div className="text-[10px] uppercase text-ink-secondary font-mono">
                            Tare
                          </div>
                          <div className="font-mono font-bold text-ink-primary mt-0.5">
                            {Number(w.totalTareKg).toFixed(2)} KG
                          </div>
                        </div>
                        <div className="p-2.5 border bg-[#16A34A] text-white border-[#16A34A]">
                          <div className="text-[10px] uppercase text-white/90 font-mono">
                            Net
                          </div>
                          <div className="font-mono font-bold text-white mt-0.5">
                            {Number(w.netWeightKg).toFixed(2)} KG
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
                      <div className="p-2.5 bg-surface border border-border-subtle space-y-1">
                        <div className="text-[10px] uppercase font-mono font-bold text-primary dark:text-primary-tint">
                          Containers
                        </div>
                        {(w.containers || []).length > 0 ? (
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
                        {(w.pallets || []).length > 0 ? (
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
      </div>
      )}
    </section>
      </>
    )}

    {/* Anomaly Weighments — runs stopped by a camera anomaly (not counted in totals) */}
    {(record.anomalyWeighments || []).length > 0 && (
      <section className="uws-card rounded-none overflow-hidden">
        <button
          type="button"
          onClick={() => setAnomalyOpen((v) => !v)}
          aria-expanded={anomalyOpen}
          className="w-full text-left bg-[#DC2626] text-white px-4 py-3 flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <Icon name="warning" size={19} />
            <h2 className="font-display text-title-md font-bold">Anomaly Weighments</h2>
          </div>
          <span className="flex items-center gap-2 font-mono text-mono-sm font-bold">
            {record.anomalyWeighments.length} WEIGHMENT(S)
            <Icon name="expand_more" size={20} className={`text-white transition-transform ${anomalyOpen ? 'rotate-180' : ''}`} />
          </span>
        </button>
        {anomalyOpen && (
        <div className="p-4 space-y-3">
          {record.anomalyWeighments.map((g) => {
            const anomalyWeight = (g.weights || []).find((w) => w.anomalyDetected);
            const groupOpen = expandedAnomalyId === g.id;
            return (
              <div key={g.id} className="border border-border-subtle bg-surface overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedAnomalyId((prev) => (prev === g.id ? null : g.id))}
                  aria-expanded={groupOpen}
                  className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left bg-[#DB2777] text-white"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-bold text-white">
                      ANOMALY WEIGHMENT {g.run}
                    </span>
                    <span className="font-mono text-[11px] text-white/85 font-medium">
                      {(g.weights || []).length} weight(s)
                    </span>
                    <span className="uws-pill bg-[#DC2626] text-white font-mono">
                      Anomaly at Weight {g.anomalyIndex}
                    </span>
                  </div>
                  <Icon
                    name="expand_more"
                    size={20}
                    className={`text-white transition-transform ${groupOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {groupOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-border-subtle bg-surface-low space-y-2.5">
                    {anomalyWeight?.anomalyReason && (
                      <div className="p-2.5 border text-[12px] bg-[#DC2626] text-white border-[#B91C1C]">
                        <strong>Camera Anomaly:</strong> {anomalyWeight.anomalyReason}
                      </div>
                    )}
                    {(g.weights || []).map((w) => {
                      const open = expandedWeightId === w.id;
                      return (
                        <div key={w.id} className="border border-border-subtle bg-surface overflow-hidden">
                          <button
                            type="button"
                            onClick={() => setExpandedWeightId((prev) => (prev === w.id ? '__none__' : w.id))}
                            className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left bg-[#FACC15] text-[#0F172A]"
                          >
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-mono font-bold text-[#0F172A]">
                                WEIGHT {w.index}
                              </span>
                              <span className="font-mono text-[11px] text-[#0F172A]/80 font-medium">
                                Taken at {formatTime(w.time)}
                              </span>
                              {w.anomalyDetected ? (
                                <span className="uws-pill bg-[#DC2626] text-white font-mono">Anomaly</span>
                              ) : (
                                <span className="uws-pill bg-[#16A34A] text-white font-mono">Screening OK</span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span
                                className={`font-mono font-bold text-[#0F172A] ${w.anomalyDetected ? 'line-through' : ''}`}
                              >
                                Net: {Number(w.netWeightKg).toFixed(2)} KG
                              </span>
                              <Icon
                                name="expand_more"
                                size={20}
                                className={`text-[#0F172A] transition-transform ${open ? 'rotate-180' : ''}`}
                              />
                            </div>
                          </button>

                          {open && (
                            <div className="px-4 pb-4 pt-3 border-t border-border-subtle bg-surface-low space-y-3 text-body-sm">
                              <div className="flex flex-col sm:flex-row items-start gap-4">
                                {w.imageDataUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewImage({
                                        src: w.imageDataUrl,
                                        title: `Anomaly Weighment ${g.run} · Weight ${w.index}`,
                                      })
                                    }
                                    className="shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
                                  >
                                    <img
                                      src={w.imageDataUrl}
                                      alt={`Weight ${w.index}`}
                                      className="w-44 h-24 object-cover bg-[#0F172A] border border-border-subtle"
                                    />
                                  </button>
                                )}
                                <div className="flex-1 min-w-0 grid grid-cols-3 gap-2 w-full">
                                  {[
                                    ['Gross', w.grossWeightKg],
                                    ['Tare', w.totalTareKg],
                                    ['Net', w.netWeightKg],
                                  ].map(([label, val]) => (
                                    <div key={label} className="p-2.5 bg-surface border border-border-subtle">
                                      <div className="text-[10px] uppercase text-ink-secondary font-mono">{label}</div>
                                      <div className="font-mono font-bold text-ink-primary mt-0.5">
                                        {Number(val).toFixed(2)} KG
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </section>
    )}
    </>
  );
}
