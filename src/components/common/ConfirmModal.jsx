import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

const VARIANT_STYLES = {
  primary: {
    badge: 'text-primary dark:text-primary-tint',
    confirmBtn: 'uws-btn-primary rounded-none h-9 px-4 text-body-sm',
  },
  warning: {
    badge: 'text-[#D97706] dark:text-[#FBBF24]',
    confirmBtn: 'uws-btn-primary rounded-none h-9 px-4 text-body-sm',
  },
  danger: {
    badge: 'text-[#DC2626] dark:text-[#F87171]',
    confirmBtn:
      'h-9 px-4 text-body-sm font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors',
  },
};

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  icon = 'info',
  variant = 'primary',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  children,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.primary;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md bg-surface-bright border border-border-subtle rounded-none shadow-2xl p-6 text-center space-y-5 animate-modal-in">
        <div className={`mx-auto flex items-center justify-center ${styles.badge}`}>
          <Icon name={icon} size={32} />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-display text-headline-md text-ink-primary">{title}</h3>
          {description && <p className="text-body-sm text-ink-secondary">{description}</p>}
        </div>
        {children && <div className="text-left">{children}</div>}
        <div className="flex items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm"
          >
            {cancelLabel}
          </button>
          <button type="button" onClick={onConfirm} className={styles.confirmBtn}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
