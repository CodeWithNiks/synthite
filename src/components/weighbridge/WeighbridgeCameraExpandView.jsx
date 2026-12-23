import React, { useEffect, useState } from 'react';
import { Icon } from '../common/Icon';
import { SearchableSelect } from '../common/SearchableSelect';

export function WeighbridgeCameraExpandView({
  cameraType,
  imageSrc,
  record,
  objectStatus,
  cabinCount,
  isOk,
  overrideOpen,
  reasonCode,
  reasonCustom,
  reasonOptions,
  onRescan,
  onToggleOverride,
  onChangeReasonCode,
  onChangeReasonCustom,
  onBack,
}) {
  const isObject = cameraType === 'object';
  const isObjectClear = objectStatus === 'CLEAR';
  const [liveRescan, setLiveRescan] = useState(false);

  useEffect(() => {
    if (!liveRescan) return;
    const timer = setInterval(() => {
      onRescan?.();
    }, 3000);
    return () => clearInterval(timer);
  }, [liveRescan, onRescan]);

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-3 animate-surface-enter">
      {/* Top Full-Width Header */}
      <div className="shrink-0 uws-card rounded-none px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 flex items-center justify-center border shrink-0 ${
              isObject
                ? 'bg-[#0D9488] border-[#0D9488] text-white'
                : 'bg-primary border-primary text-white'
            }`}
          >
            <Icon name={isObject ? 'videocam' : 'groups'} size={18} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-title-md text-ink-primary truncate">
              {isObject ? 'Weigh Object Camera Detection' : 'Cabin Person Detection'}
            </h2>
            <div className="font-mono text-mono-sm text-ink-secondary">
              {isObject ? 'CAM-OBJ-WB04' : 'CAM-CAB-WB04'}
            </div>
          </div>
          <span
            className={`uws-pill inline-flex items-center font-mono shrink-0 ${
              isOk ? 'bg-[#16A34A] text-white' : 'bg-[#DC2626] text-white'
            }`}
          >
            {isOk ? 'OK' : 'NOT OK'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setLiveRescan((v) => !v)}
            className={`h-9 px-3 rounded-none border font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors ${
 liveRescan
 ? 'bg-[#DC2626] text-white border-[#DC2626]'
 : 'bg-surface-low text-ink-primary border-border-subtle hover:bg-surface-medium'
 }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                liveRescan ? 'bg-white animate-pulse' : 'bg-[#DC2626]'
              }`}
            />
            {liveRescan ? 'Live Rescan ON' : 'Live Rescan'}
          </button>

          <button
            type="button"
            onClick={onRescan}
            className="uws-btn-primary rounded-none px-3 text-body-sm shrink-0"
          >
            <Icon name="refresh" size={16} />
            Rescan
          </button>

          <button
            type="button"
            onClick={onBack}
            className="uws-btn-secondary rounded-none px-3 text-body-sm inline-flex items-center gap-1.5 shrink-0"
          >
            <Icon name="arrow_back" size={16} />
            Back
          </button>
        </div>
      </div>

      {/* Full-Width Split: Large Camera Feed + Full AI Detection Details & Override */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <section className="lg:col-span-8 uws-card rounded-none p-3 flex flex-col min-h-0">
          <div className="flex-1 min-h-0 bg-[#0F172A] border border-border-subtle overflow-hidden">
            <img
              src={imageSrc}
              alt={isObject ? 'Weigh object detection camera' : 'Cabin person detection camera'}
              className="w-full h-full object-cover"
            />
          </div>
        </section>

        <section className="lg:col-span-4 uws-card rounded-none p-4 flex flex-col gap-3 min-h-0 overflow-y-auto">
          <div
            className={`p-3 border flex items-center gap-2 shrink-0 ${
              isOk
                ? 'border-[#16A34A] bg-[#16A34A] text-white'
                : 'border-[#DC2626] bg-[#DC2626] text-white'
            }`}
          >
            <Icon
              name={isOk ? 'check_circle' : 'error'}
              size={18}
              className="text-white"
            />
            <span className="text-body-sm font-bold text-white">
              {isOk ? 'Status: OK' : 'Status: NOT OK'}
            </span>
          </div>

          <div className="border border-border-subtle bg-surface-low p-3.5 space-y-2.5 text-body-sm">
            <div className="text-label-sm uppercase font-bold text-primary">
              AI Detection Telemetry
            </div>

            <div className="flex justify-between gap-2">
              <span className="text-ink-secondary">Camera ID</span>
              <span className="font-mono font-bold text-ink-primary">
                {isObject ? 'CAM-OBJ-WB04' : 'CAM-CAB-WB04'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-secondary">Vehicle Number</span>
              <span className="font-mono font-bold text-ink-primary">
                {record?.vehicleNumber || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-ink-secondary">Visit ID</span>
              <span className="font-mono font-semibold text-ink-primary">
                {record?.txnNumber || '—'}
              </span>
            </div>

            {isObject ? (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">AI Model</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    UWS-Vision-Obj v4.2
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Platform Alignment</span>
                  <span className="font-mono font-bold text-[#16A34A]">98.4% Centered</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Foreign Object</span>
                  <span
                    className={`font-mono font-bold ${
                      isObjectClear ? 'text-[#16A34A]' : 'text-[#DC2626]'
                    }`}
                  >
                    {objectStatus}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Axle Position</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    Within Bridge Bounds
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Confidence</span>
                  <span className="font-mono font-bold text-ink-primary">99.1%</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">AI Model</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    UWS-Cabin-Person v3.8
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Detected Count</span>
                  <span className="font-mono font-bold text-ink-primary">
                    {cabinCount || 0} Person(s)
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Driver Seat</span>
                  <span className="font-mono font-bold text-[#16A34A]">Occupied</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Co-Driver Seat</span>
                  <span className="font-mono font-semibold text-ink-primary">
                    {Number(cabinCount) > 1 ? 'Occupied' : 'Empty'}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-ink-secondary">Confidence</span>
                  <span className="font-mono font-bold text-ink-primary">97.6%</span>
                </div>
              </>
            )}
          </div>

          {/* Override + Reason in Expand View */}
          <div className="border border-border-subtle bg-surface-low p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-sm uppercase font-bold text-ink-primary">
                Manual Override
              </span>
              <button
                type="button"
                onClick={onToggleOverride}
                className="uws-btn-secondary rounded-none px-3 text-body-sm"
              >
                <Icon name={overrideOpen ? 'undo' : 'edit'} size={15} />
                {overrideOpen ? 'Revert' : 'Override'}
              </button>
            </div>

            {overrideOpen && (
              <div className="space-y-2">
                <SearchableSelect
                  value={reasonCode}
                  onChange={onChangeReasonCode}
                  options={reasonOptions}
                  placeholder="Select override reason"
                />
                {reasonCode === 'other' && (
                  <input
                    type="text"
                    value={reasonCustom}
                    onChange={(e) => onChangeReasonCustom(e.target.value)}
                    placeholder="Write reason"
                    className="uws-input rounded-none h-9"
                  />
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
