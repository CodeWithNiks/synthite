import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../../../components/common/Icon';
import { Navbar } from '../../../components/common/Navbar';
import { StatusBadge } from '../../../components/common/StatusBadge';
import { masterRecordsService } from '../../../services/masterRecordsService';
import {
  DRIVERS_PATH,
  DetailRow,
  SectionCard,
  VEHICLES_PATH,
  VisitHistoryTable,
  formatDate,
} from './masterRecordsShared';

export function DriverRecordDetailPage({ session }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const driver = useMemo(() => masterRecordsService.getDriverById(id), [id]);

  // Vehicles this driver came with, newest first, with how often they came together.
  const vehicles = useMemo(() => {
    if (!driver) return [];
    return driver.vehicleIds
      .map((vid) => {
        const v = masterRecordsService.getVehicleById(vid);
        const together = driver.visits.filter((x) => x.vehicleId === vid);
        return v ? { ...v, together: together.length, lastTogether: together[0]?.date } : null;
      })
      .filter(Boolean)
      .sort((a, b) => String(b.lastTogether).localeCompare(String(a.lastTogether)));
  }, [driver]);

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />
      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content mx-auto space-y-4">
          <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(DRIVERS_PATH)}
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
              >
                <Icon name="arrow_back" size={17} />
                Back
              </button>
              {driver && (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-title-md font-bold text-ink-primary">{driver.name}</span>
                    <span className="text-ink-secondary">·</span>
                    <span className="font-mono text-mono-sm font-semibold text-primary dark:text-primary-tint">{driver.id}</span>
                  </div>
                  <div className="font-mono text-mono-sm text-ink-secondary">
                    Last visit {formatDate(driver.lastVisitDate)} · {driver.visitCount} visits · {driver.vehicleCount} vehicle(s)
                  </div>
                </div>
              )}
            </div>
          </div>

          {!driver ? (
            <div className="uws-card rounded-none p-8 text-center text-ink-secondary">Driver record not found.</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
                <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-2">
                  <Icon name="badge" size={19} />
                  <h2 className="font-display text-title-md font-bold">Driver Details</h2>
                </header>
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-4">
                    <img src={driver.photo} alt={driver.name} className="w-24 h-24 object-cover border border-border-subtle" />
                    <div className="min-w-0 space-y-1.5">
                      <div className="font-display text-title-md font-bold text-ink-primary">{driver.name}</div>
                      <StatusBadge variant={driver.isLocalDriver ? 'teal' : 'purple'}>
                        {driver.isLocalDriver ? 'Local Driver' : 'Outstation Driver'}
                      </StatusBadge>
                    </div>
                  </div>
                  <dl>
                    <DetailRow label="Phone"><span className="font-mono">{driver.phone || '—'}</span></DetailRow>
                    <DetailRow label="Licence No"><span className="font-mono">{driver.license || '—'}</span></DetailRow>
                    <DetailRow label="City">{driver.city || '—'}</DetailRow>
                    <DetailRow label="First Visit">{formatDate(driver.firstVisitDate)}</DetailRow>
                    <DetailRow label="Last Visit">{formatDate(driver.lastVisitDate)}</DetailRow>
                    <DetailRow label="Total Visits"><strong>{driver.visitCount}</strong></DetailRow>
                    <DetailRow label="Vehicles Driven"><strong>{driver.vehicleCount}</strong></DetailRow>
                  </dl>
                </div>
              </section>

              <div className="lg:col-span-8 space-y-4">
                <SectionCard
                  icon={<Icon name="local_shipping" size={19} />}
                  title="Vehicles Driven"
                  count={`${vehicles.length} VEHICLE(S)`}
                >
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {vehicles.map((v) => (
                      <Link
                        key={v.id}
                        to={`${VEHICLES_PATH}/${v.id}`}
                        className="flex gap-3 p-2.5 border border-border-subtle bg-surface hover:bg-surface-low transition-colors"
                      >
                        <img src={v.photo} alt={v.plate} className="w-28 h-16 object-cover shrink-0 border border-border-subtle" />
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-primary dark:text-primary-tint">{v.plate}</div>
                          <div className="text-[12px] text-ink-secondary truncate">{v.type} · {v.transporter}</div>
                          <div className="text-[12px] text-ink-primary mt-0.5">
                            {v.together} visit{v.together > 1 ? 's' : ''} together · last {formatDate(v.lastTogether)}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<Icon name="receipt_long" size={19} />}
                  title="Visit History"
                  count={`${driver.visitCount} VISIT(S)`}
                >
                  <VisitHistoryTable visits={driver.visits} show="vehicle" />
                </SectionCard>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
