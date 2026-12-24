import React from 'react';
import { getInvoiceNumber, getInvoicePoNumber } from '../../models/vehicleRegistrationModel';

/** Shared PO number tag (yellow, dark text) shown wherever an invoice is displayed. */
export function PoNumberBadge({ invoice, className = '' }) {
  const po = getInvoicePoNumber(invoice);
  if (!po) return null;
  return (
    <span
      className={`uws-pill inline-flex items-center font-mono border whitespace-nowrap ${className} bg-[#FACC15] text-[#0F172A] border-[#FACC15]`}
    >
      PO: {po}
    </span>
  );
}

/** Shared invoice number tag (solid blue, white text): always separate from the PO number. */
export function InvoiceNumberBadge({ invoice, className = '' }) {
  const no = getInvoiceNumber(invoice);
  if (!no) return null;
  return (
    <span
      className={`uws-pill inline-flex items-center font-mono border whitespace-nowrap ${className} bg-[#2563EB] text-white border-[#2563EB]`}
    >
      INV: {no}
    </span>
  );
}

/** PO number and invoice number side by side. */
export function InvoiceRefBadges({ invoice, className = '' }) {
  if (!invoice) return null;
  return (
    <span className={`inline-flex flex-wrap items-center gap-1.5 ${className}`}>
      <PoNumberBadge invoice={invoice} />
      <InvoiceNumberBadge invoice={invoice} />
    </span>
  );
}
