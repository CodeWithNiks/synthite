import React, { useState } from 'react';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { Icon } from '../../components/common/Icon';
import { Navbar } from '../../components/common/Navbar';
import { useToast } from '../../components/common/Toast';
import { EditOperatorConfigDrawer } from '../../drawers/admin/EditOperatorConfigDrawer';
import { EditPlantNameDrawer } from '../../drawers/admin/EditPlantNameDrawer';
import { OperatorNavDrawer } from '../../drawers/common/OperatorNavDrawer';
import { useDrawerState } from '../../hooks/useDrawerState';
import { plantConfigService } from '../../services/plantConfigService';
import { ADMIN_NAV } from './adminNav';
import { OPERATOR_CONFIG, fieldDisplay } from './plantConfigSchema';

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

function SectionHeading({ icon, title, sub }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2 pt-2">
      <h2 className="flex items-center gap-2 font-display text-headline-md font-bold text-ink-primary">
        <Icon name={icon} size={20} className="text-primary dark:text-primary-tint" />
        {title}
      </h2>
      {sub && <span className="font-mono text-mono-sm text-ink-secondary">{sub}</span>}
    </div>
  );
}

/** On / off switch (blue = on, red = off). Read-only unless `onChange` is given. */
function Switch({ checked, onChange, id, label }) {
  const readOnly = !onChange;
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-readonly={readOnly}
      tabIndex={readOnly ? -1 : 0}
      onClick={readOnly ? undefined : () => onChange(!checked)}
      title={readOnly ? 'Click Edit to change' : undefined}
      className={`relative inline-flex h-7 w-[52px] shrink-0 items-center rounded-full border transition-colors duration-state ease-state ${
        readOnly ? 'cursor-default' : 'cursor-pointer'
      } ${checked ? 'bg-primary border-primary' : 'bg-[#DC2626] border-[#DC2626]'}`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-state ease-state ${
          checked ? 'translate-x-[26px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

/**
 * One operator's settings as an accordion. Clicking Edit opens the configuration drawer.
 */
function OperatorConfigAccordion({ section, config, open, onToggleOpen, onEdit }) {
  return (
    <section className="uws-card rounded-none overflow-hidden">
      <header className="bg-primary text-primary-foreground px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          className="flex-1 min-w-0 flex items-center gap-2 text-left h-9"
        >
          <Icon name={section.icon} size={20} />
          <h3 className="font-display text-title-md font-bold truncate">{section.title}</h3>
          <span className="font-mono text-mono-sm text-primary-tint shrink-0">
            {section.fields.length} SETTINGS
          </span>
          <Icon name={open ? 'expand_less' : 'expand_more'} size={22} className="ml-auto shrink-0" />
        </button>
        {open && (
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${section.title}`}
            title="Edit"
            className="h-7 w-7 inline-flex items-center justify-center rounded-none bg-white text-primary hover:bg-white/90 transition-colors shrink-0"
          >
            <Icon name="edit" size={16} />
          </button>
        )}
      </header>

      {open && (
        <dl className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 px-4 py-1">
          {section.fields.map((f) => {
            const id = `cfg-${f.key}`;
            const value = config[f.key];
            return (
              <div key={f.key} className="flex items-center justify-between gap-3 py-3">
                <dt className="min-w-0">
                  <label htmlFor={id} className="block text-[13px] font-semibold text-ink-primary truncate" title={f.label}>
                    {f.label}
                  </label>
                  <div className="text-[11.5px] truncate text-ink-secondary" title={f.help}>
                    {f.help}
                  </div>
                </dt>
                <dd className="shrink-0">
                  {f.type === 'toggle' ? (
                    <Switch id={id} label={f.label} checked={Boolean(value)} />
                  ) : (
                    <span className="font-mono text-[13px] font-bold text-ink-primary">{fieldDisplay(f, value)}</span>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}

export function AdminPlantConfigPage({ session }) {
  const { showToast } = useToast();
  const [isDrawerOpen, setIsDrawerOpen] = useDrawerState();
  const plantId = session?.plantId || 'PLT-KAD-01';

  const [config, setConfig] = useState(() => plantConfigService.getConfig(plantId));
  const [editDrawerOpen, setEditDrawerOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState(null);
  const [openKeys, setOpenKeys] = useState(() => new Set([OPERATOR_CONFIG[0].key]));
  const [editingKey, setEditingKey] = useState(null);
  const [pendingSave, setPendingSave] = useState(null); // { section, values }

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

  // Operator settings: Edit → Done → confirmation → save.
  const changedFields = pendingSave
    ? pendingSave.section.fields.filter((f) => pendingSave.values[f.key] !== config[f.key])
    : [];

  const handleConfirmSave = () => {
    if (!pendingSave) return;
    const { section, values } = pendingSave;
    const saved = plantConfigService.saveConfig(plantId, values);
    setConfig(saved);
    setPendingSave(null);
    setEditingKey(null);
    showToast({
      variant: 'success',
      title: `${section.title} Settings Saved`,
      message: changedFields.length
        ? changedFields.map((f) => `${f.label}: ${fieldDisplay(f, values[f.key])}`).join(' · ')
        : 'No values changed.',
    });
  };

  const toggleOpen = (key) =>
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const editingSection = OPERATOR_CONFIG.find((sec) => sec.key === editingKey) || null;
  const totalFields = OPERATOR_CONFIG.reduce((n, sec) => n + sec.fields.length, 0);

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
                  <span>·</span>
                  <span>
                    {OPERATOR_CONFIG.length} OPERATORS · {totalFields} SETTINGS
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
                aria-label="Edit Plant Details"
                title="Edit"
                className="h-7 w-7 inline-flex items-center justify-center rounded-none bg-white text-primary border border-border-subtle hover:bg-surface-low transition-colors shrink-0"
              >
                <Icon name="edit" size={16} />
              </button>
            </section>

            {/* Plant infrastructure */}
            <SectionHeading icon="factory" title="Plant Infrastructure" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

            {/* Operator configuration */}
            <SectionHeading icon="tune" title="Operator Configuration" />
            <div className="space-y-3">
              {OPERATOR_CONFIG.map((section) => (
                <OperatorConfigAccordion
                  key={section.key}
                  section={section}
                  config={config}
                  open={openKeys.has(section.key)}
                  onToggleOpen={() => toggleOpen(section.key)}
                  onEdit={() => setEditingKey(section.key)}
                />
              ))}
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

      <EditOperatorConfigDrawer
        isOpen={Boolean(editingSection)}
        onClose={() => setEditingKey(null)}
        section={editingSection}
        config={config}
        onSave={(section, values) => {
          setEditingKey(null);
          const changes = section.fields.filter((fld) => values[fld.key] !== config[fld.key]);
          if (!changes.length) return;
          setPendingSave({ section, values });
        }}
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

      <ConfirmModal
        open={Boolean(pendingSave)}
        onClose={() => setPendingSave(null)}
        onConfirm={handleConfirmSave}
        icon={pendingSave?.section.icon || 'tune'}
        variant="primary"
        confirmLabel="Save Settings"
        title={pendingSave ? `Save ${pendingSave.section.title} settings?` : ''}
        description={
          changedFields.length
            ? `${changedFields.length} setting(s) will change for ${config.plantName}. Operators see the new rules on their next screen load.`
            : 'No values were changed.'
        }
      >
        {changedFields.length > 0 && (
          <ul className="mt-3 space-y-1.5 text-left">
            {changedFields.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-3 text-[12.5px] border-b border-border-subtle pb-1.5">
                <span className="font-semibold text-ink-primary">{f.label}</span>
                <span className="font-mono text-ink-secondary">
                  {fieldDisplay(f, config[f.key])} → <strong className="text-ink-primary">{fieldDisplay(f, pendingSave.values[f.key])}</strong>
                </span>
              </li>
            ))}
          </ul>
        )}
      </ConfirmModal>

    </div>
  );
}
