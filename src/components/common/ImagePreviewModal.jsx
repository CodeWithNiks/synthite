import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

export function ImagePreviewModal({ image, onClose }) {
  useEffect(() => {
    if (!image) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={image.title || 'Image Preview'}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[720px] bg-surface-bright border border-ink-primary rounded-none shadow-2xl overflow-hidden animate-modal-in">
        <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between gap-3">
          <span className="font-display text-title-md truncate">
            {image.title || 'Image Preview'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="uws-close-btn"
            aria-label="Close image preview"
          >
            <Icon name="close" size={18} />
          </button>
        </header>

        <div className="p-4 bg-surface flex items-center justify-center">
          <img
            src={image.src}
            alt={image.title || 'Preview'}
            className="w-full h-auto max-h-[75vh] object-contain border border-border-subtle bg-[#0F172A]"
          />
        </div>
      </div>
    </div>,
    document.body
  );
}
