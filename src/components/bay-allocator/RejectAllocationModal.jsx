import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../common/Icon';
import { SearchableSelect } from '../common/SearchableSelect';

export const BAY_REJECTION_REASONS = [
  { value: 'Bay Capacity Full', label: 'Bay Capacity Full' },
  { value: 'Documentation / PO Mismatch', label: 'Documentation / PO Mismatch' },
  { value: 'Vehicle Safety / Inspection Failed', label: 'Vehicle Safety / Inspection Failed' },
  { value: 'Material / Quantity Discrepancy', label: 'Material / Quantity Discrepancy' },
  { value: 'Driver Verification Failed', label: 'Driver Verification Failed' },
  { value: 'Plant Hold / Slot Unavailable', label: 'Plant Hold / Slot Unavailable' },
  { value: 'Others', label: 'Others' },
];

export function RejectAllocationModal({
  open,
  vehicleNumber,
  allottedId,
  onClose,
  onConfirm,
}) {
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setSelectedReason('');
      setCustomReason('');
      setError('');
      return undefined;
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedReason) {
      setError('Please select a rejection reason.');
      return;
    }
    if (selectedReason === 'Others' && !customReason.trim()) {
      setError('Please enter the custom reason.');
      return;
    }
    const finalReason = selectedReason === 'Others' ? customReason.trim() : selectedReason;
    onConfirm?.(finalReason);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Reject Vehicle Allocation"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl overflow-hidden animate-modal-in"
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 bg-[#DC2626] text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Icon name="block" size={20} />
            <h3 className="font-display text-title-md font-bold">Reject Vehicle Allocation</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="uws-close-btn"
            aria-label="Close reject modal"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {vehicleNumber && (
            <div className="flex items-center justify-between gap-2 text-body-sm">
              <span className="text-ink-secondary">Vehicle Number</span>
              <span className="inline-block bg-[#FACC15] text-[#0F172A] border border-[#0F172A] px-2.5 py-0.5 font-mono text-mono-sm font-bold tracking-wider">
                {vehicleNumber}
              </span>
            </div>
          )}

          {allottedId && allottedId !== '—' && (
            <div className="flex items-center justify-between gap-2 text-body-sm">
              <span className="text-ink-secondary">Allotted ID</span>
              <span className="font-mono text-mono-sm font-bold text-primary dark:text-primary-tint">
                {allottedId}
              </span>
            </div>
          )}

          <div>
            <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
              Reason for Rejection <span className="text-[#DC2626]">*</span>
            </label>
            <SearchableSelect
              value={selectedReason}
              onChange={(val) => {
                setSelectedReason(val || '');
                setError('');
              }}
              options={BAY_REJECTION_REASONS}
              placeholder="Select a reason..."
              searchPlaceholder="Search reason..."
              hideClear
              triggerClassName="!h-10"
            />
          </div>

          {selectedReason === 'Others' && (
            <div>
              <label
                htmlFor="rejectAllocationCustomReason"
                className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
              >
                Specify Reason <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="rejectAllocationCustomReason"
                type="text"
                value={customReason}
                onChange={(e) => {
                  setCustomReason(e.target.value);
                  setError('');
                }}
                placeholder="Enter rejection reason..."
                className="uws-input rounded-none h-10 text-body-sm"
              />
            </div>
          )}

          {error && <p className="text-[12px] font-medium text-[#DC2626]">{error}</p>}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-border-subtle bg-surface-low flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="h-9 px-4 rounded-none bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 transition-colors"
          >
            <Icon name="block" size={16} />
            Confirm Reject
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
