import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../components/common/Icon';

/**
 * Shared slide-over drawer used by every user type (see AGENTS.md).
 *
 * Always mounted in a portal so the slide / fade transitions animate both ways.
 * Header, body and footer design are fixed; only the width is adjustable via
 * `widthClass` (default `max-w-md` for single-column drawers).
 *
 * Pass `onSubmit` to render the body as a <form> (footer buttons can use type="submit").
 */
export function BaseDrawer({
  isOpen,
  onClose,
  icon,
  title,
  subtitle,
  children,
  footer,
  onSubmit,
  widthClass = 'max-w-md',
  bodyClassName = 'space-y-4',
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const BodyTag = onSubmit ? 'form' : 'div';

  return createPortal(
    <div
      className={`fixed inset-0 z-50 flex justify-end transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      aria-label={typeof title === 'string' ? title : undefined}
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`relative z-10 w-full ${widthClass} h-full bg-surface-bright border-l border-border-subtle shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="px-5 py-4 bg-primary text-primary-foreground flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {icon && <Icon name={icon} size={20} className="shrink-0" />}
            <div className="min-w-0">
              <h2 className="font-display text-title-md font-bold truncate">{title}</h2>
              {subtitle && (
                <p className="font-mono text-[11px] opacity-90 truncate">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="uws-close-btn"
            aria-label="Close drawer"
          >
            <Icon name="close" size={20} />
          </button>
        </div>

        <BodyTag
          {...(onSubmit ? { onSubmit } : {})}
          className="flex-1 min-h-0 flex flex-col justify-between p-4 sm:p-5 overflow-y-auto"
        >
          <div className={bodyClassName}>{children}</div>

          {footer && (
            <div className="mt-4 pt-4 border-t border-border-subtle flex items-center justify-end gap-2">
              {footer}
            </div>
          )}
        </BodyTag>
      </aside>
    </div>,
    document.body
  );
}
