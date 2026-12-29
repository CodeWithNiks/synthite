import React, { useEffect, useState } from 'react';
import { BaseDrawer } from '../common/BaseDrawer';

const draftFrom = (section, config) => {
  const next = {};
  if (!section) return next;
  section.fields.forEach((f) => {
    next[f.key] = f.type === 'toggle' ? Boolean(config[f.key]) : String(config[f.key] ?? '');
  });
  return next;
};

export function EditOperatorConfigDrawer({ isOpen, onClose, section, config, onSave }) {
  const [activeSection, setActiveSection] = useState(section);
  const [draft, setDraft] = useState(() => draftFrom(section, config));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen && section) {
      setActiveSection(section);
      setDraft(draftFrom(section, config));
      setErrors({});
    }
  }, [isOpen, section, config]);

  const currentSection = section || activeSection;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentSection) return;

    const nextErrors = {};
    const values = {};
    currentSection.fields.forEach((f) => {
      if (f.type === 'toggle') {
        values[f.key] = Boolean(draft[f.key]);
        return;
      }
      const raw = String(draft[f.key] ?? '').trim();
      const n = Number(raw);
      if (raw === '' || !Number.isFinite(n)) {
        nextErrors[f.key] = 'Enter a valid number.';
      } else if (n < f.min || n > f.max) {
        nextErrors[f.key] = `Must be between ${f.min} and ${f.max} ${f.unit}.`;
      } else {
        values[f.key] = f.step >= 1 ? Math.round(n) : n;
      }
    });

    setErrors(nextErrors);
    if (!Object.keys(nextErrors).length) {
      onSave(currentSection, values);
    }
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon={currentSection?.icon || 'tune'}
      title={currentSection ? `Edit ${currentSection.title}` : 'Edit Configuration'}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            Cancel
          </button>
          <button type="submit" className="uws-btn-primary rounded-none h-9 px-4 text-body-sm">
            Save
          </button>
        </>
      }
    >
      {currentSection?.fields.map((f) => {
        const id = `drawer-cfg-${f.key}`;
        const value = draft[f.key];
        const error = errors[f.key];

        if (f.type === 'toggle') {
          const checked = Boolean(value);
          return (
            <div key={f.key} className="flex items-center justify-between gap-3 py-1">
              <div className="min-w-0">
                <label
                  htmlFor={id}
                  className="block text-label-sm uppercase font-bold text-ink-secondary mb-0.5"
                >
                  {f.label}
                </label>
                <p className="text-[11.5px] text-ink-secondary">{f.help}</p>
              </div>
              <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={f.label}
                onClick={() => setDraft((d) => ({ ...d, [f.key]: !checked }))}
                className={`relative inline-flex h-7 w-[52px] shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-state ease-state ${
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

        return (
          <div key={f.key}>
            <label
              htmlFor={id}
              className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
            >
              {f.label}
            </label>
            <div className="flex items-stretch">
              <input
                id={id}
                type="text"
                inputMode="decimal"
                value={value ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                className={`uws-input rounded-none h-9 flex-1 text-[13px] font-mono ${
                  error ? 'border-[#DC2626]' : ''
                }`}
              />
              <span className="h-9 px-3 inline-flex items-center border border-l-0 border-border-subtle bg-surface-low font-mono text-[11.5px] font-bold text-ink-secondary shrink-0">
                {f.unit}
              </span>
            </div>
            <p className={`text-[11.5px] mt-1 ${error ? 'text-[#DC2626] font-semibold' : 'text-ink-secondary'}`}>
              {error || f.help}
            </p>
          </div>
        );
      })}
    </BaseDrawer>
  );
}
