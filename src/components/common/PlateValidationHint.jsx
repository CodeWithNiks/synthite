import React from 'react';
import { Icon } from './Icon';
import {
  validateIndianPlate,
  formatPlateDisplay,
  VALIDATION_LABELS,
  VALIDATION_STATUS,
} from '../../utils/plateValidation';

// Every wrong format is shown in red. Light mode: tinted red; dark mode: solid red, white text.
const RED = 'bg-[#DC2626] text-white border-[#DC2626]';
const STYLES = {
  [VALIDATION_STATUS.SPECIAL_OR_UNSUPPORTED]: { icon: 'error', cls: RED },
  [VALIDATION_STATUS.UNCERTAIN]: { icon: 'error', cls: RED },
  [VALIDATION_STATUS.INVALID]: { icon: 'error', cls: RED },
};

// Fixed height so the layout below never shifts (space is kept even when hidden).
const BOX = 'mt-1.5 h-[42px]';

/**
 * Warns when a vehicle number does not match the Indian plate rules
 * (src/utils/plateValidation.js). Nothing is shown for a valid number or before a scan,
 * but the space is always reserved.
 *
 *   <PlateValidationHint plate={plateInput} />
 */
export function PlateValidationHint({ plate, className = '' }) {
  const value = plate ? String(plate).trim() : '';
  const v = value ? validateIndianPlate(value) : null;

  if (!v || v.status === VALIDATION_STATUS.VALID) {
    return <div className={`${BOX} ${className}`} aria-hidden="true" />;
  }

  const style = STYLES[v.status] || STYLES[VALIDATION_STATUS.INVALID];
  const display = formatPlateDisplay(value);

  return (
    <div
      className={`${BOX} px-2.5 border flex items-center gap-2 text-[11.5px] leading-tight overflow-hidden ${style.cls} ${className}`}
      title={v.reason}
      role="alert"
    >
      <Icon name={style.icon} size={16} className="shrink-0" />
      <div className="min-w-0">
        <div className="font-bold uppercase tracking-wide truncate">
          {VALIDATION_LABELS[v.status]}
          {display && <span className="ml-1.5 font-mono normal-case tracking-normal">· {display}</span>}
        </div>
        <div className="opacity-90 truncate">{v.reason}</div>
      </div>
    </div>
  );
}
