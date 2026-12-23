import React, { useState } from 'react';
import { PlateValidationHint } from '../common/PlateValidationHint';
import {
  ENTRY_REASONS,
  MANUAL_OVERRIDE_REASONS,
  TRANSACTION_TYPES,
  VEHICLE_TYPES,
} from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { Icon } from '../common/Icon';
import { ImagePreviewModal } from '../common/ImagePreviewModal';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import { useFingerprint } from '../common/FingerprintScanner';

export function VehicleStep({ data, onChange, onReset, onNext, onGoToReentry, onGoToListing }) {
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();
  const [isScanning, setIsScanning] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const updateVehicle = (patch) => {
    onChange({ ...data, ...patch });
  };

  const handleScanPlate = async () => {
    setIsScanning(true);
    try {
      const result = await vehicleRegistrationService.runDemoPlateOcr({ useAnpr: true });
      updateVehicle({
        ocrCompleted: true,
        ocrPlateNumber: result.plateNumber,
        plateNumber: result.plateNumber,
        plateImageDataUrl: result.imageDataUrl,
        plateCroppedDataUrl: result.plateCroppedDataUrl,
        isManualEdit: false,
        manualReasonCode: '',
        manualReasonCustom: '',
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleToggleManualEdit = async () => {
    if (!data.ocrCompleted) return;
    const nextManual = !data.isManualEdit;
    if (nextManual) {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize manual plate edit',
      });
    }
    updateVehicle({
      isManualEdit: nextManual,
      plateNumber: nextManual ? data.plateNumber : data.ocrPlateNumber,
      manualReasonCode: nextManual ? data.manualReasonCode : '',
      manualReasonCustom: nextManual ? data.manualReasonCustom : '',
    });
  };

  const handleContinue = () => {
    if (!data.ocrCompleted || !data.plateNumber.trim()) {
      showToast({
        variant: 'warning',
        title: 'Scan Required',
        message: 'Scan the vehicle number plate first.',
      });
      return;
    }

    if (data.isManualEdit) {
      if (!data.manualReasonCode) {
        showToast({
          variant: 'warning',
          title: 'Reason Required',
          message: 'Select a reason for manual plate update.',
        });
        return;
      }
      if (data.manualReasonCode === 'other' && !data.manualReasonCustom.trim()) {
        showToast({
          variant: 'warning',
          title: 'Reason Required',
          message: 'Enter the custom reason for manual update.',
        });
        return;
      }
    }

    if (data.vehicleType === 'other' && !data.vehicleTypeCustom.trim()) {
      showToast({
        variant: 'warning',
        title: 'Vehicle Type Required',
        message: 'Specify the vehicle type.',
      });
      return;
    }

    onNext();
  };

  return (
    <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 animate-surface-enter">
        {/* LEFT CONTAINER: ANPR Camera Feed + Plate Preview + Scan Button */}
        <section className="lg:col-span-6 uws-card rounded-none p-4 flex flex-col gap-3 min-h-0">
          <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <Icon name="photo_camera" size={19} className="text-primary dark:text-primary-tint" />
              <h2 className="font-display text-title-md text-ink-primary">
                ANPR Camera Feed
              </h2>
            </div>
            <span className="font-mono text-mono-sm text-ink-secondary">CAM-ANPR-ENTRY01</span>
          </div>

          <div className="aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:flex-1 lg:min-h-0 bg-[#0F172A] flex items-center justify-center overflow-hidden border border-border-subtle">
            {data.plateImageDataUrl ? (
              <button
                type="button"
                onClick={() =>
                  setPreviewImage({
                    src: data.plateImageDataUrl,
                    title: `Full Vehicle — ${data.plateNumber}`,
                  })
                }
                className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
              >
                <img
                  src={data.plateImageDataUrl}
                  alt="Full vehicle"
                  className="w-full h-full object-contain"
                />
              </button>
            ) : (
              <div className="text-center text-[#94A3B8] space-y-2">
                <Icon name="photo_camera" size={44} />
                <div className="font-mono text-mono-md uppercase">ANPR Camera Ready</div>
              </div>
            )}
          </div>

          <div className="shrink-0 w-full h-14 bg-[#0F172A] border border-border-subtle flex items-center justify-center overflow-hidden">
            {data.plateCroppedDataUrl ? (
              <button
                type="button"
                onClick={() =>
                  setPreviewImage({
                    src: data.plateCroppedDataUrl,
                    title: `Number Plate — ${data.ocrPlateNumber}`,
                  })
                }
                className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
              >
                <img
                  src={data.plateCroppedDataUrl}
                  alt="Number plate"
                  className="w-full h-full object-contain"
                />
              </button>
            ) : (
              <span className="font-mono text-mono-sm uppercase text-[#64748B]">
                Number Plate Preview
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleScanPlate}
            disabled={isScanning}
            className="shrink-0 w-full uws-btn-primary rounded-none text-body-sm"
          >
            <Icon name={data.ocrCompleted ? 'refresh' : 'photo_camera'} size={18} />
            {isScanning
              ? 'Scanning...'
              : data.ocrCompleted
                ? 'Retake Scan'
                : 'Scan Vehicle'}
          </button>
        </section>

        {/* RIGHT CONTAINER: Vehicle Details & All Inputs */}
        <section className="lg:col-span-6 uws-card rounded-none p-4 flex flex-col gap-3 min-h-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <Icon name="directions_car" size={19} className="text-primary dark:text-primary-tint" />
              <h2 className="font-display text-title-md text-ink-primary">Vehicle Details</h2>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {onGoToListing && (
                <button
                  type="button"
                  onClick={onGoToListing}
                  className="uws-btn-primary rounded-none px-2.5 text-body-sm"
                >
                  <Icon name="receipt_long" size={15} />
                  Listing
                </button>
              )}
              {onGoToReentry && (
                <button
                  type="button"
                  onClick={onGoToReentry}
                  className="uws-btn-secondary rounded-none px-2.5 text-body-sm"
                >
                  <Icon name="replay" size={15} />
                  Add New Re-entry
                </button>
              )}
              <button
                type="button"
                onClick={onReset}
                className="h-9 px-2.5 rounded-none bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-semibold text-body-sm inline-flex items-center gap-1 shadow-sm transition-all duration-state ease-state"
              >
                <Icon name="add" size={15} />
                Add New Vehicle
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-4">
            {/* Vehicle Number Input (shows both OCR Scanned & Updated Number on same line when editing manually) */}
            {data.ocrCompleted && data.isManualEdit ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    OCR Scanned Number
                  </label>
                  <input
                    type="text"
                    value={data.ocrPlateNumber}
                    disabled
                    className="uws-input rounded-none font-mono text-mono-md uppercase bg-surface-low text-ink-secondary"
                  />
                </div>

                <div>
                  <label htmlFor="plateNumber" className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    Updated Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="plateNumber"
                      type="text"
                      value={data.plateNumber}
                      onChange={(e) => updateVehicle({ plateNumber: e.target.value.toUpperCase() })}
                      placeholder="Enter updated number"
                      className="uws-input rounded-none pr-10 font-mono text-mono-md uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleToggleManualEdit}
                      title="Revert"
                      aria-label="Revert"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-primary-container hover:bg-secondary-container transition-colors duration-state ease-state"
                    >
                      <Icon name="undo" size={17} />
                    </button>
                  </div>
                  <PlateValidationHint plate={data.plateNumber} />
                </div>
              </div>
            ) : (
              <div>
                <label htmlFor="plateNumber" className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                  Vehicle Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <input
                    id="plateNumber"
                    type="text"
                    value={data.plateNumber}
                    disabled
                    placeholder="Run OCR scan to capture"
                    className="uws-input rounded-none pr-10 font-mono text-mono-md uppercase disabled:bg-surface-low"
                  />
                  {data.ocrCompleted && (
                    <button
                      type="button"
                      onClick={handleToggleManualEdit}
                      title="Edit Manually"
                      aria-label="Edit Manually"
                      className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-primary-container hover:bg-secondary-container transition-colors duration-state ease-state"
                    >
                      <Icon name="edit" size={17} />
                    </button>
                  )}
                </div>
                <PlateValidationHint plate={data.plateNumber} />
              </div>
            )}

            {/* Manual Reason (only when manual edit is active) */}
            {data.ocrCompleted && data.isManualEdit && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 border border-border-subtle bg-surface-low">
                <div className={data.manualReasonCode === 'other' ? '' : 'sm:col-span-2'}>
                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    Manual Update Reason<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                  </label>
                  <SearchableSelect
                    value={data.manualReasonCode}
                    onChange={(val) => updateVehicle({ manualReasonCode: val })}
                    options={MANUAL_OVERRIDE_REASONS}
                    placeholder="Select reason"
                  />
                </div>

                {data.manualReasonCode === 'other' && (
                  <div>
                    <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                      Specify Reason<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                    </label>
                    <input
                      type="text"
                      value={data.manualReasonCustom}
                      onChange={(e) => updateVehicle({ manualReasonCustom: e.target.value })}
                      placeholder="Write reason"
                      className="uws-input rounded-none h-9"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Entry Reason, Transaction Type, Vehicle Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                  Entry Reason<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                </label>
                <SearchableSelect
                  value={data.entryReason}
                  onChange={(val) => updateVehicle({ entryReason: val })}
                  options={ENTRY_REASONS}
                  searchable={false}
                  hideClear
                />
              </div>

              <div>
                <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                  Transaction Type<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                </label>
                <SearchableSelect
                  value={data.transactionType}
                  onChange={(val) => updateVehicle({ transactionType: val })}
                  options={TRANSACTION_TYPES}
                  searchable={false}
                  hideClear
                />
              </div>

              <div className={data.vehicleType === 'other' ? '' : 'sm:col-span-2'}>
                <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                  Vehicle Type<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                </label>
                <SearchableSelect
                  value={data.vehicleType}
                  onChange={(val) => updateVehicle({ vehicleType: val })}
                  options={VEHICLE_TYPES}
                  placeholder="Select vehicle type"
                  hideClear
                />
              </div>

              {data.vehicleType === 'other' && (
                <div>
                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    Specify Vehicle Type<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                  </label>
                  <input
                    type="text"
                    value={data.vehicleTypeCustom}
                    onChange={(e) => updateVehicle({ vehicleTypeCustom: e.target.value })}
                    placeholder="Enter vehicle type"
                    className="uws-input rounded-none h-9"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="shrink-0 flex justify-end pt-3 border-t border-border-subtle mt-auto">
            <button
              type="button"
              onClick={handleContinue}
              className="uws-btn-primary rounded-none px-6 text-body-sm"
            >
              Next: Driver Details
              <Icon name="arrow_forward" size={18} />
            </button>
          </div>
        </section>
      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}
