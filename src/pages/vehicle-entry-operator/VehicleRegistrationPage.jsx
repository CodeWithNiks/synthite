import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { DriverStep } from '../../components/vehicle-registration/DriverStep';
import { InvoiceStep } from '../../components/vehicle-registration/InvoiceStep';
import { VehicleStep } from '../../components/vehicle-registration/VehicleStep';
import {
  createInitialRegistration,
  VEHICLE_TYPES,
} from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';

export function VehicleRegistrationPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [formState, setFormState] = useState(() => createInitialRegistration());
  const leaveGuard = useLeaveGuard({
    label: 'registration',
    fallbackPath: '/vehicle-entry-operator/home',
  });

  const performReset = () => {
    setFormState(createInitialRegistration());
    setCurrentStep(1);
    showToast({
      variant: 'info',
      title: 'New Registration',
      message: 'Cleared form for a new vehicle registration.',
    });
  };

  const requestReset = () => {
    leaveGuard.confirm({
      title: 'Cancel Current Registration?',
      description: 'Do you want to cancel the current registration and start a new one?',
      confirmLabel: 'Yes, Start New',
      onConfirm: performReset,
    });
  };

  const requestGoToReentry = () => {
    leaveGuard.confirm({
      title: 'Cancel Current Registration?',
      description: 'Do you want to cancel the current registration and go to Add Re-entry?',
      confirmLabel: 'Yes, Go to Re-entry',
      onConfirm: () => {
        leaveGuard.allowLeave();
        navigate('/vehicle-entry-operator/re-entry');
      },
    });
  };

  const requestGoToListing = () => {
    leaveGuard.confirm({
      title: 'Cancel Current Registration?',
      description: 'Do you want to cancel the current registration and go to Vehicle Listing?',
      confirmLabel: 'Yes, Go to Listing',
      onConfirm: () => {
        leaveGuard.allowLeave();
        navigate('/vehicle-entry-operator/vehicle-listing');
      },
    });
  };

  const handleSubmitRegistration = () => {
    const typeOpt = VEHICLE_TYPES.find((t) => t.value === formState.vehicle.vehicleType);
    const vehicleTypeLabel =
      formState.vehicle.vehicleType === 'other'
        ? formState.vehicle.vehicleTypeCustom
        : typeOpt?.label || formState.vehicle.vehicleType;

    const saved = vehicleRegistrationService.saveRegistration(
      {
        ...formState,
        vehicle: {
          ...formState.vehicle,
          vehicleTypeLabel,
        },
      },
      session
    );

    showToast({
      variant: 'success',
      title: 'Vehicle Registered',
      message: `${saved.vehicleNumber} saved (${saved.txnNumber}).`,
    });

    leaveGuard.allowLeave();
    setFormState(createInitialRegistration());
    setCurrentStep(1);
    navigate('/vehicle-entry-operator/vehicle-listing');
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
                { id: 1, label: 'Vehicle Details', icon: 'directions_car' },
                { id: 2, label: 'Driver Details', icon: 'person' },
                { id: 3, label: 'Invoice Details', icon: 'receipt_long' },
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
                    {idx < 2 && (
                      <span
                        className={`w-16 sm:w-24 h-[2px] shrink-0 ${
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
              <VehicleStep
                data={formState.vehicle}
                onChange={(vehicle) => setFormState((prev) => ({ ...prev, vehicle }))}
                onReset={requestReset}
                onGoToReentry={requestGoToReentry}
                onGoToListing={requestGoToListing}
                onNext={() => setCurrentStep(2)}
              />
            )}

            {currentStep === 2 && (
              <DriverStep
                plateNumber={formState.vehicle.plateNumber}
                data={formState.driver}
                onChange={(driver) => setFormState((prev) => ({ ...prev, driver }))}
                onReset={requestReset}
                onGoToReentry={requestGoToReentry}
                onNext={() => setCurrentStep(3)}
              />
            )}

            {currentStep === 3 && (
              <InvoiceStep
                entryReason={formState.vehicle.entryReason}
                transactionType={formState.vehicle.transactionType}
                invoices={formState.invoices}
                onChange={(invoices) => setFormState((prev) => ({ ...prev, invoices }))}
                onReset={requestReset}
                onSecondaryAction={requestGoToReentry}
                secondaryLabel="Add New Re-entry"
                secondaryIcon="replay"
                onSubmit={handleSubmitRegistration}
              />
            )}
          </div>
        </div>
      </main>

      {leaveGuard.dialog}
    </div>
  );
}
