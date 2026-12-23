import React, { createContext, useCallback, useContext, useState } from 'react';
import { Icon } from './Icon';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container:
      'bg-gradient-to-r from-[#166534] to-[#0F766E] text-white border-white/20 shadow-xl',
    icon: 'check_circle',
  },
  error: {
    container:
      'bg-gradient-to-r from-[#B91C1C] to-[#991B1B] text-white border-white/20 shadow-xl',
    icon: 'error',
  },
  warning: {
    container:
      'bg-gradient-to-r from-[#B45309] to-[#D97706] text-white border-white/20 shadow-xl',
    icon: 'warning',
  },
  info: {
    container:
      'bg-gradient-to-r from-[#0F3D7A] to-[#1D4ED8] text-white border-white/20 shadow-xl',
    icon: 'info',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ title, message, variant = 'info', duration = 3500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, message, variant }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}

      {/* Top-Right Toast Viewport */}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed top-4 right-4 z-[300] flex flex-col gap-2.5 w-[calc(100vw-32px)] max-w-[380px] pointer-events-none"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.variant] || TOAST_STYLES.info;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto rounded-none border px-4 py-3 flex items-center gap-3 animate-surface-enter ${style.container}`}
            >
              <div className="p-1.5 bg-white/20 text-white shrink-0 flex items-center justify-center">
                <Icon name={style.icon} size={18} />
              </div>
              <div className="flex-1 min-w-0">
                {toast.title && (
                  <div className="text-label-lg font-bold tracking-wide leading-tight">
                    {toast.title}
                  </div>
                )}
                {toast.message && (
                  <div className="text-body-sm mt-0.5 text-white/90 break-words">
                    {toast.message}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="uws-close-btn !h-7 !w-7 text-white/80 hover:text-white"
                aria-label="Dismiss notification"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}
