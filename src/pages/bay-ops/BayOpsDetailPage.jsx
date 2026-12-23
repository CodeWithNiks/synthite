import React from 'react';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { bayOpsHistoryService } from '../../services/bayOpsHistoryService';
import { BAY_OPS_NAV } from './bayOpsNav';

export function BayOpsDetailPage({ session }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const record = bayOpsHistoryService.getById(id);

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={BAY_OPS_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-4xl mx-auto space-y-4">
            <div className="uws-card rounded-none p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/bay-operator/records')}
                  className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                >
                  <Icon name="arrow_back" size={17} />
                  Back
                </button>
                {record && (
                  <div>
                    <div className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                      {record.id} · {record.txnNumber}
                    </div>
                    <div className="font-mono text-mono-sm text-ink-secondary">
                      {record.bayId} · {formatDateTime(record.enteredAt)}
                    </div>
                  </div>
                )}
              </div>

              {record && (
                <StatusBadge
                  label={record.bayStatus}
                  variant={
                    record.bayStatus === 'COMPLETED'
                      ? 'success'
                      : record.bayStatus === 'BAY IN'
                        ? 'teal'
                        : 'error'
                  }
                />
              )}
            </div>

            {!record ? (
              <div className="uws-card rounded-none p-8 text-center text-ink-secondary">
                Bay entry record not found.
              </div>
            ) : (
              <section className="uws-card rounded-none p-5 space-y-4">
                <h2 className="font-display text-title-md font-bold text-ink-primary border-b border-border-subtle pb-2.5">
                  Bay Entry Details
                </h2>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">
                  <div>
                    <dt className="text-ink-secondary">Vehicle Number</dt>
                    <dd className="font-mono font-bold text-ink-primary mt-0.5">{record.vehicleNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Vehicle Type</dt>
                    <dd className="text-ink-primary font-medium mt-0.5">{record.vehicleTypeLabel}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Assigned Bay</dt>
                    <dd className="font-mono font-semibold text-ink-primary mt-0.5">
                      {record.bayName || record.bayId}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Special Microweighment</dt>
                    <dd className="font-semibold text-ink-primary mt-0.5">
                      {record.specialMicroWeighment ? 'Yes' : 'No'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Operation</dt>
                    <dd className="capitalize font-medium text-ink-primary mt-0.5">{record.operationType}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Entry Method</dt>
                    <dd className="font-mono text-ink-primary mt-0.5">
                      {record.entryMethod === 'QR' ? 'QR Scan' : 'Vehicle Number'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Invoice Number</dt>
                    <dd className="font-mono font-semibold text-ink-primary mt-0.5">{record.poNumber || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Material</dt>
                    <dd className="text-ink-primary font-medium mt-0.5">{record.materialName || '—'}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Driver</dt>
                    <dd className="text-ink-primary font-medium mt-0.5">
                      {record.driverName} ({record.driverPhone})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-secondary">Operator</dt>
                    <dd className="text-ink-primary font-medium mt-0.5">{record.operatorName}</dd>
                  </div>
                  {record.rejectionReason && (
                    <div className="sm:col-span-2 p-3 border bg-[#DC2626] text-white border-[#DC2626]">
                      <div className="text-[11px] uppercase font-bold">Rejection Reason</div>
                      <div className="font-semibold mt-0.5">{record.rejectionReason}</div>
                    </div>
                  )}
                </dl>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
