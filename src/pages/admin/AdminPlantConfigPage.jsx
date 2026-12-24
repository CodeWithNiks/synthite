import React, { useState } from 'react';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { EditPlantNameDrawer } from '../../drawers/admin/EditPlantNameDrawer';
import { EditTimeThresholdsDrawer } from '../../drawers/admin/EditTimeThresholdsDrawer';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { plantConfigService, formatMinutes } from '../../services/plantConfigService';
import { ADMIN_NAV } from './adminNav';

function ToggleRow({ title, description, checked, onRequestToggle, disabled = false }) {
  return (
    <div
      className={`uws-card rounded-none p-4 sm:p-5 flex items-center justify-between gap-4 ${
        disabled ? 'opacity-50' : ''
      }`}
    >
      <div className="min-w-0">
        <div className="font-semibold text-body-md text-ink-primary">{title}</div>
        <div className="text-body-sm text-ink-secondary mt-0.5">{description}</div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onRequestToggle(!checked)}
        className={`relative inline-flex h-7 w-[52px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-state ease-state disabled:cursor-not-allowed ${
          checked ? 'bg-primary border-primary' : 'bg-[#DC2626] border-[#DC2626]'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-state ease-state ${
            checked ? 'translate-x-[26px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

export function AdminPlantConfigPage({ session }) {
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const plantId = session?.plantId || 'PLT-KAD-01';

  const [config, setConfig] = useState(() => plantConfigService.getConfig(plantId));
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [timeDrawerOpen, setTimeDrawerOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState(null);

  const handleSavePlantName = (nextName) => {
    if (!nextName.trim()) {
      showToast({
        variant: 'error',
        title: 'Plant Name Required',
        message: 'Please enter a plant name before saving.',
      });
      return;
    }

    const saved = plantConfigService.saveConfig(plantId, {
      plantName: nextName.trim(),
    });
    setConfig(saved);
    setEditDrawerOpen(false);

    showToast({
      variant: 'success',
      title: 'Plant Name Updated',
      message: `Updated plant name to ${saved.plantName}.`,
    });
  };

  const handleSaveTimeSettings = (relaxVal, suspVal, waitVal, stabVal) => {
    const relax = Number(relaxVal);
    const susp = Number(suspVal);
    const wait = Number(waitVal);
    const stab = Number(stabVal);
    const bad = (n) => !Number.isFinite(n) || n < 0;
    if (bad(relax) || bad(susp) || bad(wait) || bad(stab)) {
      showToast({
        variant: 'error',
        title: 'Invalid Time Value',
        message: 'Please enter valid non-negative minutes for all fields.',
      });
      return;
    }

    const saved = plantConfigService.saveConfig(plantId, {
      allocatedRelaxationMinutes: Math.round(relax),
      suspiciousTxnFlagMinutes: Math.round(susp),
      weighmentWaitingMinutes: wait,
      weighmentStabilisingMinutes: stab,
    });
    setConfig(saved);
    setTimeDrawerOpen(false);

    showToast({
      variant: 'success',
      title: 'Time Thresholds Updated',
      message: `Relaxation: ${saved.allocatedRelaxationMinutes} min · Suspicious Flag: ${saved.suspiciousTxnFlagMinutes} min · Weighment Waiting: ${formatMinutes(saved.weighmentWaitingMinutes)} · Stabilising: ${formatMinutes(saved.weighmentStabilisingMinutes)}.`,
    });
  };

  const handleConfirmToggle = () => {
    if (!pendingToggle) return;
    const { key, nextValue, label } = pendingToggle;
    setPendingToggle(null);

    const updates = { [key]: nextValue };
    if (key === 'weighbridgeAvailable' && !nextValue) {
      updates.weighbridgeOutsideMainGate = false;
    }

    const saved = plantConfigService.saveConfig(plantId, updates);
    setConfig(saved);

    showToast({
      variant: 'success',
      title: 'Setting Updated',
      message: `${label} ${nextValue ? 'enabled' : 'disabled'}.`,
    });
  };

  return (
    <div className="h-screen overflow-hidden bg-surface text-ink-primary flex">
      <OperatorNavDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        navItems={ADMIN_NAV}
      />

      <div className="flex-1 flex flex-col min-w-0 h-screen">
        <Navbar
          session={session}
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((v) => !v)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 lg:p-6">
          <div className="max-w-content mx-auto space-y-4">
            {/* Page Header Card */}
            <div className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-headline-lg text-ink-primary">
                  Plant Configuration
                </h1>
                <div className="font-mono text-mono-sm text-ink-secondary mt-0.5 flex flex-wrap items-center gap-2">
                  <span>PLANT: {config.plantName || 'TastePark Plant'}</span>
                  <span>·</span>
                  <span className="text-primary dark:text-primary-tint font-bold">
                    {config.plantCode || 'KAD-01'}
                  </span>
                </div>
              </div>
            </div>

            {/* Plant Details Card */}
            <section className="uws-card rounded-none p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-label-sm uppercase text-ink-secondary shrink-0">
                    Plant Name:
                  </span>
                  <span
                    className="font-semibold text-title-md text-ink-primary truncate"
                    title={config.plantName}
                  >
                    {config.plantName}
                  </span>
                </div>
                <span className="text-border-subtle shrink-0">|</span>
                <div className="flex items-baseline gap-2 min-w-0 max-w-[180px]">
                  <span className="text-label-sm uppercase text-ink-secondary shrink-0">
                    Plant Code:
                  </span>
                  <span
                    className="font-mono font-bold text-ink-secondary truncate"
                    title={config.plantCode}
                  >
                    {config.plantCode}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditDrawerOpen(true)}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
              >
                <Icon name="edit" size={16} />
                Edit
              </button>
            </section>

            {/* Time & Threshold Configuration Card */}
            <section className="uws-card rounded-none p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 min-w-0 flex-1">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-label-sm uppercase text-ink-secondary shrink-0">
                    Allocated Relaxation Time:
                  </span>
                  <span className="font-mono font-bold text-title-md text-ink-primary">
                    {config.allocatedRelaxationMinutes ?? 15} min
                  </span>
                </div>
                <span className="text-border-subtle shrink-0 hidden sm:inline">|</span>
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-label-sm uppercase text-ink-secondary shrink-0">
                    Suspicious Transaction Flag Time:
                  </span>
                  <span className="font-mono font-bold text-title-md text-ink-primary">
                    {config.suspiciousTxnFlagMinutes ?? 60} min
                  </span>
                </div>
                <span className="text-border-subtle shrink-0 hidden sm:inline">|</span>
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-label-sm uppercase text-ink-secondary shrink-0">
                    Weighment Waiting Time:
                  </span>
                  <span className="font-mono font-bold text-title-md text-ink-primary">
                    {formatMinutes(config.weighmentWaitingMinutes)}
                  </span>
                </div>
                <span className="text-border-subtle shrink-0 hidden sm:inline">|</span>
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="text-label-sm uppercase text-ink-secondary shrink-0">
                    Weighment Stabilising Time:
                  </span>
                  <span className="font-mono font-bold text-title-md text-ink-primary">
                    {formatMinutes(config.weighmentStabilisingMinutes)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setTimeDrawerOpen(true)}
                className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5 shrink-0"
              >
                <Icon name="edit" size={16} />
                Edit
              </button>
            </section>

            {/* Toggle Cards in 2 Columns */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ToggleRow
                title="Weighment Bridge Available"
                description="Enable if this plant has an operational weighment bridge for vehicle weighments."
                checked={config.weighbridgeAvailable}
                onRequestToggle={(nextValue) =>
                  setPendingToggle({
                    key: 'weighbridgeAvailable',
                    label: 'Weighment Bridge Available',
                    nextValue,
                  })
                }
              />

              <ToggleRow
                title="Weighbridge Outside Main Gate"
                description="Enable if the weighment bridge is located outside the main entry/exit gate."
                checked={config.weighbridgeOutsideMainGate}
                disabled={!config.weighbridgeAvailable}
                onRequestToggle={(nextValue) =>
                  setPendingToggle({
                    key: 'weighbridgeOutsideMainGate',
                    label: 'Weighbridge Outside Main Gate',
                    nextValue,
                  })
                }
              />

              <ToggleRow
                title="Bay Available"
                description="Enable if loading/unloading bays are available for vehicle allotment at this plant."
                checked={config.bayAvailable}
                onRequestToggle={(nextValue) =>
                  setPendingToggle({
                    key: 'bayAvailable',
                    label: 'Bay Available',
                    nextValue,
                  })
                }
              />
            </div>
          </div>
        </main>
      </div>

      <EditPlantNameDrawer
        isOpen={editDrawerOpen}
        onClose={() => setEditDrawerOpen(false)}
        plantCode={config.plantCode}
        plantName={config.plantName}
        onSave={handleSavePlantName}
      />

      <EditTimeThresholdsDrawer
        isOpen={timeDrawerOpen}
        onClose={() => setTimeDrawerOpen(false)}
        allocatedRelaxationMinutes={config.allocatedRelaxationMinutes}
        suspiciousTxnFlagMinutes={config.suspiciousTxnFlagMinutes}
        weighmentWaitingMinutes={config.weighmentWaitingMinutes}
        weighmentStabilisingMinutes={config.weighmentStabilisingMinutes}
        onSave={handleSaveTimeSettings}
      />

      <ConfirmModal
        open={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggle}
        icon="tune"
        variant="primary"
        title={
          pendingToggle
            ? `${pendingToggle.nextValue ? 'Enable' : 'Disable'} ${pendingToggle.label}?`
            : ''
        }
        description={`This will update plant infrastructure rules for ${config.plantName}.`}
      />
    </div>
  );
}
