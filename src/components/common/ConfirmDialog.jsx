import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export function ConfirmDialog({
  isOpen,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="fixed inset-0" onClick={onCancel} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[380px] bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 space-y-5 animate-modal-in">
        <div className="text-center space-y-1.5">
          <h2 id="confirm-dialog-title" className="font-display text-headline-md text-ink-primary font-bold">
            {title}
          </h2>
          {message && (
            <p className="text-body-sm text-ink-secondary">{message}</p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="uws-btn-primary rounded-none h-9 px-4 text-body-sm inline-flex items-center gap-1.5"
          >
            <Icon name="restart_alt" size={16} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
