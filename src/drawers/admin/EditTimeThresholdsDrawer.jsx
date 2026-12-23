import React, { useEffect, useState } from 'react';
import { BaseDrawer } from '../common/BaseDrawer';

export function EditTimeThresholdsDrawer({
  isOpen,
  onClose,
  allocatedRelaxationMinutes,
  suspiciousTxnFlagMinutes,
  weighmentWaitingMinutes,
  weighmentStabilisingMinutes,
  onSave,
}) {
  const toDraft = (v, fallback) => {
    const n = Number(v ?? fallback);
    return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
  };
  const [draftWaiting, setDraftWaiting] = useState(toDraft(weighmentWaitingMinutes, 5 / 60));
  const [draftStabilising, setDraftStabilising] = useState(
    toDraft(weighmentStabilisingMinutes, 10 / 60)
  );
  const [draftRelaxation, setDraftRelaxation] = useState(
    String(allocatedRelaxationMinutes ?? 15)
  );
  const [draftSuspicious, setDraftSuspicious] = useState(
    String(suspiciousTxnFlagMinutes ?? 60)
  );

  useEffect(() => {
    if (isOpen) {
      setDraftRelaxation(String(allocatedRelaxationMinutes ?? 15));
      setDraftSuspicious(String(suspiciousTxnFlagMinutes ?? 60));
      setDraftWaiting(toDraft(weighmentWaitingMinutes, 5 / 60));
      setDraftStabilising(toDraft(weighmentStabilisingMinutes, 10 / 60));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isOpen,
    allocatedRelaxationMinutes,
    suspiciousTxnFlagMinutes,
    weighmentWaitingMinutes,
    weighmentStabilisingMinutes,
  ]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(draftRelaxation, draftSuspicious, draftWaiting, draftStabilising);
  };

  return (
    <BaseDrawer
      isOpen={isOpen}
      onClose={onClose}
      icon="timer"
      title="Edit Time Thresholds"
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
      <div>
        <label
          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
          htmlFor="relaxation-time-input"
        >
          Allocated Relaxation Time (Minutes)
        </label>
        <input
          id="relaxation-time-input"
          type="number"
          min="0"
          value={draftRelaxation}
          onChange={(e) => setDraftRelaxation(e.target.value)}
          placeholder="e.g. 15"
          className="uws-input rounded-none h-9 text-[13px] font-mono"
        />
      </div>

      <div>
        <label
          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
          htmlFor="suspicious-time-input"
        >
          Suspicious Transaction Flag Time (Minutes)
        </label>
        <input
          id="suspicious-time-input"
          type="number"
          min="0"
          value={draftSuspicious}
          onChange={(e) => setDraftSuspicious(e.target.value)}
          placeholder="e.g. 60"
          className="uws-input rounded-none h-9 text-[13px] font-mono"
        />
      </div>

      <div>
        <label
          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
          htmlFor="weighment-waiting-input"
        >
          Weighment Waiting Time (Minutes)
        </label>
        <input
          id="weighment-waiting-input"
          type="number"
          min="0"
          step="0.01"
          value={draftWaiting}
          onChange={(e) => setDraftWaiting(e.target.value)}
          placeholder="e.g. 0.08"
          className="uws-input rounded-none h-9 text-[13px] font-mono"
        />
        <p className="mt-1 text-[11px] text-ink-secondary">
          Delay after the micro sensor is OK before the weight machine starts capturing.
          {' '}≈ {Math.round((Number(draftWaiting) || 0) * 60)}s
        </p>
      </div>

      <div>
        <label
          className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
          htmlFor="weighment-stabilising-input"
        >
          Weighment Stabilising Time (Minutes)
        </label>
        <input
          id="weighment-stabilising-input"
          type="number"
          min="0"
          step="0.01"
          value={draftStabilising}
          onChange={(e) => setDraftStabilising(e.target.value)}
          placeholder="e.g. 0.17"
          className="uws-input rounded-none h-9 text-[13px] font-mono"
        />
        <p className="mt-1 text-[11px] text-ink-secondary">
          How long the weight must stabilise before the operator can proceed.
          {' '}≈ {Math.round((Number(draftStabilising) || 0) * 60)}s
        </p>
      </div>
    </BaseDrawer>
  );
}
