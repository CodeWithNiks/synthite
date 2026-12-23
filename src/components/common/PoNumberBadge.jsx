import React from 'react';
import { getInvoicePoNumber } from '../../models/vehicleRegistrationModel';

/** Shared PO number tag shown wherever an invoice is displayed (all user types). */
export function PoNumberBadge({ invoice, className = '' }) {
  const po = getInvoicePoNumber(invoice);
  if (!po) return null;
  return (
    <span
      className={`uws-pill inline-flex items-center font-mono border whitespace-nowrap ${className} bg-[#FACC15] text-[#0F172A] border-[#FACC15]`}
    >
      INV: {po}
    </span>
  );
}
