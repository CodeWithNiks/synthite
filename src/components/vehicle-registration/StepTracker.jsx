import React from 'react';
import { Icon } from '../common/Icon';

const DEFAULT_STEPS = [
  { id: 1, label: 'Vehicle Details', icon: 'directions_car' },
  { id: 2, label: 'Driver Details', icon: 'person' },
  { id: 3, label: 'Invoice Details', icon: 'receipt_long' },
];

export function StepTracker({ currentStep, steps = DEFAULT_STEPS }) {
  const progressPercent = steps.length > 1 ? ((currentStep - 1) / (steps.length - 1)) * 100 : 0;
  const edgeOffset = `${100 / (steps.length * 2)}%`;
  const spanWidth = `${100 - 100 / steps.length}%`;

  return (
    <div className="uws-card rounded-none px-4 py-4 sm:px-8 sm:py-5">
      <div
        className="relative grid max-w-[720px] mx-auto"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {/* Background Line anchored strictly between first & last icon centers */}
        <div
          className="absolute top-5 h-[2px] bg-border-subtle"
          style={{ left: edgeOffset, right: edgeOffset }}
          aria-hidden="true"
        />
        {/* Active Progress Line */}
        <div
          className="absolute top-5 h-[2px] bg-[#16A34A] transition-all duration-[350ms] ease-in-out"
          style={{
            left: edgeOffset,
            width: `calc(${spanWidth} * ${progressPercent / 100})`,
          }}
          aria-hidden="true"
        />

        {steps.map((step) => {
          const isActive = step.id === currentStep;
          const isCompleted = step.id < currentStep;

          return (
            <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
              <span
                className={`w-10 h-10 flex items-center justify-center border transition-colors duration-state ease-state ${
                  isCompleted
                    ? 'bg-[#16A34A] text-white border-[#16A34A]'
                    : isActive
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-surface-bright text-ink-secondary border-border-subtle'
                }`}
              >
                <Icon name={isCompleted ? 'check' : step.icon} size={20} />
              </span>
              <span
                className={`text-label-lg text-center ${
                  isCompleted
                    ? 'text-[#166534] font-semibold'
                    : isActive
                      ? 'text-primary font-semibold'
                      : 'text-ink-secondary'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
