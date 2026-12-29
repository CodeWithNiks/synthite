import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { formatDateTime } from '../../utils/dateFormat';
import { useNavigate } from 'react-router-dom';
import { BrandMark } from '../../components/common/BrandMark';
import { TableEmptyState } from '../../components/common/DataTable';
import { Icon } from '../../components/common/Icon';
import { useToast } from '../../components/common/Toast';
import { authService } from '../../services/authService';
import { plantConfigService } from '../../services/plantConfigService';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { getBayAllocatorStatus } from '../bay-allocator/bayAllocatorHelpers';

const TV_PAGE_SIZE_OPTIONS = [5, 8, 10, 12];
const TV_ROTATE_SECONDS = 10;
const TV_ROWS_STORAGE_KEY = 'synthite_uws_parking_bay_rows_per_page';
const TV_ITEMS_STORAGE_KEY = 'synthite_uws_parking_bay_tv_items';

function getStoredPageSize() {
  try {
    const raw = localStorage.getItem(TV_ROWS_STORAGE_KEY);
    // No choice made on this TV yet → Plant Configuration › Parking Bay TV › Rows per Page.
    if (!raw) return Math.min(12, Math.max(1, Number(plantConfigService.getConfig().parkingDisplayRowsPerPage) || 8));
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return 8;
    return Math.min(12, Math.max(1, parsed));
  } catch {
    return 8;
  }
}

function getBoardStatus(rec, now) {
  const allocatorStatus = getBayAllocatorStatus(rec);

  if (allocatorStatus === 'SLOT OVERDUE') {
    return {
      label: 'SLOT OVERDUE',
      pillClass: 'bg-[#EA580C] text-white border-[#F97316] animate-pulse',
      priority: 0,
    };
  }

  if (allocatorStatus === 'REALLOTTED') {
    return {
      label: 'REALLOTTED',
      pillClass: 'bg-[#7C3AED] text-white border-[#8B5CF6]',
      priority: 1,
    };
  }

  if (allocatorStatus === 'ALLOTTED' && rec.allotment?.date && rec.allotment?.time) {
    const slotDt = new Date(`${rec.allotment.date}T${rec.allotment.time}:00`);
    const diffMins = (slotDt.getTime() - now.getTime()) / 60000;

    if (diffMins < -5) {
      return {
        label: 'SLOT OVERDUE',
        pillClass: 'bg-[#EA580C] text-white border-[#F97316] animate-pulse',
        priority: 0,
      };
    }
    return {
      label: 'ALLOTTED',
      pillClass: 'bg-[#2563EB] text-white border-[#3B82F6]',
      priority: 2,
    };
  }

  if (allocatorStatus === 'ALLOTTED') {
    return {
      label: 'ALLOTTED',
      pillClass: 'bg-[#2563EB] text-white border-[#3B82F6]',
      priority: 2,
    };
  }

  if (allocatorStatus === 'AWAITING ALLOTMENT') {
    return {
      label: 'AWAITING ALLOTMENT',
      pillClass: 'bg-[#D97706] text-white border-[#F59E0B]',
      priority: 3,
    };
  }

  return {
    label: allocatorStatus,
    pillClass: 'bg-[#475569] text-white border-[#64748B]',
    priority: 4,
  };
}

