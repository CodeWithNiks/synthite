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
import { toHref } from '../../utils/appPath';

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
  'RE-ENTRY': 'bg-[#4F46E5] text-white border-[#4F46E5]',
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

export function MainEntryGateDetailPage({ session, admin = false }) {
  const listBase = admin ? '/admin/entry-gate/records' : '/main-entry-gate/history';
  const { id } = useParams();
  const navigate = useNavigate();
  const [previewImage, setPreviewImage] = useState(null);
  const [openReentries, setOpenReentries] = useState({ 0: true });
  const [openSections, setOpenSections] = useState({ entry: true, exit: true, bay: true });
  const [otherGateEntriesOpen, setOtherGateEntriesOpen] = useState(false);

  const toggleReentry = (idx) => {
    setOpenReentries((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const record = mainGateHistoryService.getById(id);
  const otherVisitEntries = useMemo(
    () =>
      record?.txnNumber && record.txnNumber !== '—'
        ? mainGateHistoryService
            .getAll()
            .filter((e) => e.txnNumber === record.txnNumber && e.id !== record.id)
        : [],
    [record]
  );
  const matchedVehicle = useMemo(
    () => (record ? vehicleRegistrationService.findDriverByVehicle(record.plateNumber) : null),
    [record]
  );
  const matchedExit = useMemo(
    () => (record ? mainExitGateHistoryService.findByPlate(record.plateNumber) : null),
    [record]
  );

  const initials = (record?.driverName || 'DR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const vehicleImage =
    matchedVehicle?.plateImageDataUrl ||
    (record ? createPlateCanvasDataUrl(record.plateNumber) : '');
  const gateEntryImage =
    record?.plateImageDataUrl ||
    record?.gateEntryPhotoDataUrl ||
    matchedVehicle?.gateEntryPhotoDataUrl ||
    (record ? createPlateCanvasDataUrl(record.plateNumber) : '');
  const plateImage =
    record?.plateCroppedDataUrl ||
    matchedVehicle?.plateCroppedDataUrl ||
    (record ? createCroppedPlateDataUrl(record.ocrPlateNumber || record.plateNumber) : '');
  const driverPhoto =
    record?.driverPhotoDataUrl ||
    matchedVehicle?.driverPhotoDataUrl ||
    (record ? createMockDriverPhoto(initials || 'DR') : '');
  const isEntered = record?.gateStatus === 'ENTERED';
  const isRejected = record?.gateStatus === 'REJECTED';
  const hasOverride = Boolean(record?.overridden && record?.overrideReason);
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
                    {formatDateTime(record.enteredAt, record.enteredTime)} · {record.terminalId}
                  </div>
                </div>
              )}
            </div>

            {!admin && (

            <button
              type="button"
              onClick={() => navigate('/main-entry-gate/terminal?start=1')}
              className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
            >
              <Icon name="photo_camera" size={16} />
              Start New Scan
            </button>

            )}
          </div>

          {!record ? (
            <div className="uws-card rounded-none p-8 text-center text-ink-secondary">
              Gate entry record not found.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT CONTAINER: 4 cols — Vehicle & Driver Details (matching VehicleDetailPage) */}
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
                  {/* Vehicle, Number Plate & Driver Images */}
                  {(vehicleImage || plateImage || driverPhoto) && (
                    <div className="grid grid-cols-3 gap-2">
                      {vehicleImage && (
                        <div className="space-y-1">
                          <div className="text-label-sm uppercase text-ink-secondary truncate">
                            Vehicle Image
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: vehicleImage,
                                title: `Gate Entry Photo — ${record.plateNumber}`,
                              })
                            }
                            className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <img
                              src={vehicleImage}
                              alt="Gate entry"
                              className="w-full h-20 object-contain bg-[#0F172A] border border-border-subtle"
                            />
                          </button>
                        </div>
                      )}
                      {plateImage && (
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
                      )}
                      {driverPhoto && (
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
                      )}
                    </div>
                  )}

                  {/* Entry Type, Gate Status & Vehicle Status */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                        Entry Type
                      </span>
                      <span
                        className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                          record.entryType === 'Re-entry' || record.gateStatus === 'RE-ENTERED'
                            ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                            : 'bg-[#16A34A] text-white border-[#16A34A]'
                        }`}
                      >
                        {record.entryType === 'Re-entry' || record.gateStatus === 'RE-ENTERED'
                          ? 'Re-entry'
                          : 'Entry'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                        Gate Status
                      </span>
                      <span
                        className={`inline-flex items-center justify-center px-3 py-1 font-mono text-mono-sm font-bold uppercase text-white ${
                          record.gateStatus === 'ENTERED'
                            ? 'bg-[#16A34A]'
                            : record.gateStatus === 'RE-ENTERED'
                              ? 'bg-[#7C3AED]'
                              : 'bg-[#DC2626]'
                        }`}
                      >
                        {record.gateStatus}
                      </span>
                    </div>
                  </div>

                  {/* Vehicle Details (dl rows matching VehicleDetailPage) */}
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

                  {/* Timings (matching VehicleDetailPage) */}
                  <div className="space-y-2">
                    <div className="text-label-sm uppercase text-primary dark:text-primary-tint font-semibold">
                      Timings
                    </div>
                    <dl className="space-y-2 text-body-sm">
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">First Scan Time</dt>
                        <dd className="font-mono text-ink-primary">
                          {formatTime(matchedVehicle?.firstScanTime || record.enteredTime)}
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
                        <dt className="text-ink-secondary">First Entry Time</dt>
                        <dd className="font-mono text-ink-primary">
                          {formatTime(matchedVehicle?.entryTime || record.enteredTime)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-ink-secondary">Entry Status</dt>
                        <dd className="font-mono font-semibold text-ink-primary">
                          {record.gateStatus}
                        </dd>
                      </div>
                      {matchedVehicle?.exitTime && (
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-ink-secondary">Final Exit Time</dt>
                          <dd className="font-mono text-ink-primary">
                            {formatTime(matchedVehicle.exitTime)}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {/* Driver Details */}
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
                          {record.driverLicense || matchedVehicle?.driverLicense || 'KL-07-20190048123'}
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

              {/* RIGHT CONTAINER: 8 cols — Gate Entry & Transaction Details */}
              <div className="lg:col-span-8 space-y-4">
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
                        Gate Entry Details
                      </h2>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-mono-sm text-white/90">{record.id}</span>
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
                          {formatDateTime(record.enteredAt, record.enteredTime)}
                        </div>
                      </div>
                      <div className="p-3 bg-surface-low border border-border-subtle">
                        <div className="text-label-sm uppercase text-ink-secondary">
                          Gate Status
                        </div>
                        <div className="mt-1">
                          <span
                            className={`uws-pill inline-flex items-center justify-center font-mono ${
                              getGateStatusPillClass(record.gateStatus)
                            }`}
                          >
                            {record.gateStatus}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Gate Entry Camera Photos */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          Gate Entry Photo
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: gateEntryImage,
                              title: `Gate Entry Photo — ${record.plateNumber}`,
                            })
                          }
                          className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-surface"
                        >
                          <img
                            src={gateEntryImage}
                            alt="Gate entry capture"
                            className="w-full h-36 object-cover"
                          />
                        </button>
                      </div>
                      <div className="space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          Gate Plate Scan
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: plateImage,
                              title: `Gate Plate Scan — ${record.ocrPlateNumber || record.plateNumber}`,
                            })
                          }
                          className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-ink-primary"
                        >
                          <img
                            src={plateImage}
                            alt="Gate plate scan"
                            className="w-full h-36 object-contain"
                          />
                        </button>
                      </div>
                    </div>

                    {/* Reason: only for a rejection, or when a manual override was used */}
                    {(isRejected || hasOverride) && (
                      <div className="p-3.5 bg-surface-low border border-border-subtle space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          {isRejected ? 'Rejection Reason' : 'Manual Override Reason'}
                        </div>
                        <div className="text-body-sm text-ink-primary">
                          {isRejected
                            ? record.rejectReason || record.overrideReason || 'Vehicle rejected at gate entry.'
                            : record.overrideReason}
                        </div>
                      </div>
                    )}
                  </div>
                  )}
                </section>

                {/* Exit Gate Details (including Re-entry when available) */}
                {matchedExit && (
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
                        <span className="font-mono text-mono-sm text-white/90">
                          {matchedExit.id}
                        </span>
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
                            {formatDateTime(matchedExit.exitAt, matchedExit.exitTime)}
                          </div>
                        </div>
                        <div className="p-3 bg-surface-low border border-border-subtle">
                          <div className="text-label-sm uppercase text-ink-secondary">
                            Exit Status
                          </div>
                          <div className="mt-1">
                            <span
                              className={`uws-pill inline-flex items-center justify-center font-mono ${
                                matchedExit.exitStatus === 'RE-ENTRY'
                                  ? 'bg-[#5B21B6] text-white'
                                  : matchedExit.exitStatus === 'REJECTED'
                                    ? 'bg-[#DC2626] text-white'
                                    : 'bg-[#16A34A] text-white'
                              }`}
                            >
                              {matchedExit.exitStatus}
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
                                src: matchedExit.plateImageDataUrl || createPlateCanvasDataUrl(matchedExit.plateNumber),
                                title: `Exit Gate Photo — ${matchedExit.plateNumber}`,
                              })
                            }
                            className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-surface"
                          >
                            <img
                              src={matchedExit.plateImageDataUrl || createPlateCanvasDataUrl(matchedExit.plateNumber)}
                              alt="Exit gate capture"
                              className="w-full h-36 object-contain bg-[#0F172A]"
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
                                src: matchedExit.plateCroppedDataUrl || createCroppedPlateDataUrl(matchedExit.ocrPlateNumber || matchedExit.plateNumber),
                                title: `Exit Gate Plate Scan — ${matchedExit.ocrPlateNumber || matchedExit.plateNumber}`,
                              })
                            }
                            className="block w-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer border border-border-subtle bg-ink-primary"
                          >
                            <img
                              src={matchedExit.plateCroppedDataUrl || createCroppedPlateDataUrl(matchedExit.ocrPlateNumber || matchedExit.plateNumber)}
                              alt="Exit gate plate scan"
                              className="w-full h-36 object-contain"
                            />
                          </button>
                        </div>
                      </div>

                      <div className="p-3.5 bg-surface-low border border-border-subtle space-y-1">
                        <div className="text-label-sm uppercase text-ink-secondary font-semibold">
                          {matchedExit.exitStatus === 'REJECTED'
                            ? 'Rejection Reason'
                            : 'Manual Override Reason'}
                        </div>
                        <div className="text-body-sm text-ink-primary">
                          {matchedExit.exitStatus === 'REJECTED'
                            ? matchedExit.rejectReason ||
                              matchedExit.overrideReason ||
                              'Vehicle exit rejected at gate.'
                            : matchedExit.overridden && matchedExit.overrideReason
                              ? matchedExit.overrideReason
                              : '—'}
                        </div>
                      </div>
                    </div>
                    )}
                  </section>
                )}

                {/* Re-entry Gate Images — Multiple Trips with Collapsible Accordions (Navy Blue Header) */}
                {(record.vehicleStatus === 'RE-ENTRY' || matchedExit?.exitStatus === 'RE-ENTRY') && (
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
                          date: record.enteredAt ? record.enteredAt.slice(0, 10) : '2026-12-21',
                          entryTime: record.enteredTime || '10:15',
                          exitTime: matchedExit?.exitTime || '11:40',
                          entryStatus: 'ENTERED',
                          exitStatus: 'RE-ENTRY',
                          entryOverride: record.overridden && record.overrideReason ? record.overrideReason : '—',
                          exitOverride: matchedExit?.overrideReason || 'Documentation correction verified at gate',
                          entryImg: gateEntryImage,
                          exitImg: matchedExit?.plateImageDataUrl || createPlateCanvasDataUrl(record.plateNumber),
                          plateImg: plateImage,
                        },
                        {
                          label: 'Re-entry #2',
                          date: record.enteredAt ? record.enteredAt.slice(0, 10) : '2026-12-21',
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

                {/* Bay Allotment & Invoices when matched with Vehicle Entry records */}
                {matchedVehicle?.allotment && (
                  <section className="uws-card rounded-none overflow-hidden">
                    <header
                      role="button"
                      tabIndex={0}
                      onClick={() => toggleSection('bay')}
                      onKeyDown={(e) => e.key === 'Enter' && toggleSection('bay')}
                      className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-2 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon name="warehouse" size={19} className="shrink-0" />
                        <h2 className="font-display text-title-md font-bold truncate">
                          Bay Allotment
                        </h2>
                      </div>
                      <Icon name={openSections.bay ? 'expand_less' : 'expand_more'} size={20} />
                    </header>
                    {openSections.bay && (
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
                    )}
                  </section>
                )}
                {/* Other Gate Entry Records for This Visit ID (Accordion) */}
                {record.txnNumber && record.txnNumber !== '—' && (
                  <section className="uws-card rounded-none overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOtherGateEntriesOpen((v) => !v)}
                      className="w-full bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between text-left"
                    >
                      <div className="flex items-center gap-2">
                        <Icon name="history" size={19} />
                        <h2 className="font-display text-title-md font-bold">
                          Other Gate Entry Records for This Visit ID
                        </h2>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-mono-sm font-bold text-[#FACC15]">
                          {record.txnNumber}
                        </span>
                        <Icon
                          name={otherGateEntriesOpen ? 'expand_more' : 'chevron_right'}
                          size={20}
                        />
                      </div>
                    </button>

                    {otherGateEntriesOpen && (
                      <div className="p-4">
                        {otherVisitEntries.length === 0 ? (
                          <div className="text-body-sm text-ink-secondary py-4 text-center">
                            No other gate entry records found for Visit ID{' '}
                            <span className="font-mono font-semibold text-ink-primary">
                              {record.txnNumber}
                            </span>
                            .
                          </div>
                        ) : (
                          <div className="overflow-x-auto border border-border-subtle">
                            <table className="uws-table w-full min-w-[560px] text-left border-collapse">
                              <thead className="bg-surface-low text-ink-secondary font-mono text-label-sm uppercase border-b border-border-subtle">
                                <tr>
                                  <th className="px-3 py-2.5">Entry ID</th>
                                  <th className="px-3 py-2.5">Entry Type</th>
                                  <th className="px-3 py-2.5">Time</th>
                                  <th className="px-3 py-2.5">Gate Status</th>
                                  <th className="px-3 py-2.5 text-right">Action</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border-subtle text-body-sm">
                                {otherVisitEntries.map((item) => {
                                  const isItemReentry =
                                    item.entryType === 'Re-entry' ||
                                    item.gateStatus === 'RE-ENTERED';
                                  const itemStatusClass =
                                    item.gateStatus === 'ENTERED'
                                      ? 'bg-[#16A34A] text-white'
                                      : item.gateStatus === 'RE-ENTERED'
                                        ? 'bg-[#7C3AED] text-white'
                                        : 'bg-[#DC2626] text-white';
                                  return (
                                    <tr key={item.id} className="hover:bg-surface-low/70">
                                      <td className="px-3 py-2.5 font-mono font-bold text-primary whitespace-nowrap">
                                        {item.id}
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <span
                                          className={`uws-pill inline-flex w-[86px] items-center justify-center rounded-none border font-mono ${
                                            isItemReentry
                                              ? 'bg-[#7C3AED] text-white border-[#7C3AED]'
                                              : 'bg-[#16A34A] text-white border-[#16A34A]'
                                          }`}
                                        >
                                          {isItemReentry ? 'Re-entry' : 'Entry'}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2.5 font-mono text-mono-sm text-ink-secondary whitespace-nowrap">
                                        {formatDateTime(item.enteredAt, item.enteredTime)}
                                      </td>
                                      <td className="px-3 py-2.5">
                                        <span
                                          className={`px-2 py-0.5 inline-flex items-center justify-center font-mono text-[11px] font-bold ${itemStatusClass}`}
                                        >
                                          {item.gateStatus}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2.5 text-right">
                                        <a
                                          href={toHref(`${listBase}/${item.id}`)}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="h-8 w-8 hover:text-primary-container transition-colors inline-flex items-center justify-center text-primary"
                                          title="Open in New Tab"
                                          aria-label={`Open ${item.id} in new tab`}
                                        >
                                          <Icon name="open_in_new" size={17} />
                                        </a>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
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
