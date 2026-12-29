import React, { useState } from 'react';
import { formatDate, formatDateTime, formatTime } from '../../utils/dateFormat';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { RejectAllocationModal } from '../../components/bay-allocator/RejectAllocationModal';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { BayAllotmentDrawer } from '../../drawers/bay-allocator/BayAllotmentDrawer';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { INSIDE_COMPANIES } from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { BAY_ALLOCATOR_NAV } from './bayAllocatorNav';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import {
  BAY_ALLOCATOR_STATUS_PILLS,
  getAllocationHistory,
  getAllottedId,
  getBayAllocatorStatus,
  getEntryTime,
} from './bayAllocatorHelpers';
import { formatQuantityKg } from '../../utils/quantity';
import { ADMIN_NAV } from '../admin/adminNav';

export function BayAllocatorDetailPage({ session, admin = false }) {
  const listBase = admin ? '/admin/bay-allocator/vehicle-listing' : '/bay-allocator/vehicle-listing';
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const [previewImage, setPreviewImage] = useState(null);
  const [allotDrawerOpen, setAllotDrawerOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const record = vehicleRegistrationService.getById(id);
  const queryEntry = Number(searchParams.get('entry'));
  const invoiceIndex = Number.isFinite(location.state?.invoiceIndex)
    ? location.state.invoiceIndex
    : Number.isFinite(queryEntry) && queryEntry >= 0
      ? queryEntry
      : 0;

  const invoices = record?.invoices || [];
  const activeInvoice = invoices[invoiceIndex] || invoices[0] || null;
  const allocatorStatus = getBayAllocatorStatus(record, invoiceIndex);
  const allottedId = getAllottedId(record, invoiceIndex, allocatorStatus);
  const entryTime = getEntryTime(record, activeInvoice);
  const allocationHistory = getAllocationHistory(record, invoiceIndex);
  const canAllotOrUpdate = !admin && (
    allocatorStatus === 'AWAITING ALLOTMENT' ||
    allocatorStatus === 'SLOT OVERDUE' ||
    allocatorStatus === 'ALLOTTED' ||
    allocatorStatus === 'REALLOTTED');
  const statusPillClass =
    BAY_ALLOCATOR_STATUS_PILLS[allocatorStatus] || 'bg-surface-low text-ink-primary border-border-subtle';

  return (
    <div key={refreshTick} className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={admin ? ADMIN_NAV : BAY_ALLOCATOR_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            {/* Top Bar */}
            <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                >
                  <Icon name="arrow_back" size={17} />
                  Back
                </button>
                {record && (
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      {allottedId !== '—' && (
                        <>
                          <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                            {allottedId}
                          </span>
                          <span className="text-ink-secondary">·</span>
                        </>
                      )}
                      <span className="font-mono text-mono-md font-bold text-ink-primary">
                        {record.txnNumber}
                      </span>
                    </div>
                    <div className="font-mono text-mono-sm text-ink-secondary">
                      {formatDate(record.registeredDate)} · Entry {formatTime(entryTime)} · {record.plantName}
                    </div>
                  </div>
                )}
              </div>

              {record && (
                <div className="flex flex-wrap items-center gap-2">
                  {canAllotOrUpdate && (
                    <>
                      <button
                        type="button"
                        onClick={() => setAllotDrawerOpen(true)}
                        className="uws-btn-primary rounded-none h-9 px-3 text-body-sm"
                      >
                        <Icon
                          name={
                            allocatorStatus === 'ALLOTTED' || allocatorStatus === 'REALLOTTED'
                              ? 'edit_calendar'
                              : 'event_available'
                          }
                          size={17}
                        />
                        {allocatorStatus === 'SLOT OVERDUE'
                          ? 'Re-allot Time & Bay'
                          : allocatorStatus === 'ALLOTTED' || allocatorStatus === 'REALLOTTED'
                            ? 'Update Allocation'
                            : 'Allot Bay & Time'}
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/bay-allocator/calendar?vehicleId=${record.id}`)}
                        className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                      >
                        <Icon name="calendar_month" size={17} />
                        {allocatorStatus === 'SLOT OVERDUE'
                          ? 'Re-allot via Calendar'
                          : allocatorStatus === 'ALLOTTED' || allocatorStatus === 'REALLOTTED'
                            ? 'Update via Calendar'
                            : 'Allot via Calendar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectModalOpen(true)}
                        className="h-9 px-3 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Icon name="cancel" size={17} />
                        Reject Allocation
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `${listBase}?search=${encodeURIComponent(record.txnNumber)}`,
                        { state: { initialSearch: record.txnNumber } }
                      )
                    }
                    className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                  >
                    <Icon name="list_alt" size={17} />
                    Show All Entries
                  </button>
                </div>
              )}
            </div>

            {record && allocatorStatus === 'AWAITING ALLOTMENT' && record.slaStatus === 'breached' && (
              <div className="p-3.5 bg-[#DC2626] text-white border border-[#991B1B] flex items-center gap-2.5 text-body-sm font-semibold">
                <Icon name="report" size={20} filled className="text-white shrink-0" />
                <span>SLA BREACHED — Exceeded bay allotment window.</span>
              </div>
            )}

            {record && allocatorStatus === 'AWAITING ALLOTMENT' && record.slaStatus === 'warning' && (
              <div className="p-3.5 bg-[#EAB308] text-white border border-[#CA8A04] flex items-center gap-2.5 text-body-sm font-semibold">
                <Icon name="warning" size={20} filled className="text-white shrink-0" />
                <span>SLA WARNING — Approaching bay allotment cutoff.</span>
              </div>
            )}

            {record && allocatorStatus === 'REJECTED' && (
              <div className="p-3.5 bg-[#DC2626] text-white border border-[#991B1B] flex items-center gap-2.5 text-body-sm font-semibold">
                <Icon name="cancel" size={20} filled className="text-white shrink-0" />
                <span>
                  REJECTED — {record.rejectionReason || 'Rejected by Bay Allocator'}
                </span>
              </div>
            )}

            {!record ? (
              <div className="uws-card rounded-none p-8 text-center text-ink-secondary">
                Vehicle record not found.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                {/* LEFT CONTAINER */}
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

                  <div className="p-4 space-y-5">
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

                    {/* Vehicle Status & Entry Time */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-label-sm uppercase text-primary font-semibold">
                          Allotment Status
                        </span>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-none border font-mono text-mono-sm font-semibold uppercase ${statusPillClass}`}
                        >
                          {allocatorStatus}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-3 text-body-sm">
                        <span className="text-ink-secondary">Vehicle Entry Time</span>
                        <span className="font-mono font-semibold text-ink-primary">{formatTime(entryTime)}</span>
                      </div>
                    </div>

                    {/* Bay Allotment Details (when allotted/reallotted) */}
                    {record.allotment && (
                      <div className="p-3 border border-primary/25 bg-secondary-container/40 space-y-1.5 text-body-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-label-sm uppercase text-primary font-bold">
                            Bay Allotment
                          </span>
                          {allocatorStatus === 'REALLOTTED' && (
                            <span className="uws-pill bg-[#7C3AED] text-white">
                              Reallotted
                            </span>
                          )}
                        </div>
                        {allottedId !== '—' && (
                          <div className="flex items-center justify-between">
                            <span className="text-ink-secondary">Allotted ID</span>
                            <span className="font-mono font-semibold text-ink-primary">
                              {allottedId}
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between">
                          <span className="text-ink-secondary">Allotted Bay</span>
                          <span className="font-mono font-semibold text-ink-primary">
                            {record.allotment.bayName}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-ink-secondary">Slot Date & Time</span>
                          <span className="font-mono font-semibold text-ink-primary">
                            {formatDateTime(record.allotment.date, record.allotment.time)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-ink-secondary">Special Micro-Weighment</span>
                          <span className="font-mono font-semibold text-ink-primary">
                            {record.allotment.specialWeighment ? 'Yes' : 'No'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Vehicle Details */}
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

                        {record.ocrPlateNumber && record.ocrPlateNumber !== record.vehicleNumber ? (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">OCR Scanned</dt>
                              <dd className="font-mono text-mono-sm text-ink-secondary">
                                {record.ocrPlateNumber}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">Change Reason</dt>
                              <dd className="text-ink-primary text-right">{record.manualReason}</dd>
                            </div>
                          </>
                        ) : (
                          <div className="flex items-center justify-between gap-3">
                            <dt className="text-ink-secondary">Source</dt>
                            <dd className="font-mono text-mono-sm text-primary font-semibold">
                              OCR Scanned
                            </dd>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Vehicle Type</dt>
                          <dd className="text-ink-primary font-medium">
                            {record.vehicleTypeLabel || record.vehicleType}
                          </dd>
                        </div>

                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Reason</dt>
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
                      </dl>
                    </div>

                    {/* Timings */}
                    {(record.firstScanTime ||
                      record.firstWeightTime ||
                      record.entryTime ||
                      record.exitTime) && (
                      <div className="space-y-2">
                        <div className="text-label-sm uppercase text-primary font-semibold">
                          Timings
                        </div>
                        <dl className="space-y-2 text-body-sm">
                          {record.firstScanTime && (
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">First Scan Time</dt>
                              <dd className="font-mono text-ink-primary">{formatTime(record.firstScanTime)}</dd>
                            </div>
                          )}
                          {record.firstWeightTime && (
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">Initial Weight Time</dt>
                              <dd className="font-mono text-ink-primary">
                                {record.firstWeightTime}
                              </dd>
                            </div>
                          )}
                          {record.entryTime && (
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">First Entry Time</dt>
                              <dd className="font-mono text-ink-primary">{formatTime(record.entryTime)}</dd>
                            </div>
                          )}
                          {record.exitTime && (
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-ink-secondary">Final Exit Time</dt>
                              <dd className="font-mono text-ink-primary">{formatTime(record.exitTime)}</dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    )}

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

                {/* RIGHT COLUMN: Two Separate Accordion Containers (Invoice Details & Allocation History) */}
                <div className="lg:col-span-8 space-y-4">
                  {/* Container 1: Invoice Details Accordion */}
                  <section className="uws-card rounded-none overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setInvoiceOpen((v) => !v)}
                      aria-expanded={invoiceOpen}
                      className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#164A8E] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Icon name="receipt_long" size={19} />
                        <h2 className="font-display text-title-md font-bold">Invoice Details</h2>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                          {allottedId !== '—' ? allottedId : record.txnNumber}
                        </span>
                        <Icon
                          name="expand_more"
                          size={20}
                          className={`transition-transform duration-state ease-state ${
                            invoiceOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {invoiceOpen && (
                      <div className="p-4 space-y-3">
                        {!activeInvoice ? (
                          <div className="p-4 text-body-sm text-ink-secondary">
                            No invoice details recorded.
                          </div>
                        ) : (
                          (() => {
                            const inv = activeInvoice;
                            const insideLabel =
                              INSIDE_COMPANIES.find((c) => c.value === inv.insideCompany)?.label ||
                              inv.insideCompany;

                            return (
                              <div className="border border-border-subtle bg-surface">
                                <div className="p-3.5 flex flex-wrap items-center gap-3 border-b border-border-subtle">
                                  <span className="font-mono text-mono-md font-bold text-primary">
                                    INVOICE #{invoiceIndex + 1}
                                  </span>
                                  <InvoiceRefBadges invoice={inv} />
                                  {inv.materialName && (
                                    <span className="text-body-sm font-bold text-ink-primary">
                                      {inv.materialName}
                                    </span>
                                  )}
                                </div>

                                <div className="p-4 space-y-3">
                                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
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
                                  </dl>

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
                                            title: `Bill Image — Invoice #${invoiceIndex + 1}`,
                                          })
                                        }
                                        className="inline-block focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                                      >
                                        <img
                                          src={inv.billImageDataUrl}
                                          alt={`Bill ${invoiceIndex + 1}`}
                                          className="max-h-40 border border-border-subtle bg-surface-bright object-contain"
                                        />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()
                        )}
                      </div>
                    )}
                  </section>

                  {/* Container 2: Allocation History Accordion */}
                  <section className="uws-card rounded-none overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setHistoryOpen((v) => !v)}
                      aria-expanded={historyOpen}
                      className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-[#164A8E] transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Icon name="history" size={19} />
                        <h2 className="font-display text-title-md font-bold">Allocation History</h2>
                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white/20 text-white">
                          {allocationHistory.length}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                          {allottedId !== '—' ? allottedId : record.txnNumber}
                        </span>
                        <Icon
                          name="expand_more"
                          size={20}
                          className={`transition-transform duration-state ease-state ${
                            historyOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </div>
                    </button>

                    {historyOpen && (
                      <div className="p-4 space-y-3">
                        {allocationHistory.length === 0 ? (
                          <div className="p-6 text-center border border-border-subtle bg-surface text-body-sm text-ink-secondary">
                            No bay allocation has been recorded yet for this entry.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {allocationHistory.map((item, idx) => {
                              const pillCls =
                                BAY_ALLOCATOR_STATUS_PILLS[item.status] ||
                                'bg-[#475569] text-white border-[#475569]';
                              const formattedAt = item.timestamp
                                ? formatDateTime(item.timestamp)
                                : '—';
                              return (
                                <div
                                  key={item.id || idx}
                                  className="p-3.5 border border-border-subtle bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span
                                        className={`uws-pill inline-flex items-center border font-mono ${pillCls}`}
                                      >
                                        {item.status}
                                      </span>
                                      <span className="font-semibold text-body-sm text-ink-primary">
                                        {item.action}
                                      </span>
                                      {item.specialWeighment && (
                                        <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-secondary-container text-primary border border-primary/20">
                                          MICRO-WEIGHMENT
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-body-sm text-ink-primary font-mono">
                                      {item.bayName || item.bayId} · Slot: {formatDateTime(item.date, item.time)}
                                    </div>
                                    {item.note && (
                                      <div className="text-[12px] text-ink-secondary">
                                        {item.note}
                                      </div>
                                    )}
                                  </div>
                                  <div className="text-left sm:text-right shrink-0">
                                    <div className="font-mono text-[11.5px] text-ink-primary font-medium">
                                      {formattedAt}
                                    </div>
                                    <div className="text-[11px] text-ink-secondary">
                                      By {item.actor || 'Bay Allocator'}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
      <BayAllotmentDrawer
        isOpen={allotDrawerOpen}
        record={record}
        session={session}
        onClose={() => setAllotDrawerOpen(false)}
        onAllotted={() => setRefreshTick((t) => t + 1)}
      />

      <RejectAllocationModal
        open={rejectModalOpen}
        vehicleNumber={record?.vehicleNumber}
        allottedId={allottedId}
        onClose={() => setRejectModalOpen(false)}
        onConfirm={(reason) => {
          if (!record) return;
          vehicleRegistrationService.rejectVehicle(record.id, reason, session);
          showToast({
            variant: 'error',
            title: 'Vehicle Rejected',
            message: `${record.vehicleNumber} (${allottedId}) marked as REJECTED.`,
          });
          setRejectModalOpen(false);
          setRefreshTick((t) => t + 1);
        }}
      />
    </div>
  );
}
