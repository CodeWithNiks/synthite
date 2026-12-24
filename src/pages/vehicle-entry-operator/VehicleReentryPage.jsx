import React, { useState } from 'react';
import { PlateValidationHint } from '../../components/common/PlateValidationHint';
import { useNavigate } from 'react-router-dom';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { Icon } from '../../components/common/Icon';
import { ImagePreviewModal } from '../../components/common/ImagePreviewModal';
import { Navbar } from '../../components/common/Navbar';
import { SearchableSelect } from '../../components/common/SearchableSelect';
import { useToast } from '../../components/common/Toast';
import { InvoiceStep } from '../../components/vehicle-registration/InvoiceStep';
import { StepTracker } from '../../components/vehicle-registration/StepTracker';
import {
  createEmptyInvoice,
  MANUAL_OVERRIDE_REASONS,
} from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { useFingerprint } from '../../components/common/FingerprintScanner';

const REENTRY_STEPS = [
  { id: 1, label: 'Vehicle Re-entry Scan', icon: 'directions_car' },
  { id: 2, label: 'New Invoice Scan', icon: 'receipt_long' },
];

function createInitialReentry() {
  return {
    ocrCompleted: false,
    ocrPlateNumber: '',
    plateNumber: '',
    plateImageDataUrl: '',
    plateCroppedDataUrl: '',
    isManualEdit: false,
    manualReasonCode: '',
    manualReasonCustom: '',
    matchedRecord: null,
    eligibilityError: '',
  };
}

