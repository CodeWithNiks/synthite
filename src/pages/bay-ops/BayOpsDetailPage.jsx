import React, { useMemo, useState } from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../components/common/Toast';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { INSIDE_COMPANIES, getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';
import { bayOpsHistoryService } from '../../services/bayOpsHistoryService';
import { bayOperatorHistoryService } from '../../services/bayOperatorHistoryService';
import { RejectProductModal } from '../../components/bay-operator/RejectProductModal';
import { WeighmentSections } from '../../components/bay-operator/WeighmentSections';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { formatQuantityKg } from '../../utils/quantity';
import { BAY_OPS_NAV } from './bayOpsNav';
import { ADMIN_NAV } from '../admin/adminNav';

/** Label / value row — same markup as the Vehicle Details page. */
function Row({ label, children, mono = false }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink-secondary">{label}</dt>
      <dd className={`text-right text-ink-primary ${mono ? 'font-mono' : 'font-medium'}`}>{children || '—'}</dd>
    </div>
  );
}

function ImageTile({ label, src, bgClass, onOpen }) {
  if (!src) return null;
  return (
    <div className="space-y-1">
      <div className="text-label-sm uppercase text-ink-secondary truncate">{label}</div>
      <button
        type="button"
        onClick={onOpen}
        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
      >
        <img src={src} alt={label} className={`w-full h-20 object-contain border border-border-subtle ${bgClass}`} />
      </button>
    </div>
  );
}

