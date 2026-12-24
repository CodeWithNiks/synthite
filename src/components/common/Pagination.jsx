import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { SearchableSelect } from './SearchableSelect';

const PAGE_SIZE_OPTIONS = [
  { value: '10', label: '10 / page' },
  { value: '20', label: '20 / page' },
  { value: '50', label: '50 / page' },
  { value: '100', label: '100 / page' },
];

function getVisiblePages(currentPage, totalPages) {
  const maxVisible = 5;
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  let start = Math.max(1, currentPage - 2);
  let end = start + maxVisible - 1;
  if (end > totalPages) {
    end = totalPages;
    start = Math.max(1, end - maxVisible + 1);
  }
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function Pagination({
  totalItems,
  currentPage,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) {
  const [jumpOpen, setJumpOpen] = useState(false);
  const [jumpInput, setJumpInput] = useState('');

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);
  const visiblePages = getVisiblePages(currentPage, totalPages);

  useEffect(() => {
    if (!jumpOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setJumpOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jumpOpen]);

  const handleOpenJump = () => {
    setJumpInput(String(currentPage));
    setJumpOpen(true);
  };

  const handleJumpSubmit = (e) => {
    e.preventDefault();
    const parsed = parseInt(jumpInput, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(totalPages, Math.max(1, parsed));
      onPageChange(clamped);
    }
    setJumpOpen(false);
  };

  return (
    <>
      <div className="uws-card rounded-none px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Record Count + Items per page */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-mono-sm text-ink-secondary">
            Showing <strong className="text-ink-primary">{startItem}</strong>–
            <strong className="text-ink-primary">{endItem}</strong> of{' '}
            <strong className="text-ink-primary">{totalItems}</strong> records
          </span>

          <div className="w-[124px]">
            <SearchableSelect
              value={String(pageSize)}
              onChange={(val) => onPageSizeChange(Number(val))}
              options={PAGE_SIZE_OPTIONS}
              searchable={false}
              hideClear
            />
          </div>
        </div>

        {/* Right: First, Prev, 5 Page Numbers, Next, Last, Jump to Page */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(1)}
            className="h-9 px-2.5 rounded-none border border-border-subtle bg-surface-bright hover:bg-secondary-container hover:text-primary text-ink-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-label-lg transition-colors duration-state ease-state"
            title="First Page"
            aria-label="First Page"
          >
            <Icon name="first_page" size={18} />
            <span className="hidden sm:inline">First</span>
          </button>

          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-9 px-2.5 rounded-none border border-border-subtle bg-surface-bright hover:bg-secondary-container hover:text-primary text-ink-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-label-lg transition-colors duration-state ease-state"
            title="Previous Page"
            aria-label="Previous Page"
          >
            <Icon name="chevron_left" size={18} />
            <span className="hidden sm:inline">Prev</span>
          </button>

          {visiblePages.map((page) => {
            const isActive = page === currentPage;
            return (
              <button
                key={page}
                type="button"
                onClick={() => onPageChange(page)}
                className={`h-9 min-w-[36px] px-2 rounded-none border font-mono text-mono-sm font-semibold transition-colors duration-state ease-state ${
                  isActive
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'bg-surface-bright text-ink-primary border-border-subtle hover:bg-secondary-container hover:text-primary'
                }`}
              >
                {page}
              </button>
            );
          })}

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-9 px-2.5 rounded-none border border-border-subtle bg-surface-bright hover:bg-secondary-container hover:text-primary text-ink-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-label-lg transition-colors duration-state ease-state"
            title="Next Page"
            aria-label="Next Page"
          >
            <span className="hidden sm:inline">Next</span>
            <Icon name="chevron_right" size={18} />
          </button>

          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className="h-9 px-2.5 rounded-none border border-border-subtle bg-surface-bright hover:bg-secondary-container hover:text-primary text-ink-secondary disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 text-label-lg transition-colors duration-state ease-state"
            title="Last Page"
            aria-label="Last Page"
          >
            <span className="hidden sm:inline">Last</span>
            <Icon name="last_page" size={18} />
          </button>

          <button
            type="button"
            onClick={handleOpenJump}
            className="h-9 px-3 ml-1 rounded-none border border-border-subtle bg-surface-bright hover:bg-secondary-container hover:text-primary text-ink-primary text-label-lg flex items-center gap-1.5 transition-colors duration-state ease-state"
          >
            <Icon name="shortcut" size={16} />
            Jump to Page
          </button>
        </div>
      </div>

      {/* Simple Jump-to-Page Modal */}
      {jumpOpen && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Jump to Page"
        >
          <div className="fixed inset-0" onClick={() => setJumpOpen(false)} aria-hidden="true" />
          <form
            onSubmit={handleJumpSubmit}
            className="relative z-10 w-full max-w-[320px] bg-surface-bright border border-ink-primary rounded-none shadow-2xl overflow-hidden animate-modal-in"
          >
            <header className="bg-primary text-primary-foreground px-4 py-3 flex items-center justify-between">
              <span className="font-display text-title-md font-bold">Jump to Page</span>
              <button
                type="button"
                onClick={() => setJumpOpen(false)}
                className="uws-close-btn"
                aria-label="Close modal"
              >
                <Icon name="close" size={18} />
              </button>
            </header>

            <div className="p-4 space-y-4">
              <div>
                <label
                  htmlFor="jumpPageInput"
                  className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5"
                >
                  Page Number (1 – {totalPages})
                </label>
                <input
                  id="jumpPageInput"
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={`1 – ${totalPages}`}
                  className="uws-input rounded-none font-mono text-mono-md"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJumpOpen(false)}
                  className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
                >
                  Cancel
                </button>
                <button type="submit" className="uws-btn-primary rounded-none h-9 px-4 text-body-sm">
                  Go
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body
      )}
    </>
  );
}