export function VehicleReentryPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();
  const [currentStep, setCurrentStep] = useState(1);
  const [isScanning, setIsScanning] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [vehicleState, setVehicleState] = useState(() => createInitialReentry());
  const [invoices, setInvoices] = useState(() => [createEmptyInvoice()]);
  const leaveGuard = useLeaveGuard({
    label: 're-entry',
    fallbackPath: '/vehicle-entry-operator/home',
    allowPaths: ['/vehicle-entry-operator/vehicle-listing'],
  });

  const updateVehicle = (patch) => {
    setVehicleState((prev) => ({ ...prev, ...patch }));
  };

  const performReset = () => {
    setVehicleState(createInitialReentry());
    setInvoices([createEmptyInvoice()]);
    setCurrentStep(1);
    showToast({
      variant: 'info',
      title: 'New Re-entry',
      message: 'Cleared form for a new vehicle re-entry.',
    });
  };

  const handleReset = () => {
    leaveGuard.confirm({
      title: 'Cancel Current Re-entry?',
      description: 'Do you want to cancel the current re-entry and start a new one?',
      confirmLabel: 'Yes, Start New',
      onConfirm: performReset,
    });
  };

  const handleGoToAddVehicle = () => {
    leaveGuard.confirm({
      title: 'Cancel Current Re-entry?',
      description: 'Do you want to cancel the current re-entry and go to Add New Vehicle?',
      confirmLabel: 'Yes, Add New Vehicle',
      onConfirm: () => {
        leaveGuard.allowLeave();
        navigate('/vehicle-entry-operator/vehicle-registration');
      },
    });
  };

  const verifyEligibility = (plate) => {
    const check = vehicleRegistrationService.checkReentryEligibility(plate);
    if (!check.eligible) {
      updateVehicle({ matchedRecord: null, eligibilityError: check.reason });
      return null;
    }
    updateVehicle({ matchedRecord: check.record, eligibilityError: '' });
    return check.record;
  };

  const handleScanPlate = async () => {
    setIsScanning(true);
    try {
      const result = await vehicleRegistrationService.runDemoPlateOcr({ useAnpr: true });
      const check = vehicleRegistrationService.checkReentryEligibility(result.plateNumber);

      setVehicleState({
        ocrCompleted: true,
        ocrPlateNumber: result.plateNumber,
        plateNumber: result.plateNumber,
        plateImageDataUrl: result.imageDataUrl,
        plateCroppedDataUrl: result.plateCroppedDataUrl,
        isManualEdit: false,
        manualReasonCode: '',
        manualReasonCustom: '',
        matchedRecord: check.eligible ? check.record : null,
        eligibilityError: check.eligible ? '' : check.reason,
      });

      if (!check.eligible) {
        showToast({
          variant: 'error',
          title: 'Re-entry Not Allowed',
          message: check.reason,
        });
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleToggleManualEdit = async () => {
    if (!vehicleState.ocrCompleted) return;
    const nextManual = !vehicleState.isManualEdit;
    if (nextManual) {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize manual plate edit',
      });
    }
    const nextPlate = nextManual ? vehicleState.plateNumber : vehicleState.ocrPlateNumber;
    const check = vehicleRegistrationService.checkReentryEligibility(nextPlate);

    updateVehicle({
      isManualEdit: nextManual,
      plateNumber: nextPlate,
      manualReasonCode: nextManual ? vehicleState.manualReasonCode : '',
      manualReasonCustom: nextManual ? vehicleState.manualReasonCustom : '',
      matchedRecord: check.eligible ? check.record : null,
      eligibilityError: check.eligible ? '' : check.reason,
    });
  };

  const handlePlateChange = (value) => {
    const upper = value.toUpperCase();
    const check = vehicleRegistrationService.checkReentryEligibility(upper);
    updateVehicle({
      plateNumber: upper,
      matchedRecord: check.eligible ? check.record : null,
      eligibilityError: check.eligible ? '' : check.reason,
    });
  };

  const handleNextToInvoice = () => {
    if (!vehicleState.ocrCompleted || !vehicleState.plateNumber.trim()) {
      showToast({
        variant: 'warning',
        title: 'Scan Required',
        message: 'Scan the vehicle number plate first.',
      });
      return;
    }

    if (vehicleState.isManualEdit) {
      if (!vehicleState.manualReasonCode) {
        showToast({
          variant: 'warning',
          title: 'Reason Required',
          message: 'Select a reason for manual plate update.',
        });
        return;
      }
      if (vehicleState.manualReasonCode === 'other' && !vehicleState.manualReasonCustom.trim()) {
        showToast({
          variant: 'warning',
          title: 'Reason Required',
          message: 'Enter the custom reason for manual update.',
        });
        return;
      }
    }

    const record = verifyEligibility(vehicleState.plateNumber);
    if (!record) {
      showToast({
        variant: 'error',
        title: 'Cannot Proceed',
        message: 'Vehicle has not been called for re-entry from the Exit Gate.',
      });
      return;
    }

    setCurrentStep(2);
  };

  const handleSubmitReentry = () => {
    if (!vehicleState.matchedRecord) return;
    const updated = vehicleRegistrationService.saveReentry(
      vehicleState.matchedRecord.id,
      invoices[0]
    );
    showToast({
      variant: 'success',
      title: 'Re-entry Recorded',
      message: `New invoice added for ${updated.vehicleNumber} (${updated.txnNumber}).`,
    });
    leaveGuard.allowLeave();
    navigate(`/vehicle-entry-operator/vehicle-listing/${updated.id}`);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-surface text-ink-primary flex flex-col">
      <Navbar session={session} />

      <main className="flex-1 min-w-0 min-h-0 overflow-y-auto lg:overflow-hidden p-3 sm:p-4 flex flex-col">
        <div className="max-w-content w-full mx-auto flex-1 min-h-0 flex flex-col gap-2">
          {/* Centered Step Tracker (Icon Container + Bold Slim Connecting Line + Text Below) */}
          <div className="shrink-0 flex items-start justify-center pt-0.5 pb-5">
            <div className="inline-flex items-center">
              {[
                { id: 1, label: 'Re-entry Scan', icon: 'directions_car' },
                { id: 2, label: 'New Invoice', icon: 'receipt_long' },
              ].map((s, idx) => {
                const active = currentStep === s.id;
                const done = currentStep > s.id;
                return (
                  <React.Fragment key={s.id}>
                    <div className="relative flex flex-col items-center shrink-0">
                      <div
                        className={`w-8 h-8 flex items-center justify-center border ${
                          active
                            ? 'bg-primary text-primary-foreground border-primary'
                            : done
                              ? 'bg-[#16A34A] text-white border-[#16A34A]'
                              : 'bg-surface-bright text-ink-secondary border-border-subtle'
                        }`}
                      >
                        <Icon name={s.icon} size={17} />
                      </div>
                      <span
                        className={`absolute top-9 left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold leading-tight text-center ${
                          active
                            ? 'text-primary dark:text-primary-tint'
                            : done
                              ? 'text-[#16A34A]'
                              : 'text-ink-secondary'
                        }`}
                      >
                        {s.label}
                      </span>
                    </div>
                    {idx < 1 && (
                      <span
                        className={`w-20 sm:w-28 h-[2px] shrink-0 ${
                          done ? 'bg-[#16A34A]' : 'bg-[#64748B] dark:bg-[#94A3B8]'
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col overflow-y-auto lg:overflow-hidden">
            {currentStep === 1 && (
              <section className="uws-card rounded-none p-4 space-y-4 animate-surface-enter">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <h2 className="font-display text-title-lg text-ink-primary">
                    Vehicle Re-entry
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate('/vehicle-entry-operator/vehicle-listing')}
                      className="uws-btn-primary rounded-none px-3 text-body-sm"
                    >
                      <Icon name="receipt_long" size={16} />
                      Vehicle Listing
                    </button>
                    <button
                      type="button"
                      onClick={handleGoToAddVehicle}
                      className="uws-btn-secondary rounded-none px-3 text-body-sm"
                    >
                      <Icon name="add" size={16} />
                      Add New Vehicle
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="h-9 px-3 rounded-none bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 shadow-sm transition-all duration-state ease-state"
                    >
                      <Icon name="replay" size={16} />
                      Add New Re-entry
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Left: OCR Camera (Full Vehicle + Number Plate) */}
                  <div className="lg:col-span-5 border border-border-subtle bg-surface p-3 space-y-2.5">
                    <div className="h-[190px] xl:h-[220px] bg-ink-primary flex items-center justify-center overflow-hidden border border-border-subtle">
                      {vehicleState.plateImageDataUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewImage({
                              src: vehicleState.plateImageDataUrl,
                              title: `Full Vehicle — ${vehicleState.plateNumber}`,
                            })
                          }
                          className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <img
                            src={vehicleState.plateImageDataUrl}
                            alt="Full vehicle"
                            className="w-full h-full object-contain"
                          />
                        </button>
                      ) : (
                        <div className="text-center text-surface-low/80 space-y-1">
                          <Icon name="photo_camera" size={32} />
                          <div className="font-mono text-mono-sm uppercase">ANPR Camera Ready</div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="text-label-sm uppercase text-ink-secondary">Number Plate</div>
                      <div className="w-full h-14 bg-[#0F172A] border border-border-subtle flex items-center justify-center overflow-hidden">
                        {vehicleState.plateCroppedDataUrl ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewImage({
                                src: vehicleState.plateCroppedDataUrl,
                                title: `Number Plate — ${vehicleState.ocrPlateNumber}`,
                              })
                            }
                            className="w-full h-full focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                          >
                            <img
                              src={vehicleState.plateCroppedDataUrl}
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
                    </div>

                    <button
                      type="button"
                      onClick={handleScanPlate}
                      disabled={isScanning}
                      className="w-full uws-btn-primary rounded-none text-body-sm"
                    >
                      <Icon
                        name={vehicleState.ocrCompleted ? 'refresh' : 'photo_camera'}
                        size={18}
                      />
                      {isScanning
                        ? 'Scanning...'
                        : vehicleState.ocrCompleted
                          ? 'Retake Scan'
                          : 'Scan Vehicle'}
                    </button>
                  </div>

                  {/* Right: Plate Input + Manual Edit + Exit Gate Eligibility Status */}
                  <div className="lg:col-span-7 space-y-4">
                    {vehicleState.ocrCompleted && vehicleState.isManualEdit ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                            OCR Scanned Number
                          </label>
                          <input
                            type="text"
                            value={vehicleState.ocrPlateNumber}
                            disabled
                            className="uws-input rounded-none font-mono text-mono-md uppercase bg-surface-low text-ink-secondary"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="reentryPlate"
                            className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                          >
                            Updated Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                          </label>
                          <div className="relative">
                            <input
                              id="reentryPlate"
                              type="text"
                              value={vehicleState.plateNumber}
                              onChange={(e) => handlePlateChange(e.target.value)}
                              placeholder="Enter updated number"
                              className="uws-input rounded-none pr-10 font-mono text-mono-md uppercase"
                            />
                            <button
                              type="button"
                              onClick={handleToggleManualEdit}
                              title="Revert"
                              aria-label="Revert"
                              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-primary-container hover:bg-secondary-container"
                            >
                              <Icon name="undo" size={17} />
                            </button>
                          </div>
                          <PlateValidationHint plate={vehicleState.plateNumber} />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label
                          htmlFor="reentryPlate"
                          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                        >
                          Vehicle Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="reentryPlate"
                            type="text"
                            value={vehicleState.plateNumber}
                            disabled
                            placeholder="Run OCR scan to capture"
                            className="uws-input rounded-none pr-10 font-mono text-mono-md uppercase disabled:bg-surface-low"
                          />
                          {vehicleState.ocrCompleted && (
                            <button
                              type="button"
                              onClick={handleToggleManualEdit}
                              title="Edit Manually"
                              aria-label="Edit Manually"
                              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-primary-container hover:bg-secondary-container"
                            >
                              <Icon name="edit" size={17} />
                            </button>
                          )}
                        </div>
                        <PlateValidationHint plate={vehicleState.plateNumber} />
                      </div>
                    )}

                    {vehicleState.ocrCompleted && vehicleState.isManualEdit && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 border border-border-subtle bg-secondary-container/40">
                        <div
                          className={
                            vehicleState.manualReasonCode === 'other' ? '' : 'sm:col-span-2'
                          }
                        >
                          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                            Manual Update Reason
                          </label>
                          <SearchableSelect
                            value={vehicleState.manualReasonCode}
                            onChange={(val) => updateVehicle({ manualReasonCode: val })}
                            options={MANUAL_OVERRIDE_REASONS}
                            placeholder="Select reason"
                          />
                        </div>

                        {vehicleState.manualReasonCode === 'other' && (
                          <div>
                            <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                              Specify Reason
                            </label>
                            <input
                              type="text"
                              value={vehicleState.manualReasonCustom}
                              onChange={(e) =>
                                updateVehicle({ manualReasonCustom: e.target.value })
                              }
                              placeholder="Write reason"
                              className="uws-input rounded-none h-9"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Exit Gate Re-entry Verification Result */}
                    {vehicleState.ocrCompleted && vehicleState.eligibilityError && (
                      <div className="p-3.5 border border-[#DC2626] bg-gradient-to-r from-[#DC2626] to-[#B91C1C] text-white flex items-start gap-2.5 text-body-sm">
                        <Icon
                          name="block"
                          size={19}
                          className="shrink-0 mt-0.5"
                        />
                        <span>{vehicleState.eligibilityError}</span>
                      </div>
                    )}

                    {vehicleState.ocrCompleted && vehicleState.matchedRecord && (
                      <div className="p-3.5 border border-[#16A34A] bg-gradient-to-r from-[#16A34A] to-[#15803D] text-white flex items-start gap-2.5 text-body-sm">
                        <Icon
                          name="check_circle"
                          size={19}
                          className="shrink-0 mt-0.5"
                        />
                        <div>
                          <div className="font-semibold">
                            Exit Gate Re-entry Approved — {vehicleState.matchedRecord.txnNumber}
                          </div>
                          <div>
                            Driver: {vehicleState.matchedRecord.driverName} ·{' '}
                            {vehicleState.matchedRecord.vehicleTypeLabel}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={handleNextToInvoice}
                    disabled={!vehicleState.matchedRecord}
                    className="uws-btn-primary rounded-none px-6"
                  >
                    Next: Scan New Invoice
                    <Icon name="arrow_forward" size={18} />
                  </button>
                </div>
              </section>
            )}

            {currentStep === 2 && vehicleState.matchedRecord && (
              <InvoiceStep
                entryReason={vehicleState.matchedRecord.entryReason}
                transactionType={vehicleState.matchedRecord.transactionType}
                invoices={invoices}
                onChange={setInvoices}
                onReset={handleReset}
                onSecondaryAction={handleGoToAddVehicle}
                secondaryLabel="Add New Vehicle"
                secondaryIcon="add"
                onSubmit={handleSubmitReentry}
                allowMultiple={false}
                submitLabel="Submit Re-entry"
                resetLabel="Add New Re-entry"
                resetIcon="replay"
              />
            )}
          </div>
        </div>
      </main>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />

      {leaveGuard.dialog}
    </div>
  );
}