export function ParkingBayDisplayPage({ session }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [now, setNow] = useState(() => new Date());
  const [records, setRecords] = useState(() =>
    vehicleRegistrationService.getAll(session?.plantId)
  );
  const [pageSize, setPageSize] = useState(() => getStoredPageSize());
  const [pageSizeInput, setPageSizeInput] = useState(() => String(getStoredPageSize()));
  const [pageIndex, setPageIndex] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  // Persist rows per page in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(TV_ROWS_STORAGE_KEY, String(pageSize));
    } catch {
      // Ignore storage quota errors
    }
  }, [pageSize]);

  // Live 1-second clock + 3-second auto-sync + cross-tab storage sync
  useEffect(() => {
    const clockTimer = setInterval(() => setNow(new Date()), 1000);
    const syncRecords = () => setRecords(vehicleRegistrationService.getAll(session?.plantId));
    const refreshMs = Math.max(1, Number(plantConfigService.getConfig().parkingDisplayRefreshSeconds) || 3) * 1000;
    const syncTimer = setInterval(syncRecords, refreshMs);
    const handleStorage = (e) => {
      if (e.key === TV_ROWS_STORAGE_KEY) {
        const next = getStoredPageSize();
        setPageSize(next);
        setPageSizeInput(String(next));
      } else {
        syncRecords();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      clearInterval(clockTimer);
      clearInterval(syncTimer);
      window.removeEventListener('storage', handleStorage);
    };
  }, [session?.plantId]);

  const boardRows = useMemo(() => {
    return records
      .filter((r) => {
        if (r.transactionType !== 'normal') return false;
        const st = getBayAllocatorStatus(r);
        return st !== 'ENTERED' && st !== 'REJECTED';
      })
      .map((rec) => ({
        rec,
        board: getBoardStatus(rec, now),
      }))
      .sort((a, b) => a.board.priority - b.board.priority);
  }, [records, now]);

  const totalPages = Math.max(1, Math.ceil(boardRows.length / pageSize));

  // Persist current Parking Bay TV board items in localStorage
  useEffect(() => {
    try {
      const payload = boardRows.map(({ rec, board }) => ({
        id: rec.id,
        txnNumber: rec.txnNumber,
        vehicleNumber: rec.vehicleNumber,
        bayId: rec.allotment?.bayId || null,
        bayName: rec.allotment?.bayName || null,
        allotmentDate: rec.allotment?.date || null,
        allotmentTime: rec.allotment?.time || null,
        status: board.label,
      }));
      localStorage.setItem(TV_ITEMS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [boardRows]);

  // Auto-advance TV page (Plant Configuration › Parking Bay TV › Page Rotation Interval)
  useEffect(() => {
    const rotateSeconds = Math.max(3, Number(plantConfigService.getConfig().parkingDisplayPageSeconds) || TV_ROTATE_SECONDS);
    const pageTimer = setInterval(() => {
      setPageIndex((prev) => (prev + 1) % totalPages);
    }, rotateSeconds * 1000);
    return () => clearInterval(pageTimer);
  }, [totalPages]);

  useEffect(() => {
    if (pageIndex >= totalPages) {
      setPageIndex(0);
    }
  }, [pageIndex, totalPages]);

  useEffect(() => {
    if (!settingsOpen && !confirmLogoutOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setConfirmLogoutOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [settingsOpen, confirmLogoutOpen]);

  const visibleRows = useMemo(() => {
    const start = pageIndex * pageSize;
    return boardRows.slice(start, start + pageSize);
  }, [boardRows, pageIndex, pageSize]);

  const timeFormatted = now.toTimeString().slice(0, 8);
  const dateFormatted = now.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const handleLogout = () => {
    setConfirmLogoutOpen(false);
    setSettingsOpen(false);
    authService.logout();
    showToast({
      variant: 'info',
      title: 'Signed Out',
      message: 'Parking Bay Display disconnected.',
    });
    navigate('/', { replace: true });
  };

  return (
    <div className="h-screen overflow-hidden bg-[#070E1A] text-white flex flex-col select-none">
      {/* Airport TV Top Header */}
      <header className="shrink-0 bg-[#0F172A] border-b border-[#1E293B] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <BrandMark light />
          <div className="hidden sm:block border-l border-[#334155] pl-4">
            <div className="font-display text-[20px] sm:text-[22px] leading-tight font-extrabold tracking-wider uppercase text-[#FACC15]">
              PARKING BAY BOARD
            </div>
            <div className="font-mono text-[12px] sm:text-[13px] font-semibold text-[#CBD5E1] uppercase">
              {session?.plantName || 'TastePark Plant'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="font-mono text-[24px] sm:text-[28px] leading-none font-bold text-[#FACC15] tracking-wider">
              {timeFormatted}
            </div>
            <div className="font-mono text-mono-sm text-[#94A3B8] uppercase mt-0.5 flex items-center justify-end gap-1.5">
              <span>{dateFormatted}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-[#EF4444] font-bold">
                <span className="w-2 h-2 rounded-full bg-[#EF4444] animate-pulse inline-block" />
                LIVE
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="h-9 w-9 border border-[#334155] bg-[#1E293B] hover:bg-[#0F3D7A] hover:border-[#3B82F6] flex items-center justify-center text-[#CBD5E1] hover:text-white transition-colors"
            aria-label="Display Settings"
            title="Settings"
          >
            <Icon name="settings" size={19} />
          </button>
        </div>
      </header>

      {/* Airport FIDS Table — No Vertical Scroll, Fixed Columns with Ellipsis, Auto-Paging */}
      <main className="flex-1 min-w-0 overflow-x-auto overflow-y-hidden">
        <table className="w-full min-w-[860px] table-fixed text-left border-collapse">
          <thead>
            <tr className="bg-[#0F3D7A] text-white border-b border-[#1E3A8A] font-display text-[15px] sm:text-[17px] font-extrabold uppercase tracking-wider">
              <th className="w-[18%] px-6 py-4 truncate">VEHICLE NO.</th>
              <th className="w-[20%] px-6 py-4 truncate">COMPANY NAME</th>
              <th className="w-[12%] px-6 py-4 truncate">OPERATION</th>
              <th className="w-[14%] px-6 py-4 truncate">ALLOCATED BAY</th>
              <th className="w-[17%] px-6 py-4 truncate">ALLOCATED TIME</th>
              <th className="w-[19%] px-6 py-4 text-center truncate">BOARDING STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E293B]">
            {visibleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-6 py-16 text-center font-mono text-headline-md text-[#64748B]"
                >
                  <TableEmptyState message="NO VEHICLES CURRENTLY ALLOTTED OR AWAITING ALLOTMENT" />
                </td>
              </tr>
            ) : (
              visibleRows.map(({ rec, board }, idx) => {
                const companyName =
                  rec.invoices?.[0]?.outsideCompany ||
                  rec.invoices?.[0]?.companyLabel ||
                  rec.invoices?.[0]?.insideCompany ||
                  '—';
                return (
                <tr
                  key={rec.id}
                  className={idx % 2 === 0 ? 'bg-[#070E1A]' : 'bg-[#0B1424]'}
                >
                  <td className="px-6 py-4 overflow-hidden">
                    <span
                      className="block font-mono text-[20px] sm:text-[22px] font-bold tracking-wider text-[#FACC15] truncate"
                      title={rec.vehicleNumber}
                    >
                      {rec.vehicleNumber}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-body-md font-semibold text-[#E2E8F0] overflow-hidden">
                    <span className="block truncate" title={companyName}>
                      {companyName}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-body-md uppercase text-[#E2E8F0] overflow-hidden">
                    <span className="block truncate" title={rec.entryReason}>
                      {rec.entryReason}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-[18px] font-bold text-white overflow-hidden">
                    <span className="block truncate" title={rec.allotment?.bayId || '—'}>
                      {rec.allotment?.bayId || '—'}
                    </span>
                  </td>
                  <td className="px-6 py-4 font-mono text-[18px] font-bold overflow-hidden">
                    <span
                      className={`block truncate ${
                        rec.allotment?.time
                          ? 'text-[#FACC15]'
                          : 'text-[#EF4444] animate-pulse'
                      }`}
                      title={
                        rec.allotment?.time
                          ? formatDateTime(rec.allotment.date, rec.allotment.time)
                          : 'PENDING'
                      }
                    >
                      {rec.allotment?.time
                        ? formatDateTime(rec.allotment.date, rec.allotment.time)
                        : 'PENDING'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center overflow-hidden">
                    <span
                      className={`inline-flex w-full max-w-[220px] items-center justify-center px-3 py-1.5 border font-mono text-label-lg font-bold uppercase tracking-wider truncate ${board.pillClass}`}
                      title={board.label}
                    >
                      <span className="truncate">{board.label}</span>
                    </span>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </main>

      {/* Dark-Themed TV Settings Modal */}
      {settingsOpen && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Display Settings"
        >
          <div
            className="fixed inset-0"
            onClick={() => setSettingsOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-[380px] bg-[#0F172A] text-white border border-[#334155] rounded-none shadow-2xl overflow-hidden animate-modal-in">
            <header className="px-5 py-3.5 border-b border-[#1E293B] bg-[#0B1424] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="settings" size={19} className="text-[#FACC15]" />
                <h2 className="font-display text-title-md font-bold">Display Settings</h2>
              </div>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="uws-close-btn text-[#94A3B8] hover:text-white"
                aria-label="Close settings"
              >
                <Icon name="close" size={18} />
              </button>
            </header>

            <div className="p-5 space-y-5">
              <div className="space-y-2.5">
                <label
                  htmlFor="tvRowsPerPageInput"
                  className="block text-label-lg text-[#E2E8F0]"
                >
                  Rows Per Page
                </label>

                <div className="grid grid-cols-4 gap-2">
                  {TV_PAGE_SIZE_OPTIONS.map((size) => {
                    const active = pageSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          setPageSize(size);
                          setPageSizeInput(String(size));
                          setPageIndex(0);
                        }}
                        className={`h-9 border font-mono text-mono-md font-bold transition-colors ${
                          active
                            ? 'bg-[#1D4ED8] text-white border-[#3B82F6]'
                            : 'bg-[#1E293B] text-[#CBD5E1] border-[#334155] hover:bg-[#334155]'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                <input
                  id="tvRowsPerPageInput"
                  type="text"
                  inputMode="numeric"
                  value={pageSizeInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    if (!digits) {
                      setPageSizeInput('');
                      return;
                    }
                    const num = Math.min(12, Math.max(1, parseInt(digits, 10)));
                    setPageSizeInput(String(num));
                    setPageSize(num);
                    setPageIndex(0);
                  }}
                  onBlur={() => {
                    if (!pageSizeInput) setPageSizeInput(String(pageSize));
                  }}
                  placeholder="1 – 12"
                  className="w-full h-9 px-3 bg-[#1E293B] border border-[#334155] text-white font-mono text-mono-md focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div className="pt-4 border-t border-[#1E293B] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="h-9 px-4 border border-[#334155] bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] font-semibold text-body-sm"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    setConfirmLogoutOpen(true);
                  }}
                  className="h-9 px-4 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
                >
                  <Icon name="logout" size={16} />
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Dark-Themed Confirm Logout Modal */}
      {confirmLogoutOpen && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Logout"
        >
          <div
            className="fixed inset-0"
            onClick={() => setConfirmLogoutOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-[360px] bg-[#0F172A] text-white border border-[#334155] rounded-none shadow-2xl p-6 space-y-5 animate-modal-in">
            <div className="text-center space-y-1.5">
              <h2 className="font-display text-headline-md text-white font-bold">
                Confirm Logout
              </h2>
              <p className="text-body-sm text-[#94A3B8]">
                Are you sure you want to disconnect the Parking Bay TV screen?
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(false)}
                className="h-9 px-4 border border-[#334155] bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] font-semibold text-body-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="h-9 px-4 bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5"
              >
                <Icon name="logout" size={16} />
                Logout
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
