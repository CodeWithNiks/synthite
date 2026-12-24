import React, { useEffect, useState } from 'react';
import { formatDate } from '../../utils/dateFormat';
import { BaseDrawer } from '../common/BaseDrawer';
import { StatusBadge } from '../../components/common/StatusBadge';
import { INSIDE_COMPANIES } from '../../models/vehicleRegistrationModel';
import { InvoiceRefBadges } from '../../components/common/PoNumberBadge';
import { formatQuantityKg } from '../../utils/quantity';

export function VehicleDetailsDrawer({ record: activeRecord, onClose }) {
  // Keep the last record so the drawer content stays visible while it slides out.
  const [lastRecord, setLastRecord] = useState(activeRecord);
  useEffect(() => {
    if (activeRecord) setLastRecord(activeRecord);
  }, [activeRecord]);
  const record = activeRecord || lastRecord;

  return (
    <BaseDrawer
      isOpen={Boolean(activeRecord)}
      onClose={onClose}
      icon="local_shipping"
      title={record?.vehicleNumber || 'Vehicle Details'}
      subtitle={record ? `${record.txnNumber} · ${formatDate(record.registeredDate)}` : undefined}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
        >
          Close
        </button>
      }
    >
      {record && (
        <>
          {/* Vehicle Section */}
          <section className="uws-card rounded-none p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-border-subtle pb-2">
              <h3 className="text-title-md text-ink-primary">Vehicle Details</h3>
              <StatusBadge variant="info" mono>
                {record.status}
              </StatusBadge>
            </div>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-body-sm">
              <dt className="text-ink-secondary">Vehicle Number</dt>
              <dd className="font-mono text-ink-primary font-semibold">{record.vehicleNumber}</dd>

              {record.isManualEdit && record.ocrPlateNumber && (
                <>
                  <dt className="text-ink-secondary">OCR Scanned</dt>
                  <dd className="font-mono text-ink-secondary">{record.ocrPlateNumber}</dd>
                  <dt className="text-ink-secondary">Manual Reason</dt>
                  <dd className="text-ink-primary">{record.manualReason}</dd>
                </>
              )}

              <dt className="text-ink-secondary">Vehicle Type</dt>
              <dd className="text-ink-primary">{record.vehicleTypeLabel || record.vehicleType}</dd>

              <dt className="text-ink-secondary">Entry Reason</dt>
              <dd className="capitalize text-ink-primary">{record.entryReason}</dd>

              <dt className="text-ink-secondary">Transaction Type</dt>
              <dd className="capitalize text-ink-primary">{record.transactionType.replace('_', ' ')}</dd>

              <dt className="text-ink-secondary">Plant</dt>
              <dd className="text-ink-primary">{record.plantName}</dd>
            </dl>
          </section>

          {/* Driver Section */}
          <section className="uws-card rounded-none p-4 space-y-3">
            <h3 className="text-title-md text-ink-primary border-b border-border-subtle pb-2">
              Driver Details
            </h3>
            <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-body-sm">
              <dt className="text-ink-secondary">Name</dt>
              <dd className="text-ink-primary font-medium">{record.driverName}</dd>

              <dt className="text-ink-secondary">Phone</dt>
              <dd className="font-mono text-ink-primary">{record.driverPhone}</dd>

              <dt className="text-ink-secondary">License</dt>
              <dd className="font-mono text-ink-primary">{record.driverLicense}</dd>

              <dt className="text-ink-secondary">Local Driver</dt>
              <dd className="text-ink-primary">{record.isLocalDriver ? 'Yes' : 'No'}</dd>
            </dl>
          </section>

          {/* Invoices Section */}
          <section className="uws-card rounded-none p-4 space-y-3">
            <h3 className="text-title-md text-ink-primary border-b border-border-subtle pb-2">
              Invoices ({(record.invoices || []).length})
            </h3>
            <div className="space-y-3">
              {(record.invoices || []).map((inv, idx) => {
                const insideLabel =
                  INSIDE_COMPANIES.find((c) => c.value === inv.insideCompany)?.label ||
                  inv.insideCompany;

                return (
                  <div
                    key={inv.id || idx}
                    className="p-3 border border-border-subtle bg-surface space-y-1.5 text-body-sm"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-mono-sm font-semibold text-primary">
                        INVOICE #{idx + 1}
                      </span>
                      <InvoiceRefBadges invoice={inv} />
                    </div>
                    <div>
                      <span className="text-ink-secondary">Serving Company: </span>
                      <span className="text-ink-primary">{insideLabel}</span>
                    </div>
                    {inv.outsideCompany && (
                      <div>
                        <span className="text-ink-secondary">Vendor Company: </span>
                        <span className="text-ink-primary">{inv.outsideCompany}</span>
                      </div>
                    )}
                    {inv.materialName && (
                      <div>
                        <span className="text-ink-secondary">Material: </span>
                        <span className="text-ink-primary">
                          {inv.materialName} ({formatQuantityKg(inv.quantity, inv.unit)})
                        </span>
                      </div>
                    )}
                    {inv.comment && (
                      <div>
                        <span className="text-ink-secondary">Comment: </span>
                        <span className="text-ink-primary">{inv.comment}</span>
                      </div>
                    )}
                    {inv.billImageDataUrl && (
                      <img
                        src={inv.billImageDataUrl}
                        alt={`Bill ${idx + 1}`}
                        className="mt-2 max-h-36 border border-border-subtle object-contain bg-surface-bright"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </BaseDrawer>
  );
}
