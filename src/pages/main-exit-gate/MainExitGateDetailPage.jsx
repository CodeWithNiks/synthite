import React, { useMemo, useState } from 'react';
import { formatDate, formatDateTime, formatTime } from '../../utils/dateFormat';
import { getGateStatusPillClass } from '../../utils/gateStatus';
import { useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { mainExitGateHistoryService } from '../../services/mainExitGateHistoryService';
import { mainGateHistoryService } from '../../services/mainGateHistoryService';
import {
  createCroppedPlateDataUrl,
  createMockDriverPhoto,
  createPlateCanvasDataUrl,
  vehicleRegistrationService,
} from '../../services/vehicleRegistrationService';

const STATUS_PILL_STYLES = {
  SCANNED: 'bg-[#1D4ED8] text-white border-[#1D4ED8]',
  'AWAITING ALLOTMENT': 'bg-[#D97706] text-white border-[#D97706]',
  ALLOTTED: 'bg-[#2563EB] text-white border-[#2563EB]',
  'SLOT OVERDUE': 'bg-[#EA580C] text-white border-[#EA580C]',
  'WEIGHMENT BRIDGE': 'bg-[#0284C7] text-white border-[#0284C7]',
  'WEIGHMENT DONE': 'bg-[#0891B2] text-white border-[#0891B2]',
  PREMISES: 'bg-[#0D9488] text-white border-[#0D9488]',
  'BAY IN': 'bg-[#0F766E] text-white border-[#0F766E]',
  'BAY OUT': 'bg-[#0369A1] text-white border-[#0369A1]',
  EXITED: 'bg-[#475569] text-white border-[#475569]',
  'RE-ENTRY': 'bg-[#5B21B6] text-white border-[#5B21B6]',
  COMPLETED: 'bg-[#16A34A] text-white border-[#16A34A]',
  'SUSPICIOUS TRANSACTION': 'bg-[#DC2626] text-white border-[#DC2626]',
  UNREGISTERED: 'bg-[#DC2626] text-white border-[#DC2626]',
};

const TRANSACTION_TYPE_LABELS = {
  normal: 'Normal Vehicle',
  no_allotment: 'No Allotment',
  no_weighment: 'No Weighment',
};

const ENTRY_REASON_LABELS = {
  loading: 'Loading',
  unloading: 'Unloading',
};

function getExitStatusPillClass(status) {
  if (status === 'RE-ENTRY') return 'bg-[#5B21B6] text-white';
  if (status === 'REJECTED') return 'bg-[#DC2626] text-white';
  return 'bg-[#16A34A] text-white';
}

export function MainExitGateDetailPage({ session, admin = false }) {
  const listBase = admin ? '/admin/exit-gate/records' : '/main-exit-gate/history';
  const { id } = useParams();
  const navigate = useNavigate();
  const [previewImage, setPreviewImage] = useState(null);
  const [openReentries, setOpenReentries] = useState({ 0: true });
  const [openSections, setOpenSections] = useState({ exit: true, entry: true });

  const toggleReentry = (idx) => {
    setOpenReentries((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const record = mainExitGateHistoryService.getById(id);
  const matchedVehicle = useMemo(
    () => (record ? vehicleRegistrationService.findDriverByVehicle(record.plateNumber) : null),
    [record]
  );
  const matchedEntry = useMemo(
    () => (record ? mainGateHistoryService.findByPlate(record.plateNumber) : null),
    [record]
  );

  const initials = (record?.driverName || matchedVehicle?.driverName || 'DR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const vehicleImage =
    matchedVehicle?.plateImageDataUrl ||
    (record ? createPlateCanvasDataUrl(record.plateNumber) : '');
  const exitGateImage =
    record?.plateImageDataUrl ||
    matchedVehicle?.exitGatePhotoDataUrl ||
    (record ? createPlateCanvasDataUrl(record.plateNumber) : '');
  const plateImage =
    record?.plateCroppedDataUrl ||
    matchedVehicle?.plateCroppedDataUrl ||
    (record ? createCroppedPlateDataUrl(record.ocrPlateNumber || record.plateNumber) : '');
  const driverPhoto =
    record?.driverPhotoDataUrl ||
    matchedVehicle?.driverPhotoDataUrl ||
    (record ? createMockDriverPhoto(initials || 'DR') : '');

  const statusPillClass =
    STATUS_PILL_STYLES[record?.vehicleStatus] ||
    'bg-surface-low text-ink-primary border-border-subtle';

  return (
    <div className="min-h-screen bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 p-3 sm:p-4 lg:p-6">
        <div className="max-w-content mx-auto space-y-4">
          {/* Top Bar */}
          <div className="uws-card rounded-none p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate(listBase)}
                className="uws-btn-secondary rounded-none h-9 px-3.5 text-body-sm"
              >
                <Icon name="arrow_back" size={17} />
                Back
              </button>
              {record && (
                <div>
                  <div className="font-mono text-mono-md font-bold text-primary dark:text-primary-tint">
                    {record.txnNumber && record.txnNumber !== '—' ? record.txnNumber : record.id}
                  </div>
                  <div className="font-mono text-mono-sm text-ink-secondary">
                    {formatDateTime(record.exitAt, record.exitTime)} ·{' '}
                    {record.terminalId}
                  </div>
                </div>
              )}
            </div>

            {!admin && (

            <button
              type="button"
              onClick={() => navigate('/main-exit-gate/terminal?start=1')}
              className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="photo_camera" size={16} />
              Start New Scan
            </button>

            )}
          </div>

          {!record ? (
            <div className="uws-card rounded-none p-8 text-center text-ink-secondary">
              Exit gate record not found.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT: Vehicle & Driver Details */}
              <section className="lg:col-span-4 uws-card rounded-none overflow-hidden">
                <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon name="directions_car" size={19} className="shrink-0" />
                    <h2 className="font-display text-title-md font-bold truncate">
                      Vehicle & Driver Details
                    </h2>
                  </div>
                  <span className="font-mono text-mono-sm font-bold text-[#FACC15] shrink-0">
                    {record.plateNumber}
                  </span>
                </header>

                <div className="p-4 space-y-5">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <div className="text-label-sm uppercase text-ink-secondary truncate">
                        Vehicle Image
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: vehicleImage,
                            title: `Vehicle Image — ${record.plateNumber}`,
                          })
                        }
                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <img
                          src={vehicleImage}
                          alt="Vehicle"
                          className="w-full h-20 object-contain bg-[#0F172A] border border-border-subtle"
                        />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="text-label-sm uppercase text-ink-secondary truncate">
                        Number Plate
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: plateImage,
                            title: `Number Plate — ${record.ocrPlateNumber || record.plateNumber}`,
                          })
                        }
                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <img
                          src={plateImage}
                          alt="Number plate"
                          className="w-full h-20 object-contain bg-ink-primary border border-border-subtle"
                        />
                      </button>
                    </div>
                    <div className="space-y-1">
                      <div className="text-label-sm uppercase text-ink-secondary truncate">
                        Driver Photo
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: driverPhoto,
                            title: `Driver Photo — ${record.driverName}`,
                          })
                        }
                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <img
                          src={driverPhoto}
                          alt="Driver"
                          className="w-full h-20 object-contain bg-surface border border-border-subtle"
                        />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                      Vehicle Status
                    </span>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-none border font-mono text-mono-sm font-semibold uppercase ${statusPillClass}`}
                    >
                      {record.vehicleStatus || 'UNKNOWN'}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <div className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                      Vehicle Details
                    </div>
                    <dl className="space-y-2 text-body-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Vehicle Number</dt>
                        <dd className="font-mono text-mono-md font-semibold text-ink-primary">
                          {record.plateNumber}
                        </dd>
                      </div>
                      {record.manuallyEdited && record.ocrPlateNumber ? (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">OCR Scanned</dt>
                          <dd className="font-mono text-mono-sm text-ink-secondary">
                            {record.ocrPlateNumber}
                          </dd>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Source</dt>
                          <dd className="font-mono text-mono-sm text-primary dark:text-primary-tint font-semibold">
                            OCR Scanned
                          </dd>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Vehicle Type</dt>
                        <dd className="text-ink-primary font-medium">
                          {record.vehicleType || 'Commercial Vehicle'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Entry Reason</dt>
                        <dd className="text-ink-primary font-medium">
                          {ENTRY_REASON_LABELS[record.entryReason] || record.entryReason || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Transaction Type</dt>
                        <dd className="text-ink-primary font-medium">
                          {TRANSACTION_TYPE_LABELS[record.transactionType] ||
                            record.transactionType ||
                            'Normal Vehicle'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="space-y-2">
                    <div className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                      Timings
                    </div>
                    <dl className="space-y-2 text-body-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">First Scan Time</dt>
                        <dd className="font-mono text-ink-primary">
                          {formatTime(matchedVehicle?.firstScanTime || record.exitTime)}
                        </dd>
                      </div>
                      {matchedVehicle?.firstWeightTime && (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Initial Weight Time</dt>
                          <dd className="font-mono text-ink-primary">
                            {matchedVehicle.firstWeightTime}
                          </dd>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Exit Gate Time</dt>
                        <dd className="font-mono text-ink-primary">{formatTime(record.exitTime)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Exit Status</dt>
                        <dd className="font-mono font-semibold text-ink-primary">
                          {record.exitStatus}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="space-y-2">
                    <div className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                      Driver Details
                    </div>
                    <dl className="space-y-2 text-body-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Driver Name</dt>
                        <dd className="text-ink-primary font-medium">
                          {record.driverName || matchedVehicle?.driverName || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Phone Number</dt>
                        <dd className="font-mono text-ink-primary">
                          {record.driverPhone || matchedVehicle?.driverPhone || '—'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Driving License</dt>
                        <dd className="font-mono text-ink-primary">
                          {record.driverLicense ||
                            matchedVehicle?.driverLicense ||
                            'KL-07-20190048123'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Local Driver</dt>
                        <dd className="text-ink-primary">
                          {(record.isLocalDriver ?? matchedVehicle?.isLocalDriver) ? 'Yes' : 'No'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </section>

              {/* RIGHT: Exit Gate Details */}
              <div className="lg:col-span-8 space-y-4">
                <section className="uws-card rounded-none overflow-hidden">
                  <header
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleSection('exit')}
                    onKeyDown={(e) => e.key === 'Enter' && toggleSection('exit')}
                    className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon name="logout" size={19} className="shrink-0" />
                      <h2 className="font-display text-title-md font-bold truncate">
                        Exit Gate Details
                      </h2>
                      <span className="uws-pill font-mono bg-[#0369A1] text-white shrink-0">
                        EXIT
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-mono-sm text-white/90">{record.id}</span>
                      <Icon name={openSections.exit ? 'expand_less' : 'expand_more'} size={20} />
                    </div>
                  </header>

                  {openSections.exit && (
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                      <div className="p-3 bg-surface-low border border-border-subtle">
                        <div className="text-label-sm uppercase text-ink-secondary">
                          Exit Date & Time
                        </div>
                        <div className="font-mono text-ink-primary mt-1">
                          {formatDateTime(record.exitAt, record.exitTime)}
                        </div>
                      </div>
                      <div className="p-3 bg-surface-low border border-border-subtle">
                        <div className="text-label-sm uppercase text-ink-secondary">
                          Exit Status
                        </div>
                        <div className="mt-1">
                          <span
                            className={`uws-pill inline-flex items-center justify-center font-mono ${getExitStatusPillClass(
                              record.exitStatus
                            )}`}
                          >
                            {record.exitStatus}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          Exit Gate Photo
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: exitGateImage,
                              title: `Exit Gate Photo — ${record.plateNumber}`,
                            })
                          }
                          className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-surface"
                        >
                          <img
                            src={exitGateImage}
                            alt="Exit gate capture"
                            className="w-full h-36 object-cover"
                          />
                        </button>
                      </div>
                      <div className="space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          Exit Gate Plate Scan
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: plateImage,
                              title: `Exit Gate Plate Scan — ${record.ocrPlateNumber || record.plateNumber}`,
                            })
                          }
                          className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-ink-primary"
                        >
                          <img
                            src={plateImage}
                            alt="Exit gate plate scan"
                            className="w-full h-36 object-contain"
                          />
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 bg-surface-low border border-border-subtle space-y-1">
                      <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                        {record.exitStatus === 'REJECTED'
                          ? 'Rejection Reason'
                          : 'Manual Override Reason'}
                      </div>
                      <div className="text-body-sm text-ink-primary">
                        {record.exitStatus === 'REJECTED'
                          ? record.rejectReason ||
                            record.overrideReason ||
                            'Vehicle exit rejected at gate.'
                          : record.overridden && record.overrideReason
                            ? record.overrideReason
                            : '—'}
                      </div>
                    </div>
                  </div>
                  )}
                </section>

                {/* Entry Gate Details (when available) */}
                {matchedEntry && (
                  <section className="uws-card rounded-none overflow-hidden">
                    <header
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleSection('entry')}
                      onKeyDown={(e) => e.key === 'Enter' && toggleSection('entry')}
                      className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon name="login" size={19} className="shrink-0" />
                        <h2 className="font-display text-title-md font-bold truncate">
                          Entry Gate Details
                        </h2>
                        <span className="uws-pill font-mono bg-[#16A34A] text-white shrink-0">
                          ENTRY
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-mono-sm text-white/90">
                          {matchedEntry.id}
                        </span>
                        <Icon name={openSections.entry ? 'expand_less' : 'expand_more'} size={20} />
                      </div>
                    </header>
                    {openSections.entry && (
                    <div className="p-4 space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-body-sm">
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Entry Date & Time
                          </div>
                          <div className="font-mono text-ink-primary mt-1">
                            {formatDateTime(matchedEntry.enteredAt, matchedEntry.enteredTime)}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Gate Status
                          </div>
                          <div className="mt-1">
                            <span
                              className={`uws-pill inline-flex items-center justify-center font-mono ${
                                getGateStatusPillClass(matchedEntry.gateStatus)
                              }`}
                            >
                              {matchedEntry.gateStatus}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                            Entry Gate Photo
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: matchedEntry.plateImageDataUrl || createPlateCanvasDataUrl(matchedEntry.plateNumber),
                                title: `Entry Gate Photo — ${matchedEntry.plateNumber}`,
                              })
                            }
                            className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-surface"
                          >
                            <img
                              src={matchedEntry.plateImageDataUrl || createPlateCanvasDataUrl(matchedEntry.plateNumber)}
                              alt="Entry gate capture"
                              className="w-full h-36 object-contain bg-[#0F172A]"
                            />
                          </button>
                        </div>
                        <div className="space-y-1">
                          <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                            Entry Gate Plate Scan
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: matchedEntry.plateCroppedDataUrl || createCroppedPlateDataUrl(matchedEntry.ocrPlateNumber || matchedEntry.plateNumber),
                                title: `Entry Gate Plate Scan — ${matchedEntry.ocrPlateNumber || matchedEntry.plateNumber}`,
                              })
                            }
                            className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-ink-primary"
                          >
                            <img
                              src={matchedEntry.plateCroppedDataUrl || createCroppedPlateDataUrl(matchedEntry.ocrPlateNumber || matchedEntry.plateNumber)}
                              alt="Entry gate plate scan"
                              className="w-full h-36 object-contain"
                            />
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 bg-surface-low border border-border-subtle space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          {matchedEntry.gateStatus === 'REJECTED'
                            ? 'Rejection Reason'
                            : 'Manual Override Reason'}
                        </div>
                        <div className="text-body-sm text-ink-primary">
                          {matchedEntry.gateStatus === 'REJECTED'
                            ? matchedEntry.rejectReason ||
                              matchedEntry.overrideReason ||
                              'Vehicle rejected at gate entry.'
                            : matchedEntry.overridden && matchedEntry.overrideReason
                              ? matchedEntry.overrideReason
                              : '—'}
                        </div>
                      </div>
                    </div>
                    )}
                  </section>
                )}

                {/* Re-entry Gate Images — Multiple Trips with Collapsible Accordions (Navy Blue Header) */}
                {(record.exitStatus === 'RE-ENTRY' ||
                  record.vehicleStatus === 'RE-ENTRY' ||
                  matchedEntry?.vehicleStatus === 'RE-ENTRY') && (
                  <section className="uws-card rounded-none overflow-hidden">
                    <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon name="replay" size={19} className="shrink-0" />
                        <h2 className="font-display text-title-md font-bold truncate">
                          Re-entry Gate Details
                        </h2>
                      </div>
                      <span className="font-mono text-mono-sm font-bold text-primary-tint shrink-0">
                        2 RE-ENTRIES
                      </span>
                    </header>
                    <div className="divide-y divide-border-subtle">
                      {[
                        {
                          label: 'Re-entry #1',
                          date: record.exitAt ? record.exitAt.slice(0, 10) : '2026-12-21',
                          entryTime: matchedEntry?.enteredTime || '10:15',
                          exitTime: record.exitTime || '11:40',
                          entryStatus: 'ENTERED',
                          exitStatus: 'RE-ENTRY',
                          entryOverride: matchedEntry?.overrideReason || '—',
                          exitOverride: record.overridden && record.overrideReason ? record.overrideReason : 'Documentation correction verified at gate',
                          entryImg: matchedEntry?.plateImageDataUrl || createPlateCanvasDataUrl(record.plateNumber),
                          exitImg: exitGateImage,
                          plateImg: plateImage,
                        },
                        {
                          label: 'Re-entry #2',
                          date: record.exitAt ? record.exitAt.slice(0, 10) : '2026-12-21',
                          entryTime: '14:20',
                          exitTime: '15:35',
                          entryStatus: 'ENTERED',
                          exitStatus: 'EXITED',
                          entryOverride: '—',
                          exitOverride: '—',
                          entryImg: createPlateCanvasDataUrl(record.plateNumber),
                          exitImg: createPlateCanvasDataUrl(record.plateNumber),
                          plateImg: plateImage,
                        },
                      ].map((trip, idx) => {
                        const isOpen = Boolean(openReentries[idx]);
                        return (
                          <div key={trip.label}>
                            <button
                              type="button"
                              onClick={() => toggleReentry(idx)}
                              className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-surface-low transition-colors text-left"
                            >
                              <div className="flex items-center gap-2 flex-wrap min-w-0">
                                <span className="font-display text-body-md font-bold text-ink-primary">
                                  {trip.label}
                                </span>
                                <span className="uws-pill font-mono bg-[#16A34A] text-white">
                                  ENTRY {formatTime(trip.entryTime)}
                                </span>
                                <span className="uws-pill font-mono bg-[#0369A1] text-white">
                                  EXIT {formatTime(trip.exitTime)}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono text-[11px] text-ink-secondary">
                                  {formatDate(trip.date)}
                                </span>
                                <Icon
                                  name={isOpen ? 'expand_less' : 'expand_more'}
                                  size={20}
                                  className="text-ink-secondary shrink-0"
                                />
                              </div>
                            </button>
                            {isOpen && (
                              <div className="px-4 pb-4 space-y-3">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                  {/* Entry Gate Panel */}
                                  <div className="p-3 bg-surface-low border-l-4 border-l-[#16A34A] border border-border-subtle space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="uws-pill font-mono bg-[#16A34A] text-white">
                                        AT ENTRY GATE
                                      </span>
                                      <span className="uws-pill inline-flex items-center justify-center font-mono bg-[#16A34A] text-white">
                                        {trip.entryStatus}
                                      </span>
                                    </div>
                                    <div className="text-mono-sm font-mono text-ink-secondary">
                                      {formatDate(trip.date)} · {formatTime(trip.entryTime)}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({
                                            src: trip.entryImg,
                                            title: `${trip.label} Entry Photo — ${record.plateNumber}`,
                                          })
                                        }
                                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-surface"
                                      >
                                        <img
                                          src={trip.entryImg}
                                          alt={`${trip.label} at entry gate`}
                                          className="w-full h-28 object-cover"
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({
                                            src: trip.plateImg,
                                            title: `${trip.label} Entry Plate — ${record.plateNumber}`,
                                          })
                                        }
                                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-ink-primary"
                                      >
                                        <img
                                          src={trip.plateImg}
                                          alt={`${trip.label} entry plate`}
                                          className="w-full h-28 object-contain"
                                        />
                                      </button>
                                    </div>
                                    <div className="pt-2 border-t border-border-subtle text-body-sm">
                                      <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                                        Override Reason
                                      </div>
                                      <div className="text-ink-primary mt-0.5">{trip.entryOverride}</div>
                                    </div>
                                  </div>

                                  {/* Exit Gate Panel */}
                                  <div className="p-3 bg-surface-low border-l-4 border-l-[#0369A1] border border-border-subtle space-y-3">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="uws-pill font-mono bg-[#0369A1] text-white">
                                        AT EXIT GATE
                                      </span>
                                      <span
                                        className={`uws-pill inline-flex items-center justify-center font-mono text-white ${
                                          trip.exitStatus === 'RE-ENTRY' ? 'bg-[#5B21B6]' : 'bg-[#16A34A]'
                                        }`}
                                      >
                                        {trip.exitStatus}
                                      </span>
                                    </div>
                                    <div className="text-mono-sm font-mono text-ink-secondary">
                                      {formatDate(trip.date)} · {formatTime(trip.exitTime)}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({
                                            src: trip.exitImg,
                                            title: `${trip.label} Exit Photo — ${record.plateNumber}`,
                                          })
                                        }
                                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-surface"
                                      >
                                        <img
                                          src={trip.exitImg}
                                          alt={`${trip.label} at exit gate`}
                                          className="w-full h-28 object-cover"
                                        />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewImage({
                                            src: trip.plateImg,
                                            title: `${trip.label} Exit Plate — ${record.plateNumber}`,
                                          })
                                        }
                                        className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-ink-primary"
                                      >
                                        <img
                                          src={trip.plateImg}
                                          alt={`${trip.label} exit plate`}
                                          className="w-full h-28 object-contain"
                                        />
                                      </button>
                                    </div>
                                    <div className="pt-2 border-t border-border-subtle text-body-sm">
                                      <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                                        Override Reason
                                      </div>
                                      <div className="text-ink-primary mt-0.5">{trip.exitOverride}</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {matchedVehicle?.allotment && (
                  <section className="uws-card rounded-none overflow-hidden">
                    <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center gap-2">
                      <Icon name="warehouse" size={19} />
                      <h2 className="font-display text-title-md font-bold">Bay Allotment</h2>
                    </header>
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-body-sm">
                      <div className="p-3 bg-surface-low border border-border-subtle">
                        <div className="text-label-sm uppercase text-ink-secondary">Bay ID</div>
                        <div className="font-mono font-bold text-ink-primary mt-1">
                          {matchedVehicle.allotment.bayId}
                        </div>
                      </div>
                      <div className="p-3 bg-surface-low border border-border-subtle">
                        <div className="text-label-sm uppercase text-ink-secondary">Slot Date</div>
                        <div className="font-mono text-ink-primary mt-1">
                          {formatDate(matchedVehicle.allotment.date)}
                        </div>
                      </div>
                      <div className="p-3 bg-surface-low border border-border-subtle">
                        <div className="text-label-sm uppercase text-ink-secondary">Slot Time</div>
                        <div className="font-mono text-ink-primary mt-1">
                          {formatTime(matchedVehicle.allotment.time)}
                        </div>
                      </div>
                    </div>
                  </section>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}