export function BayOpsDetailPage({ session, admin = false }) {
  const listBase = admin ? '/admin/bay-operator/records' : '/bay-operator/records';
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const [previewImage, setPreviewImage] = useState(null);
  const [version, setVersion] = useState(0);
  const [invoicesOpen, setInvoicesOpen] = useState(true);
  const [confirmAction, setConfirmAction] = useState(null); // 'bayOut' | 'reject' | null

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const record = useMemo(() => bayOpsHistoryService.getById(id), [id, version]);
  const registration = useMemo(
    () => (record ? vehicleRegistrationService.getByTxnNumber(record.txnNumber) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [record?.txnNumber, version]
  );

  // Full invoice list from the registration; fall back to the refs stored on the bay entry.
  const invoices = useMemo(() => {
    if (registration?.invoices?.length) return registration.invoices;
    if (record?.invoices?.length) return record.invoices;
    if (!record) return [];
    return [
      {
        id: record.id,
        poNumber: record.poNumber,
        invoiceNumber: record.invoiceNumber,
        materialName: record.materialName,
      },
    ];
  }, [registration, record]);

  const isBayIn = record?.bayStatus === 'BAY IN';
  // Invoice accordions (first one open by default).
  const [collapsedInvoices, setCollapsedInvoices] = useState({});
  // Weighment of this bay entry (micro-weighment record with the same visit ID).
  const weighment = useMemo(
    () =>
      record
        ? bayOperatorHistoryService
            .getAll()
            .find((op) => op.txnNumber === record.txnNumber && op.operationType !== 'loading') || null
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [record?.txnNumber, version]
  );
  const driverName = registration?.driverName || record?.driverName;

  const isInvoiceCollapsed = (inv, idx) => {
    const key = inv.id || idx;
    return key in collapsedInvoices ? collapsedInvoices[key] : idx !== 0;
  };

  const handleConfirm = (reason = '') => {
    if (!record || !isBayIn) return;
    const rejected = confirmAction === 'reject';
    const nowIso = new Date().toISOString();
    bayOpsHistoryService.updateEntry(record.id, {
      bayStatus: 'BAY OUT',
      bayOutAt: nowIso,
      productRejected: rejected,
      rejectionReason: rejected ? reason : '',
      bayOutBy: session?.operatorName || 'Bay Operator',
    });
    if (registration) {
      vehicleRegistrationService.updateRecord(registration.id, {
        status: 'BAY OUT',
        bayOutTime: nowIso.slice(11, 16),
        productRejected: rejected,
        productRejectionReason: rejected ? reason : '',
      });
    }
    setConfirmAction(null);
    setVersion((v) => v + 1);
    showToast({
      variant: rejected ? 'error' : 'success',
      title: rejected ? 'Material Rejected' : 'Bay Out Confirmed',
      message: rejected
        ? `Material of ${record.vehicleNumber} rejected (${reason}); vehicle marked BAY OUT.`
        : `${record.vehicleNumber} marked BAY OUT.`,
    });
  };

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={admin ? ADMIN_NAV : BAY_OPS_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            {/* Top Bar — Bay Entry Header */}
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
                        {record.id}
                      </span>
                      <span className="text-ink-secondary">·</span>
                      <span className="font-mono text-mono-sm font-semibold text-ink-primary">
                        {record.txnNumber}
                      </span>
                    </div>
                    <div className="font-mono text-mono-sm text-ink-secondary">
                      {formatDateTime(record.enteredAt)}
                      {registration?.plantName || record.plantName ? ` · ${registration?.plantName || record.plantName}` : ''}
                    </div>
                  </div>
                )}
              </div>

              {record && isBayIn && !admin && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="danger" icon="block" onClick={() => setConfirmAction('reject')}>
                    Reject Material
                  </Button>
                  <Button variant="success" icon="logout" onClick={() => setConfirmAction('bayOut')}>
                    Confirm Bay Out
                  </Button>
                </div>
              )}
            </div>

            {!record ? (
              <div className="uws-card rounded-none p-8 text-center text-ink-secondary">
                Bay entry record not found.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT CONTAINER (4 cols) — Vehicle + Images + Bay Entry + Driver */}
                <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
                  <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon name="directions_car" size={19} />
                      <h2 className="font-display text-title-md font-bold">Vehicle & Driver Details</h2>
                    </div>
                    <span className="font-mono text-mono-sm font-bold text-[#FACC15]">{record.vehicleNumber}</span>
                  </header>

                  <div className="p-4 space-y-3.5">
                    {(registration?.plateImageDataUrl ||
                      registration?.plateCroppedDataUrl ||
                      registration?.driverPhotoDataUrl) && (
                      <div className="grid grid-cols-3 gap-2">
                        <ImageTile
                          label="Vehicle Image"
                          src={registration.plateImageDataUrl}
                          bgClass="bg-[#0F172A]"
                          onOpen={() =>
                            setPreviewImage({
                              src: registration.plateImageDataUrl,
                              title: `Vehicle Image — ${record.vehicleNumber}`,
                            })
                          }
                        />
                        <ImageTile
                          label="Number Plate"
                          src={registration.plateCroppedDataUrl}
                          bgClass="bg-ink-primary"
                          onOpen={() =>
                            setPreviewImage({
                              src: registration.plateCroppedDataUrl,
                              title: `Number Plate — ${record.vehicleNumber}`,
                            })
                          }
                        />
                        <ImageTile
                          label="Driver Photo"
                          src={registration.driverPhotoDataUrl}
                          bgClass="bg-surface"
                          onOpen={() =>
                            setPreviewImage({
                              src: registration.driverPhotoDataUrl,
                              title: `Driver Photo — ${driverName}`,
                            })
                          }
                        />
                      </div>
                    )}

                    {/* Bay Status, Material Status & Times */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-label-sm uppercase text-primary font-semibold">Bay Status</span>
                        <StatusBadge variant={isBayIn ? 'teal' : 'info'} className="w-[86px] justify-center">
                          {record.bayStatus}
                        </StatusBadge>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-label-sm uppercase text-primary font-semibold">Material Status</span>
                        <StatusBadge
                          variant={record.productRejected ? 'error' : 'success'}
                          className="w-[86px] justify-center"
                        >
                          {record.productRejected ? 'Rejected' : 'Fine'}
                        </StatusBadge>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-body-sm">
                        <span className="text-ink-secondary">Bay In Time</span>
                        <span className="font-mono font-semibold text-ink-primary">
                          {formatDateTime(record.enteredAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-body-sm">
                        <span className="text-ink-secondary">Bay Out Time</span>
                        <span className="font-mono font-semibold text-ink-primary">
                          {record.bayOutAt ? formatDateTime(record.bayOutAt) : '—'}
                        </span>
                      </div>
                    </div>

                    {record.productRejected && (
                      <div className="p-3 border text-body-sm bg-[#DC2626] text-white border-[#DC2626]">
                        <div className="text-[10px] uppercase font-mono font-bold mb-0.5">Material Rejected</div>
                        <div className="font-semibold">
                          {record.rejectionReason || 'Material rejected at bay by operator'}
                        </div>
                      </div>
                    )}

                    {/* Vehicle Details */}
                    <div className="space-y-2">
                      <div className="text-label-sm uppercase text-primary font-semibold">Vehicle Details</div>
                      <dl className="space-y-2 text-body-sm">
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Vehicle Number</dt>
                          <dd className="font-mono text-mono-md font-semibold text-ink-primary">
                            {record.vehicleNumber}
                          </dd>
                        </div>
                        <Row label="Vehicle Type">{registration?.vehicleTypeLabel || record.vehicleTypeLabel}</Row>
                        <Row label="Operation">{record.operationType === 'loading' ? 'Loading' : 'Unloading'}</Row>
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Bay Type</dt>
                          <dd>
                            <StatusBadge variant={record.specialMicroWeighment ? 'purple' : 'neutral'}>
                              {record.specialMicroWeighment ? 'Special Micro' : 'Normal Bay'}
                            </StatusBadge>
                          </dd>
                        </div>
                        <Row label="Entry Method">{record.entryMethod === 'QR' ? 'QR Scan' : 'Vehicle Number'}</Row>
                        {record.manualOverrideReason && <Row label="Override Reason">{record.manualOverrideReason}</Row>}
                        <Row label="Bay Operator">{record.operatorName}</Row>
                      </dl>
                    </div>

                    {/* Driver Details */}
                    <div className="space-y-2">
                      <div className="text-label-sm uppercase text-primary font-semibold">Driver Details</div>
                      <dl className="space-y-2 text-body-sm">
                        <Row label="Driver Name">{driverName}</Row>
                        <Row label="Phone Number" mono>
                          {registration?.driverPhone || record.driverPhone}
                        </Row>
                        <Row label="Driving License" mono>
                          {registration?.driverLicense || record.driverLicense}
                        </Row>
                        <Row label="Local Driver">
                          {registration
                            ? registration.isLocalDriver ? 'Yes' : 'No'
                            : typeof record.isLocalDriver === 'boolean'
                              ? record.isLocalDriver ? 'Yes' : 'No'
                              : '—'}
                        </Row>
                      </dl>
                    </div>
                  </div>
                </section>

                {/* RIGHT CONTAINER (8 cols) — Invoice Details + Weighments */}
                <div className="lg:col-span-8 space-y-4">
                <section className="uws-card rounded-none overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setInvoicesOpen((v) => !v)}
                    aria-expanded={invoicesOpen}
                    className="w-full text-left bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <Icon name="receipt_long" size={19} />
                      <h2 className="font-display text-title-md font-bold">Invoice Details</h2>
                    </div>
                    <span className="flex items-center gap-2 font-mono text-mono-sm font-bold text-primary-tint">
                      {invoices.length > 1 ? `${invoices.length} INVOICE(S) · ${record.id}` : record.id}
                      <Icon name="expand_more" size={20} className={`text-primary-foreground transition-transform ${invoicesOpen ? 'rotate-180' : ''}`} />
                    </span>
                  </button>

                  {invoicesOpen && (
                  <div className="p-4 space-y-4">
                    {invoices.length === 0 ? (
                      <div className="py-8 text-center text-ink-secondary text-body-sm">
                        No invoice attached to this entry.
                      </div>
                    ) : (
                      invoices.map((inv, idx) => {
                        const insideLabel =
                          INSIDE_COMPANIES.find((c) => c.value === inv.insideCompany)?.label || inv.insideCompany;
                        return (
                          <div key={inv.id || idx} className="border border-border-subtle bg-surface">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedInvoices((prev) => ({ ...prev, [inv.id || idx]: !isInvoiceCollapsed(inv, idx) }))
                              }
                              aria-expanded={!isInvoiceCollapsed(inv, idx)}
                              className="w-full p-4 flex flex-wrap items-center justify-between gap-2 text-left hover:bg-surface-low transition-colors"
                            >
                              <div className="flex flex-wrap items-center gap-3">
                                <InvoiceRefBadges invoice={inv} />
                                {inv.materialName && (
                                  <span className="text-body-sm font-bold text-ink-primary">{inv.materialName}</span>
                                )}
                              </div>
                              <Icon
                                name="expand_more"
                                size={20}
                                className={`text-ink-secondary shrink-0 transition-transform ${
                                  isInvoiceCollapsed(inv, idx) ? '' : 'rotate-180'
                                }`}
                              />
                            </button>

                            {!isInvoiceCollapsed(inv, idx) && (
                            <div className="px-4 pb-4 pt-2 space-y-3 border-t border-border-subtle">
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
                                  <dd className="text-ink-primary font-medium mt-0.5">{insideLabel || '—'}</dd>
                                </div>
                                {inv.outsideCompany && (
                                  <div>
                                    <dt className="text-ink-secondary">Vendor Company</dt>
                                    <dd className="text-ink-primary font-medium mt-0.5">{inv.outsideCompany}</dd>
                                  </div>
                                )}
                                {inv.materialName && (
                                  <div>
                                    <dt className="text-ink-secondary">Material</dt>
                                    <dd className="text-ink-primary font-medium mt-0.5">{inv.materialName}</dd>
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
                                <div>
                                  <dt className="text-ink-secondary">Source</dt>
                                  <dd className="font-mono text-mono-sm text-primary dark:text-primary-tint font-semibold mt-0.5">
                                    {inv.isManualEdit ? 'Manual Override' : 'OCR Scanned'}
                                  </dd>
                                </div>
                              </dl>

                              {inv.isManualEdit && (
                                <div className="p-3 border border-border-subtle dark:border-[#334155] bg-surface-low dark:bg-[#1E293B] space-y-1.5 text-body-sm">
                                  <div className="text-label-sm uppercase text-primary dark:text-[#60A5FA] font-bold">
                                    OCR Scanned Invoice
                                  </div>
                                  {inv.ocrData?.poNumber && inv.ocrData.poNumber !== inv.poNumber && (
                                    <div>
                                      <span className="text-ink-secondary">Scanned PO Number: </span>
                                      <span className="font-mono text-ink-primary">{inv.ocrData.poNumber}</span>
                                    </div>
                                  )}
                                  {inv.ocrData?.invoiceNumber && inv.ocrData.invoiceNumber !== inv.invoiceNumber && (
                                    <div>
                                      <span className="text-ink-secondary">Scanned Invoice Number: </span>
                                      <span className="font-mono text-ink-primary">{inv.ocrData.invoiceNumber}</span>
                                    </div>
                                  )}
                                  {(inv.manualReason || inv.manualReasonCustom || inv.manualReasonCode) && (
                                    <div>
                                      <span className="text-ink-secondary">Override Reason: </span>
                                      <span className="font-medium text-ink-primary">
                                        {inv.manualReason ||
                                          (inv.manualReasonCode === 'other' ? inv.manualReasonCustom : inv.manualReasonCode)}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}

                              {inv.billImageDataUrl && (
                                <div className="pt-1">
                                  <div className="text-label-sm uppercase text-ink-secondary mb-1.5">Bill Image</div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewImage({
                                        src: inv.billImageDataUrl,
                                        title: `Bill Image — Invoice #${idx + 1}`,
                                      })
                                    }
                                    className="inline-block focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                                  >
                                    <img
                                      src={inv.billImageDataUrl}
                                      alt={`Bill ${idx + 1}`}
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
                  )}
                </section>

                {/* Weighments — same sections as the weighment record details */}
                {weighment ? (
                  <WeighmentSections record={weighment} setPreviewImage={setPreviewImage} />
                ) : (
                  <section className="uws-card rounded-none overflow-hidden">
                    <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-2">
                      <Icon name="scale" size={19} />
                      <h2 className="font-display text-title-md font-bold">Weighment Details</h2>
                    </header>
                    <div className="p-6 text-center text-body-sm text-ink-secondary">
                      {record.operationType === 'loading'
                        ? 'Loading — no weighment for this bay entry.'
                        : isBayIn
                          ? 'Weighment has not started yet for this bay entry.'
                          : 'No weighment recorded for this bay entry.'}
                    </div>
                  </section>
                )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />

      <ConfirmModal
        open={confirmAction === 'bayOut'}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => handleConfirm()}
        icon="logout"
        variant="primary"
        title="Confirm Bay Out?"
        description={record ? `Mark ${record.vehicleNumber} (${record.txnNumber}) as BAY OUT?` : ''}
        confirmLabel="Confirm Bay Out"
      />

      <RejectProductModal
        isOpen={confirmAction === 'reject'}
        vehicleNumber={record?.vehicleNumber}
        onClose={() => setConfirmAction(null)}
        onConfirm={(reason) => handleConfirm(reason)}
      />
    </div>
  );
}
