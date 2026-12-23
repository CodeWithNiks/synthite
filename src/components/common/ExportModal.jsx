import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';

function CsvFileGraphic() {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="4" y="2" width="26" height="36" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
      <polygon points="22,2 30,10 22,10" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
      <line x1="9" y1="14" x2="25" y2="14" stroke="#CBD5E1" strokeWidth="1.5" />
      <line x1="9" y1="18.5" x2="25" y2="18.5" stroke="#CBD5E1" strokeWidth="1.5" />
      <rect x="12" y="23" width="24" height="12" fill="#0F3D7A" />
      <text
        x="24"
        y="31.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="monospace"
      >
        CSV
      </text>
    </svg>
  );
}

function ExcelFileGraphic() {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="10" y="3" width="26" height="34" fill="#FFFFFF" stroke="#86EFAC" strokeWidth="1.5" />
      <line x1="21" y1="10" x2="32" y2="10" stroke="#BBF7D0" strokeWidth="2" />
      <line x1="21" y1="16" x2="32" y2="16" stroke="#BBF7D0" strokeWidth="2" />
      <line x1="21" y1="22" x2="32" y2="22" stroke="#BBF7D0" strokeWidth="2" />
      <line x1="21" y1="28" x2="32" y2="28" stroke="#BBF7D0" strokeWidth="2" />
      <rect x="3" y="10" width="20" height="20" fill="#16A34A" />
      <text
        x="13"
        y="24"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        X
      </text>
    </svg>
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportRecords({ format, headers, rows, filenameBase }) {
  const dateSuffix = new Date().toISOString().slice(0, 10);

  if (format === 'excel') {
    const thead = `<tr>${headers
      .map((h) => `<th style="background:#f1f5f9;font-weight:bold;border:1px solid #cbd5e1;padding:6px 10px;">${escapeHtml(h)}</th>`)
      .join('')}</tr>`;
    const tbody = rows
      .map(
        (row) =>
          `<tr>${row
            .map((cell) => `<td style="border:1px solid #e2e8f0;padding:5px 10px;">${escapeHtml(cell)}</td>`)
            .join('')}</tr>`
      )
      .join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8" /></head><body><table><thead>${thead}</thead><tbody>${tbody}</tbody></table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenameBase}-${dateSuffix}.xls`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }

  const csvContent = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenameBase}-${dateSuffix}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function ExportModal({ isOpen, recordCount = 0, onClose, onSelectFormat }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white border border-[#CBD5E1] shadow-2xl rounded-none overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between">
          <div>
            <h2 id="export-modal-title" className="font-display text-title-md font-bold text-[#0F172A]">
              Export Records
            </h2>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              Choose format for {recordCount} record{recordCount === 1 ? '' : 's'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="uws-close-btn uws-close-btn-light text-[#475569] dark:text-ink-secondary cursor-pointer"
            aria-label="Close export modal"
          >
            <Icon name="close" size={18} />
          </button>
        </div>

        {/* Two stacked white/off-white rectangular buttons: CSV at top, Excel below */}
        <div className="p-5 bg-white space-y-3">
          <button
            type="button"
            onClick={() => onSelectFormat?.('csv')}
            className="w-full px-4 py-3.5 rounded-none bg-[#FAFAFA] hover:bg-[#F1F5F9] active:bg-[#E2E8F0] border border-[#CBD5E1] text-left flex items-center gap-4 transition-colors cursor-pointer"
          >
            <CsvFileGraphic />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-bold text-[#0F172A]">CSV</div>
              <div className="text-[12px] text-[#64748B]">Comma-separated values (.csv)</div>
            </div>
            <Icon name="download" size={18} className="text-[#475569] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onSelectFormat?.('excel')}
            className="w-full px-4 py-3.5 rounded-none bg-[#FAFAFA] hover:bg-[#F1F5F9] active:bg-[#E2E8F0] border border-[#CBD5E1] text-left flex items-center gap-4 transition-colors cursor-pointer"
          >
            <ExcelFileGraphic />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-bold text-[#0F172A]">Excel</div>
              <div className="text-[12px] text-[#64748B]">Microsoft Excel sheet (.xls)</div>
            </div>
            <Icon name="download" size={18} className="text-[#475569] shrink-0" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
