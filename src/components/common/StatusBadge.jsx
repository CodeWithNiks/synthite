import React from 'react';

/**
 * Shared status pill. Every pill in the app has the same size (.uws-pill in index.css:
 * 24px tall, 11px bold uppercase) and a solid accent colour with white text.
 *
 *   <StatusBadge variant="success">Entered</StatusBadge>
 *   <StatusBadge variant="purple" mono>Re-entry</StatusBadge>
 */
const VARIANT_CLASSES = {
  success: 'bg-[#16A34A] border-[#16A34A] text-white',
  warning: 'bg-[#D97706] border-[#D97706] text-white',
  error: 'bg-[#DC2626] border-[#DC2626] text-white',
  info: 'bg-[#2563EB] border-[#2563EB] text-white',
  teal: 'bg-[#0D9488] border-[#0D9488] text-white',
  purple: 'bg-[#7C3AED] border-[#7C3AED] text-white',
  orange: 'bg-[#EA580C] border-[#EA580C] text-white',
  primary: 'bg-primary border-primary text-white',
  neutral: 'bg-[#64748B] border-[#64748B] text-white',
};

export function StatusBadge({ variant = 'neutral', children, className = '', mono = false }) {
  const styles = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;
  return (
    <span className={`uws-pill min-w-[86px] ${mono ? 'font-mono' : 'font-sans'} ${styles} ${className}`}>
      {children}
    </span>
  );
}

export const STATUS_PILL_VARIANTS = Object.keys(VARIANT_CLASSES);
