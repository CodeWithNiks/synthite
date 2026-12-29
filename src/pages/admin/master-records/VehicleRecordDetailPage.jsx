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

export function VehicleRecordDetailPage({ session }) {
  const navigate = useNavigate();
  const { id } = useParams();
  const vehicle = useMemo(() => masterRecordsService.getVehicleById(id), [id]);

  // Drivers who came with this vehicle, newest first, with how often they came together.
  const drivers = useMemo(() => {
    if (!vehicle) return [];
    return vehicle.driverIds
      .map((did) => {
        const d = masterRecordsService.getDriverById(did);
        const together = vehicle.visits.filter((x) => x.driverId === did);
        return d ? { ...d, together: together.length, lastTogether: together[0]?.date } : null;
      })
      .filter(Boolean)
      .sort((a, b) => String(b.lastTogether).localeCompare(String(a.lastTogether)));
  }, [vehicle]);

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />
      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content mx-auto space-y-4">
          <div className="uws-card rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(VEHICLES_PATH)}
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
              >
                <Icon name="arrow_back" size={17} />
                Back
              </button>
              {vehicle && (
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">{vehicle.plate}</span>
                    <span className="text-ink-secondary">·</span>
                    <span className="font-mono text-mono-sm font-semibold text-ink-primary">{vehicle.type}</span>
                  </div>
                  <div className="font-mono text-mono-sm text-ink-secondary">
                    Last visit {formatDate(vehicle.lastVisitDate)} · {vehicle.visitCount} visits · {vehicle.driverCount} driver(s)
                  </div>
                </div>
              )}
            </div>
          </div>

          {!vehicle ? (
            <div className="uws-card rounded-none p-8 text-center text-ink-secondary">Vehicle record not found.</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
                <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-2">
                  <Icon name="local_shipping" size={19} />
                  <h2 className="font-display text-title-md font-bold">Vehicle Details</h2>
                </header>
                <div className="p-4 space-y-4">
                  <img src={vehicle.photo} alt={vehicle.plate} className="w-full aspect-[16/9] object-cover border border-border-subtle" />
                  <dl>
                    <DetailRow label="Vehicle No">
                      <span className="uws-pill bg-[#FACC15] text-[#0F172A] font-mono">{vehicle.plate}</span>
                    </DetailRow>
                    <DetailRow label="Vehicle Type">{vehicle.type}</DetailRow>
                    <DetailRow label="Transporter">{vehicle.transporter || '—'}</DetailRow>
                    <DetailRow label="Model Year">{vehicle.year || '—'}</DetailRow>
                    <DetailRow label="First Visit">{formatDate(vehicle.firstVisitDate)}</DetailRow>
                    <DetailRow label="Last Visit">{formatDate(vehicle.lastVisitDate)}</DetailRow>
                    <DetailRow label="Total Visits"><strong>{vehicle.visitCount}</strong></DetailRow>
                    <DetailRow label="Drivers"><strong>{vehicle.driverCount}</strong></DetailRow>
                  </dl>
                </div>
              </section>

              <div className="lg:col-span-8 space-y-4">
                <SectionCard
                  icon={<Icon name="groups" size={19} />}
                  title="Drivers"
                  count={`${drivers.length} DRIVER(S)`}
                >
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {drivers.map((d) => (
                      <Link
                        key={d.id}
                        to={`${DRIVERS_PATH}/${d.id}`}
                        className="flex gap-3 p-2.5 border border-border-subtle bg-surface hover:bg-surface-low transition-colors"
                      >
                        <img src={d.photo} alt={d.name} className="w-16 h-16 object-cover shrink-0 border border-border-subtle" />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-primary dark:text-primary-tint truncate">{d.name}</span>
                          </div>
                          <div className="font-mono text-[12px] text-ink-secondary truncate">{d.phone} · {d.license}</div>
                          <div className="flex items-center gap-2">
                            <StatusBadge variant={d.isLocalDriver ? 'teal' : 'purple'}>
                              {d.isLocalDriver ? 'Local' : 'Outstation'}
                            </StatusBadge>
                            <span className="text-[12px] text-ink-primary">
                              {d.together} visit{d.together > 1 ? 's' : ''} · last {formatDate(d.lastTogether)}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </SectionCard>

                <SectionCard
                  icon={<Icon name="receipt_long" size={19} />}
                  title="Visit History"
                  count={`${vehicle.visitCount} VISIT(S)`}
                >
                  <VisitHistoryTable visits={vehicle.visits} show="driver" />
                </SectionCard>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
