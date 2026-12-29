import React, { useMemo, useState } from 'react';
import { formatDate, formatTime } from '../../utils/dateFormat';
import { Link, useParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { BayOperationShell } from '../../components/bay-operator/BayOperationShell';
import { WeighmentSections } from '../../components/bay-operator/WeighmentSections';
import { INSIDE_COMPANIES, getInvoiceNumber } from '../../models/vehicleRegistrationModel';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import { formatQuantityKg } from '../../utils/quantity';

const STATUS_STYLES = {
  COMPLETED: 'bg-[#16A34A] text-white border-[#16A34A]',
  'BAY IN': 'bg-[#0F3D7A] text-white border-[#0F3D7A]',
  REJECTED: 'bg-[#DC2626] text-white border-[#DC2626]',
};

function getCompanyLabel(code) {
  const found = INSIDE_COMPANIES.find((c) => c.value === code);
  return found ? found.label : code || '—';
}

export function BayOperatorDetailPage({ session, mode = 'microweighment' }) {
  const isAdmin = mode === 'admin';
  const isBayOps = mode === 'bay-ops' || isAdmin;
  const listPath = isAdmin
    ? '/admin/bay-operator/weighments'
    : isBayOps
      ? '/bay-operator/weighments'
      : '/microweighment-operator/history';
  const { id } = useParams();
  const [previewImage, setPreviewImage] = useState(null);

  const record = useMemo(() => bayOperatorHistoryService.getById(id), [id]);
  const currentInvoice = record?.invoices?.[0] || null;

  return (
    <BayOperationShell isBayOps={isBayOps} admin={isAdmin} session={session}>

      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content w-full mx-auto space-y-4">
          {/* Top Bar — same header card as the other detail pages */}
          <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                to={listPath}
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={17} />
                Back
              </Link>
              {record && (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                      {record.txnNumber}
                    </span>
                    <span className="text-ink-secondary">·</span>
                    <span className="font-mono text-mono-sm font-semibold text-ink-primary">
                      {record.vehicleNumber}
                    </span>
                  </div>
                  <div className="font-mono text-mono-sm text-ink-secondary">
                    {formatDate(record.date)}
                    {record.allottedBay ? ` · ${record.allottedBay}` : ""}
                  </div>
                </div>
              )}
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
                        Material Rejection Reason
                      </div>
                      <div className="font-semibold">{record.rejectionReason}</div>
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
                <WeighmentSections record={record} setPreviewImage={setPreviewImage} />

                {/* Current Invoice (Single Invoice) */}
                <section className="uws-card rounded-none overflow-hidden">
                  <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="receipt_long" size={19} />
                      <h2 className="font-display text-title-md font-bold">Current Invoice</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <InvoiceRefBadges invoice={currentInvoice} />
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
                            <dt className="text-ink-secondary">Serving Company</dt>
                            <dd className="font-medium text-ink-primary mt-0.5">
                              {getCompanyLabel(currentInvoice.insideCompany)}
                            </dd>
                          </div>
                          {currentInvoice.outsideCompany && (
                            <div>
                              <dt className="text-ink-secondary">Vendor Company</dt>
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
                                {formatQuantityKg(currentInvoice.quantity, currentInvoice.unit)}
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
                                  title: `Bill Image — ${getInvoiceNumber(currentInvoice) || 'Current Invoice'}`,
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
    </BayOperationShell>
  );
}
