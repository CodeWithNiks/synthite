import React, { useEffect, useState } from 'react';
import { BaseDrawer } from '../common/BaseDrawer';

export function EditBayRelaxationDrawer({ isOpen, onClose, bay, onSave }) {
  const [beforeMin, setBeforeMin] = useState('30');
  const [afterMin, setAfterMin] = useState('30');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && bay) {
      setBeforeMin(String(bay.relaxationBeforeMin ?? 30));
      setAfterMin(String(bay.relaxationAfterMin ?? 30));
      setError('');
    }
  }, [isOpen, bay]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const beforeVal = Number(beforeMin);
    const afterVal = Number(afterMin);
    if (
      beforeMin.trim() === '' ||
      afterMin.trim() === '' ||
      !Number.isFinite(beforeVal) ||
      beforeVal < 0 ||
      !Number.isFinite(afterVal) ||
      afterVal < 0
    ) {
      setError('Enter valid non-negative minutes for both fields.');
      return;
    }
    onSave({
      bayId: bay.bayId,
      relaxationBeforeMin: Math.round(beforeVal),
      relaxationAfterMin: Math.round(afterVal),
    });
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="schedule"
      title={bay ? `Edit Relaxation Time — ${bay.bayId}` : 'Edit Relaxation Time'}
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
          <button
            type="submit"
            className="uws-btn-primary rounded-none h-9 px-4 text-body-sm"
          >
            Save
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {bay && (
          <div className="p-3 bg-surface-low border border-border-subtle">
            <div className="font-mono text-mono-sm font-bold text-primary dark:text-primary-tint">
              {bay.bayId}
            </div>
            <div className="text-body-sm font-medium text-ink-primary mt-0.5">
              {bay.bayName}
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="relaxationBeforeMin"
            className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
          >
            Before Allocated Time (Minutes)
          </label>
          <input
            id="relaxationBeforeMin"
            type="text"
            inputMode="numeric"
            value={beforeMin}
            onChange={(e) => {
              setBeforeMin(e.target.value.replace(/\D/g, ''));
              setError('');
            }}
            className="uws-input rounded-none font-mono text-mono-md"
            placeholder="30"
          />
        </div>

        <div>
          <label
            htmlFor="relaxationAfterMin"
            className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
          >
            After Allocation Time (Minutes)
          </label>
          <input
            id="relaxationAfterMin"
            type="text"
            inputMode="numeric"
            value={afterMin}
            onChange={(e) => {
              setAfterMin(e.target.value.replace(/\D/g, ''));
              setError('');
            }}
            className="uws-input rounded-none font-mono text-mono-md"
            placeholder="30"
          />
        </div>

        {error && (
          <div className="p-2.5 bg-[#DC2626] text-white text-body-sm font-medium">
            {error}
          </div>
        )}
      </div>
    </BaseDrawer>
  );
}
