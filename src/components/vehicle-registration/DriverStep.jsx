import React, { useEffect, useRef, useState } from 'react';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { Icon } from '../common/Icon';
import { ImagePreviewModal } from '../common/ImagePreviewModal';
import { useToast } from '../common/Toast';

export function DriverStep({ plateNumber, data, onChange, onReset, onGoToReentry, onNext }) {
  const { showToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [previousVisitMatch, setPreviousVisitMatch] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const searchBoxRef = useRef(null);
  const suppressNextSearchRef = useRef(false);

  useEffect(() => {
    const match = vehicleRegistrationService.findDriverByVehicle(plateNumber);
    setPreviousVisitMatch(match);
  }, [plateNumber]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (suppressNextSearchRef.current) {
      suppressNextSearchRef.current = false;
      return;
    }

    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setIsSearching(false);
      setDropdownOpen(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(() => {
      const matches = vehicleRegistrationService.searchDrivers(trimmed);
      setSearchResults(matches);
      setIsSearching(false);
      setDropdownOpen(true);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const updateDriver = (patch) => {
    onChange({ ...data, ...patch });
  };

  const handleApplyMatch = (match) => {
    if (!match) return;
    updateDriver({
      name: match.driverName || '',
      phone: match.driverPhone || '',
      licenseNumber: match.driverLicense || '',
      isLocalDriver: Boolean(match.isLocalDriver),
      photoDataUrl: match.driverPhotoDataUrl || '',
      matchedPreviousVisit: true,
    });
  };

  const handleSelectDropdownDriver = (driver) => {
    suppressNextSearchRef.current = true;
    handleApplyMatch(driver);
    setSearchQuery(`${driver.driverName}${driver.driverPhone ? ` (${driver.driverPhone})` : ''}`);
    setDropdownOpen(false);
  };

  const handleSearchDriver = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setDropdownOpen(false);
      return;
    }
    const matches = vehicleRegistrationService.searchDrivers(trimmed);
    if (matches.length === 0) {
      setSearchResults([]);
      setDropdownOpen(true);
      showToast({
        variant: 'info',
        title: 'No Match Found',
        message: 'No previous driver found for that name, phone, or license number.',
      });
      return;
    }
    if (matches.length === 1) {
      handleSelectDropdownDriver(matches[0]);
      return;
    }
    setSearchResults(matches);
    setDropdownOpen(true);
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateDriver({ photoDataUrl: String(reader.result || '') });
    };
    reader.readAsDataURL(file);
  };

  const handleContinue = () => {
    if (!data.name.trim() || !data.phone.trim() || !data.licenseNumber.trim() || !data.photoDataUrl) {
      showToast({
        variant: 'warning',
        title: 'Missing Driver Details',
        message: 'Enter driver name, phone number, driving license number, and capture/upload driver photo.',
      });
      return;
    }
    onNext();
  };

  return (
    <section className="uws-card rounded-none p-5 sm:p-6 space-y-5 animate-surface-enter">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
        <div className="flex items-center gap-3">
          <h2 className="font-display text-headline-md text-ink-primary">Driver Details</h2>
          <span className="font-mono text-mono-sm font-bold px-2.5 py-1 border bg-[#2563EB] text-white border-[#2563EB]">
            VEHICLE: {plateNumber}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onGoToReentry && (
            <button
              type="button"
              onClick={onGoToReentry}
              className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
            >
              <Icon name="replay" size={16} />
              Add New Re-entry
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="h-9 px-3 rounded-none bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 shadow-sm transition-all duration-state ease-state"
          >
            <Icon name="add" size={17} />
            Add New Vehicle
          </button>
        </div>
      </div>

      {/* Previous Visit Banner */}
      {previousVisitMatch && (
        <div className="p-3.5 border flex flex-wrap items-center justify-between gap-3 bg-[#2563EB] text-white border-[#2563EB]">
          <div className="text-body-sm text-white">
            Previous visit found for <strong>{plateNumber}</strong>:{' '}
            <span className="font-semibold">{previousVisitMatch.driverName}</span> (
            <span className="font-mono">{previousVisitMatch.driverPhone}</span>)
          </div>
          <button
            type="button"
            onClick={() => handleApplyMatch(previousVisitMatch)}
            className="h-9 px-3 rounded-none bg-[#0F3D7A] hover:bg-[#164A8E] text-white dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] dark:text-white font-semibold text-body-sm inline-flex items-center justify-center transition-colors"
          >
            Auto-Populate Driver
          </button>
        </div>
      )}

      {/* Search by Name, Phone, or License (Debounced Dropdown) */}
      <form ref={searchBoxRef} onSubmit={handleSearchDriver} className="relative flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Icon
            name="search"
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-secondary pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (searchQuery.trim() && searchResults.length > 0) {
                setDropdownOpen(true);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setDropdownOpen(false);
              }
            }}
            placeholder="Search existing driver by Name, Phone, or License Number..."
            className="uws-input rounded-none pl-9 pr-16 h-9"
            autoComplete="off"
          />
          {isSearching && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono text-ink-secondary">
              ...
            </span>
          )}
          {!isSearching && searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSearchResults([]);
                setDropdownOpen(false);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary p-0.5"
              title="Clear search"
            >
              <Icon name="close" size={16} />
            </button>
          )}

          {dropdownOpen && searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-surface-bright border border-border-subtle shadow-xl max-h-64 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="px-3.5 py-3 text-body-sm text-ink-secondary">
                  No matching drivers found for &ldquo;{searchQuery.trim()}&rdquo;.
                </div>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {searchResults.map((driver, idx) => (
                    <li key={`${driver.driverPhone}-${driver.driverLicense}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => handleSelectDropdownDriver(driver)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-secondary-container/70 dark:hover:bg-slate-800/80 transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {driver.driverPhotoDataUrl ? (
                            <img
                              src={driver.driverPhotoDataUrl}
                              alt={driver.driverName}
                              className="w-9 h-9 object-cover border border-border-subtle shrink-0"
                            />
                          ) : (
                            <div className="w-9 h-9 bg-secondary-container text-primary font-bold text-xs flex items-center justify-center border border-border-subtle shrink-0">
                              {(driver.driverName || 'DR').slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-body-sm font-semibold text-ink-primary truncate">
                                {driver.driverName || 'Unnamed Driver'}
                              </span>
                              {driver.isLocalDriver && (
                                <span className="uws-pill shrink-0 bg-[#16A34A] text-white">
                                  Local
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] font-mono text-ink-secondary mt-0.5">
                              <span>{driver.driverPhone || 'No phone'}</span>
                              <span>•</span>
                              <span>{driver.driverLicense || 'No license'}</span>
                            </div>
                          </div>
                        </div>
                        {driver.vehicleNumber && (
                          <span className="font-mono text-[11px] font-semibold px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-ink-secondary border border-border-subtle shrink-0">
                            {driver.vehicleNumber}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <button type="submit" className="uws-btn-secondary rounded-none h-9 px-4 text-body-sm shrink-0">
          Lookup Driver
        </button>
      </form>

      {/* Driver Form */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
            Driver Name<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            value={data.name}
            onChange={(e) => updateDriver({ name: e.target.value })}
            placeholder="Enter full name"
            className="uws-input rounded-none"
          />
        </div>

        <div>
          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
            Phone Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
          </label>
          <input
            type="tel"
            value={data.phone}
            onChange={(e) => updateDriver({ phone: e.target.value })}
            placeholder="Enter phone number"
            className="uws-input rounded-none font-mono text-mono-md"
          />
        </div>

        <div>
          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
            Driving License Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
          </label>
          <input
            type="text"
            value={data.licenseNumber}
            onChange={(e) => updateDriver({ licenseNumber: e.target.value.toUpperCase() })}
            placeholder="Enter license number"
            className="uws-input rounded-none font-mono text-mono-md uppercase"
          />
        </div>

        <div>
          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
            Driver Photo<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
          </label>
          <div className="flex items-center gap-3">
            <label className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm cursor-pointer">
              <Icon name="photo_camera" size={17} />
              Capture / Upload
              <input
                type="file"
                accept="image/*"
                capture="user"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            {data.photoDataUrl && (
              <button
                type="button"
                onClick={() =>
                  setPreviewImage({
                    src: data.photoDataUrl,
                    title: `Driver Photo — ${data.name || 'Driver'}`,
                  })
                }
                className="focus:outline-none hover:opacity-90 transition-opacity cursor-pointer"
                title="View full photo"
              >
                <img
                  src={data.photoDataUrl}
                  alt="Driver"
                  className="w-9 h-9 object-cover border border-border-subtle"
                />
              </button>
            )}
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={data.isLocalDriver}
              onChange={(e) => updateDriver({ isLocalDriver: e.target.checked })}
              className="w-4 h-4 rounded-none border-border-strong text-primary"
            />
            <span className="text-body-md text-ink-primary">Local Driver</span>
          </label>
        </div>
      </div>

      <div className="flex justify-end pt-2 border-t border-border-subtle">
        <button type="button" onClick={handleContinue} className="uws-btn-primary rounded-none px-6">
          Next: Invoice Details
          <Icon name="arrow_forward" size={18} />
        </button>
      </div>

      <ImagePreviewModal image={previewImage} onClose={() => setPreviewImage(null)} />
    </section>
  );
}
