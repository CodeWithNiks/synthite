import React from 'react';
import { Icon } from './Icon';

/**
 * Common button — every text button on the site has the same size:
 * height 36px (h-9), 13px semibold text, 16px icon, sharp corners.
 * (Icon-only buttons are separate and keep their own square/circle size.)
 *
 *   <Button variant="create" icon="add">Add New Vehicle</Button>
 *   <Button variant="primary" icon="check" type="submit">Save</Button>
 *   <Button variant="secondary" onClick={onClose}>Cancel</Button>
 *   <Button variant="danger" icon="delete" fullWidth>Reject</Button>
 *
 * Variants:
 *   create    orange gradient — primary creation actions (Add / Start New …)
 *   primary   navy
 *   secondary white with border
 *   success   teal
 *   danger    red
 */
const VARIANTS = {
  create:
    'bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white shadow-sm',
  primary: 'bg-primary hover:bg-[#164A8E] text-primary-foreground',
  secondary:
    'bg-surface-bright hover:bg-surface-low border border-border-subtle text-ink-primary',
  success: 'bg-[#0F766E] hover:bg-[#115E59] text-white',
  danger: 'bg-[#DC2626] hover:bg-[#B91C1C] text-white',
};

export const BUTTON_BASE =
  'h-9 px-4 rounded-none text-body-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all duration-state ease-state disabled:opacity-50 disabled:cursor-not-allowed';

export function Button({
  variant = 'primary',
  icon,
  iconRight,
  fullWidth = false,
  type = 'button',
  className = '',
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={`${BUTTON_BASE} ${VARIANTS[variant] || VARIANTS.primary} ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
      {iconRight && <Icon name={iconRight} size={16} />}
    </button>
  );
}
