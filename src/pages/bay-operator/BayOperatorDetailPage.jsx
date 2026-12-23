import React, { useMemo, useState } from 'react';
import { formatDate, formatTime } from '../../utils/dateFormat';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { INSIDE_COMPANIES } from '../../models/vehicleRegistrationModel';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { PoNumberBadge } from '../../components/common/PoNumberBadge';

const STATUS_STYLES = {
  COMPLETED: 'bg-[#16A34A] text-white border-[#16A34A]',
  'BAY IN': 'bg-[#0F3D7A] text-white border-[#0F3D7A]',
  REJECTED: 'bg-[#DC2626] text-white border-[#DC2626]',
};

function getCompanyLabel(code) {
  const found = INSIDE_COMPANIES.find((c) => c.value === code);
  return found ? found.label : code || '—';
}

export function BayOperatorDetailPage({ session }) {
  const { id } = useParams();
  const [previewImage, setPreviewImage] = useState(null);
  const [expandedWeightId, setExpandedWeightId] = useState(null);

  const record = useMemo(() => bayOperatorHistoryService.getById(id), [id]);
  const currentInvoice = record?.invoices?.[0] || null;

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-4">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 flex-wrap">
              <Link
                to="/microweighment-operator/history"
                className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={16} />
                Back
              </Link>
              <div>
                <h1 className="font-display text-headline-md text-ink-primary">
                  Bay Operation Details
                </h1>
                {record?.txnNumber && (
                  <div className="font-mono text-mono-sm font-bold text-primary dark:text-primary-tint">
                    {record.txnNumber}
                  </div>
                )}
              </div>
            </div>
          </div>

          {!record ? (
            <section className="uws-card rounded-none p-8 text-center text-ink-secondary">
              Record not found.
            </section>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT: Vehicle & Driver Details with Images */}
              <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
                <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon name="local_shipping" size={19} className="shrink-0" />
                    <h2 className="font-display text-title-md font-bold truncate">
                      Vehicle & Driver Details
                    </h2>
                  </div>
                  <span className="font-mono text-mono-sm font-bold text-[#FACC15] shrink-0">
                    {record.vehicleNumber}
                  </span>
                </header>

                <div className="p-4 space-y-5">
                  {/* Images */}
                  {(record.plateImageDataUrl ||
                    record.plateCroppedDataUrl ||
                    record.driverPhotoDataUrl) && (
                    <div className="grid grid-cols-3 gap-2">
                      {record.plateImageDataUrl && (
                        <div className="space-y-1">
                          <div className="text-label-sm uppercase text-ink-secondary truncate">
                            Vehicle Image
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: record.plateImageDataUrl,
                                title: `Vehicle Image — ${record.vehicleNumber}`,
                              })
                            }
                            className="block w-full hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <img
                              src={record.plateImageDataUrl}
                              alt="Vehicle"
                              className="w-full h-20 object-contain bg-[#0F172A] border border-border-subtle"
                            />
                          </button>
                        </div>
                      )}
                      {record.plateCroppedDataUrl && (
                        <div className="space-y-1">
                          <div className="text-label-sm uppercase text-ink-secondary truncate">
                            Number Plate
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: record.plateCroppedDataUrl,
                                title: `Number Plate — ${record.vehicleNumber}`,
                              })
                            }
                            className="block w-full hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <img
                              src={record.plateCroppedDataUrl}
                              alt="Number Plate"
                              className="w-full h-20 object-contain bg-ink-primary border border-border-subtle"
                            />
                          </button>
                        </div>
                      )}
                      {record.driverPhotoDataUrl && (
                        <div className="space-y-1">
                          <div className="text-label-sm uppercase text-ink-secondary truncate">
                            Driver Photo
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: record.driverPhotoDataUrl,
                                title: `Driver Photo — ${record.driverName}`,
                              })
                            }
                            className="block w-full hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <img
                              src={record.driverPhotoDataUrl}
                              alt="Driver"
                              className="w-full h-20 object-contain bg-surface border border-border-subtle"
                            />
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Operation Status */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-label-sm uppercase text-primary font-semibold">
                      Bay Status
                    </span>
                    <span
                      className={`inline-flex items-center px-3 py-1 border font-mono text-mono-sm font-bold uppercase ${
                        STATUS_STYLES[record.status] ||
                        'bg-surface-low text-ink-primary border-border-subtle'
                      }`}
                    >
                      {record.status}
                    </span>
                  </div>

                  {/* Operation Details */}
                  <dl className="space-y-2 text-body-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Vehicle Type</dt>
                      <dd className="font-medium text-ink-primary">{record.vehicleTypeLabel}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Operation Type</dt>
                      <dd className="capitalize font-medium text-ink-primary">
                        {record.operationType}
                      </dd>
                    </div>
                    {record.operationType !== 'loading' && (
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Special Micro-Weighment</dt>
                        <dd className="font-mono font-semibold text-ink-primary">
                          {record.specialMicroWeighment ? 'Yes' : 'No'}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Allotted Bay</dt>
                      <dd className="font-mono font-medium text-ink-primary">
                        {record.allottedBay}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Date</dt>
                      <dd className="font-mono text-ink-primary">{formatDate(record.date)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Started Time</dt>
                      <dd className="font-mono text-ink-primary">{record.startedAt || '—'}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-ink-secondary">Completed Time</dt>
                      <dd className="font-mono text-ink-primary">{formatTime(record.completedAt)}</dd>
                    </div>
                  </dl>

                  {record.rejectionReason && (
                    <div className="p-3 border text-body-sm bg-[#DC2626] text-white border-[#DC2626]">
                      <div className="text-[10px] uppercase font-mono font-bold mb-0.5">
                        Product Rejection Reason
                      </div>
                      <div className="font-semibold">{record.rejectionReason}</div>
                    </div>
                  )}

                  {record.hasAnomaly && record.anomalySummary && (
                    <div className="p-3 border text-body-sm bg-[#DC2626] text-white border-[#DC2626]">
                      <div className="text-[10px] uppercase font-mono font-bold mb-0.5">
                        Anomaly Detected
                      </div>
                      <div className="font-semibold">{record.anomalySummary}</div>
                    </div>
                  )}

                  {/* Driver Details */}
                  <div className="space-y-2 pt-1 border-t border-border-subtle">
                    <div className="text-label-sm uppercase text-primary font-semibold pt-2">
                      Driver Details
                    </div>
                    <dl className="space-y-2 text-body-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Driver Name</dt>
                        <dd className="font-medium text-ink-primary">{record.driverName}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Phone Number</dt>
                        <dd className="font-mono text-ink-primary">{record.driverPhone}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Driving License</dt>
                        <dd className="font-mono text-ink-primary">{record.driverLicense}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Local Driver</dt>
                        <dd className="text-ink-primary">
                          {record.isLocalDriver ? 'Yes' : 'No'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </section>

              {/* RIGHT: Totals, Micro-Weights (unloading only) & Full Invoices */}
              <div className="lg:col-span-8 space-y-4">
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
                  <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="scale" size={19} />
                      <h2 className="font-display text-title-md font-bold">
                        Recorded Micro-Weights & Screening
                      </h2>
                    </div>
                    <span className="font-mono text-mono-sm font-bold text-primary-tint">
                      {record.weights.length} WEIGHT(S)
                    </span>
                  </header>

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
                              className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-surface-low transition-colors"
                            >
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <span className="font-mono font-bold text-primary dark:text-primary-tint">
                                  WEIGHT {w.index}
                                </span>
                                <span className="font-mono text-[11px] text-ink-secondary">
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
                                <span className="font-mono font-bold text-[#16A34A]">
                                  Net: {Number(w.netWeightKg).toFixed(2)} KG
                                </span>
                                <Icon
                                  name="expand_more"
                                  size={20}
                                  className={`text-ink-secondary transition-transform ${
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
                </section>
                  </>
                )}

                {/* Current Invoice (Single Invoice) */}
                <section className="uws-card rounded-none overflow-hidden">
                  <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="receipt_long" size={19} />
                      <h2 className="font-display text-title-md font-bold">Current Invoice</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <PoNumberBadge invoice={currentInvoice} />
                      {currentInvoice?.invoiceNumber && (
                        <span className="font-mono text-mono-sm font-bold text-primary-tint">
                          {currentInvoice.invoiceNumber}
                        </span>
                      )}
                    </div>
                  </header>

                  <div className="p-4">
                    {!currentInvoice ? (
                      <div className="text-body-sm text-ink-secondary">
                        No invoice attached to this record.
                      </div>
                    ) : (
                      <div className="border border-border-subtle bg-surface p-4 space-y-3 text-body-sm">
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <dt className="text-ink-secondary">Inside Company</dt>
                            <dd className="font-medium text-ink-primary mt-0.5">
                              {getCompanyLabel(currentInvoice.insideCompany)}
                            </dd>
                          </div>
                          {currentInvoice.outsideCompany && (
                            <div>
                              <dt className="text-ink-secondary">Outside Company</dt>
                              <dd className="font-medium text-ink-primary mt-0.5">
                                {currentInvoice.outsideCompany}
                              </dd>
                            </div>
                          )}
                          {currentInvoice.materialName && (
                            <div>
                              <dt className="text-ink-secondary">Material</dt>
                              <dd className="font-medium text-ink-primary mt-0.5">
                                {currentInvoice.materialName}
                              </dd>
                            </div>
                          )}
                          {currentInvoice.quantity && (
                            <div>
                              <dt className="text-ink-secondary">Quantity</dt>
                              <dd className="font-mono font-medium text-ink-primary mt-0.5">
                                {currentInvoice.quantity} {currentInvoice.unit || ''}
                              </dd>
                            </div>
                          )}
                        </dl>

                        {currentInvoice.billImageDataUrl && (
                          <div>
                            <div className="text-label-sm uppercase text-ink-secondary mb-1.5">
                              Bill Image
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewImage({
                                  src: currentInvoice.billImageDataUrl,
                                  title: `Bill Image — ${currentInvoice.invoiceNumber || 'Current Invoice'}`,
                                })
                              }
                              className="inline-block hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              <img
                                src={currentInvoice.billImageDataUrl}
                                alt="Current invoice bill"
                                className="max-h-40 border border-border-subtle bg-surface-bright object-contain"
                              />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}
        </div>
      </main>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}
