import React, { useState } from 'react';
import { formatDate, formatTime } from '../../utils/dateFormat';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { INSIDE_COMPANIES, getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import { formatQuantityKg } from '../../utils/quantity';

export function VehicleDetailPage({ session, admin = false }) {
  const listBase = admin ? '/admin/vehicle-entry/listing' : '/vehicle-entry-operator/vehicle-listing';
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [previewImage, setPreviewImage] = useState(null);

  const record = vehicleRegistrationService.getById(id);
  const [collapsedInvoices, setCollapsedInvoices] = useState({});
  const toggleInvoice = (invKey) => {
    setCollapsedInvoices((prev) => ({ ...prev, [invKey]: !prev[invKey] }));
  };
  const queryEntry = Number(searchParams.get('entry'));
  const invoiceIndex = Number.isFinite(location.state?.invoiceIndex)
    ? location.state.invoiceIndex
    : Number.isFinite(queryEntry) && queryEntry >= 0
      ? queryEntry
      : 0;

  const invoices = record?.invoices || [];
  const activeInvoice = invoices[invoiceIndex] || invoices[0] || null;
  const isCourier = record?.transactionType === 'courier';
  const isNoWeighmentOrCourier =
    record?.transactionType === 'courier' || record?.transactionType === 'no_weighment';
  const invoicesToShow = isCourier ? invoices : activeInvoice ? [activeInvoice] : [];
  const showAccordion = isCourier && invoicesToShow.length > 1;
  const entryType =
    location.state?.entryType ||
    (invoiceIndex > 0 || record?.status === 'RE-ENTRY' ? 'Re-entry' : 'Entry');
  const txnSuffix = String(record?.txnNumber || record?.id || '').replace(
    /^(?:TXN|SYN)-\d+-/,
    ''
  );
  const entryId =
    location.state?.entryId ||
    (record ? `ENT-${txnSuffix}-${String(invoiceIndex + 1).padStart(2, '0')}` : '');
  const entryTime =
    activeInvoice?.entryTime ||
    activeInvoice?.scanTime ||
    record?.entryTime ||
    record?.firstScanTime ||
    (record?.createdAt
      ? new Date(record.createdAt).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      : '09:15');

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content mx-auto space-y-4">
            {/* Top Bar — Transaction Header */}
            <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(listBase)}
                  className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                >
                  <Icon name="arrow_back" size={17} />
                  Back
                </button>
                {record && (
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                        {entryId}
                      </span>
                      <span className="text-ink-secondary">·</span>
                      <span className="font-mono text-mono-sm font-semibold text-ink-primary">
                        {record.txnNumber}
                      </span>
                    </div>
                    <div className="font-mono text-mono-sm text-ink-secondary">
                      {formatDate(record.registeredDate)} · {record.plantName}
                    </div>
                  </div>
                )}
              </div>

              {record && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `${listBase}?search=${encodeURIComponent(record.txnNumber)}`,
                      { state: { initialSearch: record.txnNumber } }
                    )
                  }
                  className="uws-btn-primary rounded-none h-9 px-3.5 text-body-sm"
                >
                  <Icon name="list_alt" size={17} />
                  Show All Entries
                </button>
              )}
            </div>

            {!record ? (
              <div className="uws-card rounded-none p-8 text-center text-ink-secondary">
                Vehicle record not found.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT CONTAINER: Smaller width (4 cols) — Vehicle + Images + Driver + Single Active Status Pill */}
                <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
                  <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="directions_car" size={19} />
                      <h2 className="font-display text-title-md font-bold">
                        Vehicle & Driver Details
                      </h2>
                    </div>
                    <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                      {record.vehicleNumber}
                    </span>
                  </header>

                  <div className="p-4 space-y-3.5">
                    {/* Vehicle, Number Plate & Driver Images */}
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
                              className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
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
                                  title: `Number Plate — ${record.ocrPlateNumber || record.vehicleNumber}`,
                                })
                              }
                              className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                            >
                              <img
                                src={record.plateCroppedDataUrl}
                                alt="Number plate"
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
                              className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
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

                    {/* Entry Type & Entry Time */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-label-sm uppercase text-primary font-semibold">
                          Entry Type
                        </span>
                        <span
                          className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                            entryType === 'Re-entry'
                              ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                              : 'bg-[#16A34A] text-white border-[#16A34A]'
                          }`}
                        >
                          {entryType}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 text-body-sm">
                        <span className="text-ink-secondary">Vehicle Entry Time</span>
                        <span className="font-mono font-semibold text-ink-primary">{formatTime(entryTime)}</span>
                      </div>
                    </div>

                    {/* Vehicle Details (no dividers between rows) */}
                    <div className="space-y-2">
                      <div className="text-label-sm uppercase text-primary font-semibold">
                        Vehicle Details
                      </div>
                      <dl className="space-y-2 text-body-sm">
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Vehicle Number</dt>
                          <dd className="font-mono text-mono-md font-semibold text-ink-primary">
                            {record.vehicleNumber}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Source</dt>
                          <dd className="font-mono text-mono-sm text-primary dark:text-primary-tint font-semibold">
                            {record.isManualEdit ||
                            (record.ocrPlateNumber && record.ocrPlateNumber !== record.vehicleNumber)
                              ? 'Manual Override'
                              : 'OCR Scanned'}
                          </dd>
                        </div>

                        {record.ocrPlateNumber && record.ocrPlateNumber !== record.vehicleNumber && (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">OCR Scanned</dt>
                              <dd className="font-mono text-mono-sm text-ink-secondary">
                                {record.ocrPlateNumber}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">Override Reason</dt>
                              <dd className="text-ink-primary text-right">{record.manualReason}</dd>
                            </div>
                          </>
                        )}

                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Vehicle Type</dt>
                          <dd className="text-ink-primary font-medium">
                            {record.vehicleTypeLabel || record.vehicleType}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Entry Reason</dt>
                          <dd className="capitalize text-ink-primary font-medium">
                            {record.entryReason}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Transaction Type</dt>
                          <dd className="capitalize text-ink-primary font-medium">
                            {record.transactionType.replace('_', ' ')}
                          </dd>
                        </div>

                        {record.entryReason !== 'loading' && record.allotment?.specialWeighment && (
                          <div className="flex items-center justify-between gap-3">
                            <dt className="text-ink-secondary">Special Micro-Weighment</dt>
                            <dd>
                              <span className="uws-pill bg-[#7C3AED] text-white font-mono">
                                Yes
                              </span>
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    {/* Driver Details */}
                    <div className="space-y-2">
                      <div className="text-label-sm uppercase text-primary font-semibold">
                        Driver Details
                      </div>
                      <dl className="space-y-2 text-body-sm">
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Driver Name</dt>
                          <dd className="text-ink-primary font-medium">{record.driverName}</dd>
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
                          <dd className="text-ink-primary">{record.isLocalDriver ? 'Yes' : 'No'}</dd>
                        </div>
                      </dl>
                    </div>
                  </div>
                </section>

                {/* RIGHT CONTAINER: Invoice Details (8 cols) */}
                <section className="lg:col-span-8 uws-card rounded-none overflow-hidden">
                  <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="receipt_long" size={19} />
                      <h2 className="font-display text-title-md font-bold">Invoice Details</h2>
                    </div>
                    <span className="font-mono text-mono-sm font-bold text-primary-tint">
                      {isCourier
                        ? `${invoicesToShow.length} INVOICE(S) · ${entryId}`
                        : entryId}
                    </span>
                  </header>

                  <div className="p-4 space-y-4">
                    {invoicesToShow.length === 0 ? (
                      <div className="py-8 text-center text-ink-secondary text-body-sm">
                        No invoice attached to this entry.
                      </div>
                    ) : (
                      invoicesToShow.map((inv, idx) => {
                        const invKey = inv.id || idx;
                        const isCollapsed = Boolean(collapsedInvoices[invKey]);
                        const displayIndex = isCourier ? idx + 1 : invoiceIndex + 1;
                        const insideLabel =
                          INSIDE_COMPANIES.find((c) => c.value === inv.insideCompany)?.label ||
                          inv.insideCompany;

                        return (
                          <div key={invKey} className="border border-border-subtle bg-surface">
                            {showAccordion ? (
                              <button
                                type="button"
                                onClick={() => toggleInvoice(invKey)}
                                className="w-full p-4 flex items-center justify-between gap-2 text-left hover:bg-surface-low/60 transition-colors duration-state ease-state"
                                aria-expanded={!isCollapsed}
                              >
                                <div className="flex flex-wrap items-center gap-3">
                                  <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                                    INVOICE #{displayIndex}
                                  </span>
                                  <InvoiceRefBadges invoice={inv} />
                                  {inv.materialName && (
                                    <span className="text-body-sm font-bold text-ink-primary">
                                      {inv.materialName}
                                    </span>
                                  )}
                                </div>
                                <Icon
                                  name="expand_more"
                                  size={20}
                                  className={`text-ink-secondary shrink-0 transition-transform duration-state ease-state ${
                                    isCollapsed ? '' : 'rotate-180'
                                  }`}
                                />
                              </button>
                            ) : (
                              <div className="p-4 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle">
                                <div className="flex flex-wrap items-center gap-3">
                                  <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                                    INVOICE #{displayIndex}
                                  </span>
                                  <InvoiceRefBadges invoice={inv} />
                                  {inv.materialName && (
                                    <span className="text-body-sm font-bold text-ink-primary">
                                      {inv.materialName}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}

                            {(!showAccordion || !isCollapsed) && (
                            <div className={`px-4 pb-4 pt-2 space-y-3 ${showAccordion ? 'border-t border-border-subtle' : ''}`}>
                              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm pt-2">
                                <div>
                                  <dt className="text-ink-secondary">PO Number</dt>
                                  <dd className="font-mono font-semibold text-ink-primary mt-0.5">
                                    {getInvoicePoNumber(inv) || '—'}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-ink-secondary">Invoice Number</dt>
                                  <dd className="font-mono font-semibold text-ink-primary mt-0.5">
                                    {getInvoiceNumber(inv) || '—'}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-ink-secondary">Serving Company</dt>
                                  <dd className="text-ink-primary font-medium mt-0.5">
                                    {insideLabel || '—'}
                                  </dd>
                                </div>

                                {inv.outsideCompany && (
                                  <div>
                                    <dt className="text-ink-secondary">Vendor Company</dt>
                                    <dd className="text-ink-primary font-medium mt-0.5">
                                      {inv.outsideCompany}
                                    </dd>
                                  </div>
                                )}

                                {inv.materialName && (
                                  <div>
                                    <dt className="text-ink-secondary">Material</dt>
                                    <dd className="text-ink-primary font-medium mt-0.5">
                                      {inv.materialName}
                                    </dd>
                                  </div>
                                )}

                                {inv.quantity && (
                                  <div>
                                    <dt className="text-ink-secondary">Quantity</dt>
                                    <dd className="font-mono text-ink-primary font-medium mt-0.5">
                                      {formatQuantityKg(inv.quantity, inv.unit)}
                                    </dd>
                                  </div>
                                )}

                                {inv.comment && (
                                  <div className="sm:col-span-2">
                                    <dt className="text-ink-secondary">Comments</dt>
                                    <dd className="text-ink-primary mt-0.5">{inv.comment}</dd>
                                  </div>
                                )}

                                {!isNoWeighmentOrCourier && (
                                  <div>
                                    <dt className="text-ink-secondary">Source</dt>
                                    <dd className="font-mono text-mono-sm text-primary dark:text-primary-tint font-semibold mt-0.5">
                                      {inv.isManualEdit ? 'Manual Override' : 'OCR Scanned'}
                                    </dd>
                                  </div>
                                )}
                              </dl>

                              {inv.isManualEdit && inv.ocrData && (
                                <div className="p-3 border border-border-subtle dark:border-[#334155] bg-surface-low dark:bg-[#1E293B] space-y-1.5 text-body-sm">
                                  <div className="text-label-sm uppercase text-primary dark:text-[#60A5FA] font-bold">
                                    OCR Scanned Invoice
                                  </div>
                                  {inv.ocrData.poNumber && inv.ocrData.poNumber !== inv.poNumber && (
                                    <div>
                                      <span className="text-ink-secondary">Scanned PO Number: </span>
                                      <span className="font-mono text-ink-primary">
                                        {inv.ocrData.poNumber}
                                      </span>
                                    </div>
                                  )}
                                  {inv.ocrData.invoiceNumber && inv.ocrData.invoiceNumber !== inv.invoiceNumber && (
                                    <div>
                                      <span className="text-ink-secondary">Scanned Invoice Number: </span>
                                      <span className="font-mono text-ink-primary">
                                        {inv.ocrData.invoiceNumber}
                                      </span>
                                    </div>
                                  )}
                                  {(inv.manualReason ||
                                    inv.manualReasonCustom ||
                                    inv.manualReasonCode) && (
                                    <div>
                                      <span className="text-ink-secondary">Override Reason: </span>
                                      <span className="font-medium text-ink-primary">
                                        {inv.manualReason ||
                                          (inv.manualReasonCode === 'other'
                                            ? inv.manualReasonCustom
                                            : inv.manualReasonCode)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}

                              {inv.billImageDataUrl && (
                                <div className="pt-1">
                                  <div className="text-label-sm uppercase text-ink-secondary mb-1.5">
                                    Bill Image
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewImage({
                                        src: inv.billImageDataUrl,
                                        title: `Bill Image — Invoice #${displayIndex}`,
                                      })
                                    }
                                    className="inline-block focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                                  >
                                    <img
                                      src={inv.billImageDataUrl}
                                      alt={`Bill ${displayIndex}`}
                                      className="max-h-40 border border-border-subtle bg-surface-bright object-contain"
                                    />
                                  </button>
                                </div>
                              )}
                            </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </section>
              </div>
            )}
        </div>
      </main>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}
