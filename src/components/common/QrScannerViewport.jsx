import React from 'react';
import { Icon } from './Icon';

/**
 * Inline QR scanner viewfinder (used in place of the vehicle photo view at the gates).
 * Shows a QR frame with blue corners; the purple line sweeps while `scanning`.
 */
export function QrScannerViewport({ scanning = false, detected = null, className = '' }) {
  const corner = 'absolute w-8 h-8 border-[#2563EB]';

  return (
    <div
      className={`bg-[#0F172A] flex flex-col items-center justify-center gap-3 overflow-hidden border border-border-subtle p-4 ${className}`}
    >
      <div className="relative w-40 h-40 sm:w-44 sm:h-44">
        <span className={`${corner} top-0 left-0 border-t-[3px] border-l-[3px]`} />
        <span className={`${corner} top-0 right-0 border-t-[3px] border-r-[3px]`} />
        <span className={`${corner} bottom-0 left-0 border-b-[3px] border-l-[3px]`} />
        <span className={`${corner} bottom-0 right-0 border-b-[3px] border-r-[3px]`} />

        <div className="absolute inset-0 flex items-center justify-center">
          <Icon
            name={detected && !scanning ? 'qr_code_2' : 'qr_code_scanner'}
            size={104}
            className={detected && !scanning ? 'text-[#CBD5E1]' : 'text-[#334155]'}
          />
        </div>

        {scanning && (
          <div className="absolute left-2 right-2 h-[3px] bg-[#7C3AED] rounded-full animate-fp-scan-line" />
        )}
      </div>

      <div className="font-mono text-mono-sm uppercase text-center text-[#94A3B8]">
        {scanning ? (
          'Scanning QR...'
        ) : detected ? (
          <span className="text-[#22C55E] font-bold">QR Captured · {detected}</span>
        ) : (
          'QR Scanner Ready — hold the vehicle QR slip in the frame'
        )}
      </div>
    </div>
  );
}
