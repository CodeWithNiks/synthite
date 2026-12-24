import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { InvoiceNumberBadge, PoNumberBadge } from '../../components/common/PoNumberBadge';

const QR_SCAN_INTERVAL_SEC = 20;

export function BayOperatorTerminalPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [scanSeconds, setScanSeconds] = useState(QR_SCAN_INTERVAL_SEC);
  const [foundRecord, setFoundRecord] = useState(null);

  const vehicles = useMemo(
    () => vehicleRegistrationService.getAll(session?.plantId),
    [session?.plantId]
  );

  // Pick a demo vehicle (preferring special micro-weighment unloading, then any eligible vehicle)
  const pickNextQrVehicle = () => {
    const specialPool = vehicles.filter(
      (v) => v.entryReason !== 'loading' && v.allotment?.specialWeighment
    );
    const pool = specialPool.length > 0 ? specialPool : vehicles;
    if (pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  // Automatic 20-second QR scan countdown
  useEffect(() => {
    if (foundRecord) return undefined;
    setScanSeconds(QR_SCAN_INTERVAL_SEC);
    const timer = setInterval(() => {
      setScanSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          const picked = pickNextQrVehicle();
          if (picked) {
            setFoundRecord(picked);
          } else {
            return QR_SCAN_INTERVAL_SEC;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundRecord, vehicles]);

  const startMonitoringForRecord = (rec) => {
    if (!rec) return;
    const nowTime = new Date().toTimeString().slice(0, 5);
    const all = vehicleRegistrationService.getAll();
    const updated = all.map((item) => {
      if (item.id !== rec.id) return item;
      return {
        ...item,
        status: 'BAY IN',
        bayInTime: nowTime,
      };
    });
    localStorage.setItem('synthite_uws_vehicle_registrations_v37', JSON.stringify(updated));

    const isLoading = rec.entryReason === 'loading';
    showToast({
      variant: 'success',
      title: 'New QR Found',
      message: `${rec.vehicleNumber} (${rec.txnNumber}) — starting monitoring.`,
    });

    navigate('/microweighment-operator/monitoring', {
      state: {
        record: rec,
        recordId: rec.id,
        operationType: isLoading ? 'loading' : 'unloading',
        autoFound: true,
      },
    });
  };

  // Brief handoff once a new QR is found, then automatically open Monitoring
  useEffect(() => {
    if (!foundRecord) return undefined;
    const handoff = setTimeout(() => {
      startMonitoringForRecord(foundRecord);
    }, 1800);
    return () => clearTimeout(handoff);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundRecord]);

  const currentInvoice = foundRecord?.invoices?.[0] || null;

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6 flex flex-col">
        <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col gap-4">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to="/microweighment-operator/home"
                className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="arrow_back" size={16} />
                Back
              </Link>
              <Icon
                name="qr_code_scanner"
                size={20}
                className="text-primary dark:text-primary-tint shrink-0"
              />
              <h1 className="font-display text-title-lg sm:text-headline-md text-ink-primary">
                Microweighment QR Scanner
              </h1>
              <span className="uws-pill bg-primary text-primary-foreground font-mono">
                {session?.terminalId || 'KAD-01-BAYOP01'}
              </span>
            </div>

          </div>

          {/* Automatic Camera QR Scanner Card */}
          <section className="flex-1 uws-card rounded-none overflow-hidden flex flex-col">
            <header className="bg-primary text-primary-foreground px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Icon name="videocam" size={19} />
                <h2 className="font-display text-title-md font-bold">
                  Bay QR Camera — Live Auto Scanner
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {!foundRecord ? (
                  <span className="uws-pill bg-[#DC2626] text-white font-mono inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    AUTO-SCANNING ({scanSeconds}S)
                  </span>
                ) : (
                  <span className="uws-pill bg-[#16A34A] text-white font-mono inline-flex items-center gap-1.5">
                    <Icon name="check_circle" size={14} />
                    NEW FOUND
                  </span>
                )}
              </div>
            </header>

            <div className="flex-1 p-5 flex flex-col items-center justify-center gap-5 bg-[#0B1220] text-white">
              {!foundRecord ? (
                <>
                  <div className="relative w-56 h-56 border-2 border-[#14B8A6] bg-[#0F172A] flex items-center justify-center">
                    <Icon name="qr_code_2" size={96} className="text-[#14B8A6]/80" />
                    <div className="absolute inset-x-2 top-1/2 h-0.5 bg-[#14B8A6] animate-pulse" />
                  </div>
                  <div className="text-center space-y-1.5">
                    <div className="font-display text-title-lg font-bold text-white">
                      Scanning Bay QR Camera...
                    </div>
                    <div className="text-body-sm text-[#94A3B8]">
                      Automatically detecting incoming QR slip (next match in{' '}
                      <strong className="font-mono text-[#FACC15]">{scanSeconds} sec</strong>)
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-full max-w-lg bg-[#0F172A] border border-[#16A34A] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 border-b border-[#1E293B] pb-3">
                    <div className="flex items-center gap-2 text-[#4ADE80] font-bold">
                      <Icon name="check_circle" size={22} />
                      <span>New QR Found — Starting Monitoring</span>
                    </div>
                    <span className="px-2.5 py-0.5 bg-[#FACC15] text-[#0F172A] font-mono text-mono-sm font-bold">
                      {foundRecord.vehicleNumber}
                    </span>
                  </div>

                  <dl className="grid grid-cols-2 gap-3 text-body-sm">
                    <div>
                      <dt className="text-[#94A3B8] text-[11px] uppercase">Visit ID</dt>
                      <dd className="font-mono font-bold text-white mt-0.5">
                        {foundRecord.txnNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#94A3B8] text-[11px] uppercase">Operation</dt>
                      <dd className="capitalize font-semibold text-white mt-0.5">
                        {foundRecord.entryReason}
                        {foundRecord.allotment?.specialWeighment ? ' · Special Micro' : ''}
                      </dd>
                    </div>
                    {currentInvoice && (
                      <>
                        <div>
                          <dt className="text-[#94A3B8] text-[11px] uppercase">PO Number</dt>
                          <dd className="mt-0.5">
                            <PoNumberBadge invoice={currentInvoice} />
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#94A3B8] text-[11px] uppercase">Invoice Number</dt>
                          <dd className="mt-0.5">
                            <InvoiceNumberBadge invoice={currentInvoice} />
                          </dd>
                        </div>
                      </>
                    )}
                    {currentInvoice?.materialName && (
                      <div>
                        <dt className="text-[#94A3B8] text-[11px] uppercase">Material</dt>
                        <dd className="font-medium text-white mt-0.5">
                          {currentInvoice.materialName}
                        </dd>
                      </div>
                    )}
                  </dl>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={() => startMonitoringForRecord(foundRecord)}
                      className="h-9 px-4 rounded-none bg-[#14B8A6] hover:bg-[#0F766E] transition-colors text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
                    >
                      <Icon name="arrow_forward" size={17} />
                      Proceed Now
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
