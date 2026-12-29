import React, { useMemo, useState } from 'react';
import {
  createEmptyInvoice,
  INSIDE_COMPANIES,
  MANUAL_OVERRIDE_REASONS,
} from '../../models/vehicleRegistrationModel';
import { vehicleRegistrationService } from '../../services/vehicleRegistrationService';
import { adminMasterDataService } from '../../services/adminMasterDataService';
import { plantConfigService } from '../../services/plantConfigService';
import { Icon } from '../common/Icon';
import { SearchableSelect } from '../common/SearchableSelect';
import { useToast } from '../common/Toast';
import { useFingerprint } from '../common/FingerprintScanner';

export function InvoiceStep({
  entryReason,
  transactionType,
  invoices,
  onChange,
  onReset,
  onSecondaryAction,
  secondaryLabel,
  secondaryIcon = 'replay',
  onSubmit,
  allowMultiple = true,
  submitLabel = 'Submit Registration',
  resetLabel = 'Add New Vehicle',
  resetIcon = 'add',
}) {
  const { showToast } = useToast();
  const { verifyFingerprint } = useFingerprint();
  const [scanningIndex, setScanningIndex] = useState(null);

  // Material dropdown options from the admin Materials Master (active only).
  const materialOptions = useMemo(() => {
    const names = (adminMasterDataService.getMaterials() || [])
      .filter((m) => m.active !== false)
      .map((m) => m.name);
    // Keep any existing value selectable (e.g. older records).
    (invoices || []).forEach((inv) => {
      if (inv.materialName && !names.includes(inv.materialName)) names.push(inv.materialName);
    });
    return [...new Set(names)].map((n) => ({ value: n, label: n }));
  }, [invoices]);

  const isUnloading = entryReason === 'unloading';
  const isNoWeighmentOrCourier =
    transactionType === 'no_weighment' || transactionType === 'courier';

  const updateInvoice = (index, patch) => {
    const next = invoices.map((inv, i) => {
      if (i !== index) return inv;
      const merged = { ...inv, ...patch };
      merged.unit = 'KG'; // quantities are always in KG
      // PO number and invoice number come from OCR; an override is any change to either.
      if (merged.ocrProcessed && merged.ocrData) {
        merged.isManualEdit =
          (merged.poNumber || '') !== (merged.ocrData.poNumber || '') ||
          (merged.invoiceNumber || '') !== (merged.ocrData.invoiceNumber || '');
      }
      return merged;
    });
    onChange(next);
  };

  const handleScanInvoice = async (index) => {
    setScanningIndex(index);
    try {
      const result = await vehicleRegistrationService.runDemoInvoiceOcr(entryReason);
      updateInvoice(index, {
        poNumber: result.poNumber,
        invoiceNumber: result.invoiceNumber,
        billImageDataUrl: result.billImageDataUrl,
        ocrProcessed: true,
        isEditingOcr: false,
        isManualEdit: false,
        manualReasonCode: '',
        manualReasonCustom: '',
        ocrData: { poNumber: result.poNumber, invoiceNumber: result.invoiceNumber },
      });
    } finally {
      setScanningIndex(null);
    }
  };

  const handleTogglePoOverride = async (index) => {
    const inv = invoices[index];
    if (!inv?.ocrProcessed || !inv.ocrData) return;
    const nextEditing = !inv.isEditingOcr;
    if (nextEditing) {
      await verifyFingerprint({
        title: 'Override Authorization',
        message: 'Scan fingerprint to authorize the PO / invoice number override',
      });
    }
    if (!nextEditing) {
      updateInvoice(index, {
        poNumber: inv.ocrData.poNumber,
        invoiceNumber: inv.ocrData.invoiceNumber || '',
        isEditingOcr: false,
        isManualEdit: false,
        manualReasonCode: '',
        manualReasonCustom: '',
      });
    } else {
      updateInvoice(index, { isEditingOcr: true });
    }
  };

  const handleBillImageUpload = (index, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateInvoice(index, { billImageDataUrl: String(reader.result || '') });
    };
    reader.readAsDataURL(file);
  };

  // Plant Configuration › Vehicle Entry Operator › Max Invoices / Courier: Multiple Invoices
  const plantCfg = plantConfigService.getConfig();
  const maxInvoices = Math.max(1, Number(plantCfg.maxInvoicesPerVehicle) || 10);
  const courierMultiAllowed = plantCfg.allowCourierMultipleInvoices !== false;

  const handleAddInvoice = () => {
    if (invoices.length >= maxInvoices) {
      showToast({
        variant: 'error',
        title: 'Invoice Limit Reached',
        message: `A vehicle can carry at most ${maxInvoices} invoice(s) (Plant Configuration).`,
      });
      return;
    }
    onChange([...invoices, createEmptyInvoice()]);
  };

  const handleRemoveInvoice = (index) => {
    if (invoices.length <= 1) return;
    onChange(invoices.filter((_, i) => i !== index));
  };

  const handleFinalSubmit = () => {
    for (let i = 0; i < invoices.length; i += 1) {
      const inv = invoices[i];
      if (isNoWeighmentOrCourier) {
        if (!inv.insideCompany) {
          showToast({
            variant: 'warning',
            title: 'Serving Company Required',
            message: `Select serving company for Invoice #${i + 1}.`,
          });
          return;
        }
        if (!inv.billImageDataUrl) {
          showToast({
            variant: 'warning',
            title: 'Bill Image Required',
            message: `Upload bill image for Invoice #${i + 1}.`,
          });
          return;
        }
      } else {
        if (!(inv.poNumber || '').trim()) {
          showToast({
            variant: 'warning',
            title: 'PO Number Required',
            message: `Scan Invoice #${i + 1} to capture the PO number.`,
          });
          return;
        }
        if (!(inv.invoiceNumber || '').trim()) {
          showToast({
            variant: 'warning',
            title: 'Invoice Number Required',
            message: `Scan Invoice #${i + 1} to capture the invoice number.`,
          });
          return;
        }
        if (!(inv.materialName || '').trim() || !(inv.quantity || '').trim()) {
          showToast({
            variant: 'warning',
            title: 'Invoice Incomplete',
            message: `Enter material name and quantity for Invoice #${i + 1}.`,
          });
          return;
        }
        if (isUnloading && !inv.outsideCompany.trim()) {
          showToast({
            variant: 'warning',
            title: 'Vendor Company Required',
            message: `Enter vendor company name for Invoice #${i + 1}.`,
          });
          return;
        }
        if (inv.isManualEdit) {
          if (!inv.manualReasonCode) {
            showToast({
              variant: 'warning',
              title: 'Reason Required',
              message: `Select a reason for overriding the PO number on Invoice #${i + 1}.`,
            });
            return;
          }
          if (inv.manualReasonCode === 'other' && !inv.manualReasonCustom?.trim()) {
            showToast({
              variant: 'warning',
              title: 'Reason Required',
              message: `Specify the PO override reason for Invoice #${i + 1}.`,
            });
            return;
          }
        }
      }
    }
    onSubmit();
  };

  return (
    <section className="uws-card rounded-none p-4 sm:p-5 flex flex-col gap-4 max-h-full lg:h-full min-h-0 animate-surface-enter">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <h2 className="font-display text-headline-md text-ink-primary">Invoice Details</h2>

        <div className="flex items-center gap-2">
          {allowMultiple && courierMultiAllowed && transactionType === 'courier' && (
            <button
              type="button"
              onClick={handleAddInvoice}
              className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
            >
              <Icon name="add" size={17} />
              Add Invoice
            </button>
          )}
          {onSecondaryAction && secondaryLabel && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm"
            >
              <Icon name={secondaryIcon} size={16} />
              {secondaryLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onReset}
            className="h-9 px-3 rounded-none bg-gradient-to-r from-[#EA580C] to-[#F97316] hover:from-[#C2410C] hover:to-[#EA580C] text-white font-semibold text-body-sm inline-flex items-center gap-1.5 shadow-sm transition-all duration-state ease-state"
          >
            <Icon name={resetIcon} size={17} />
            {resetLabel}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
        {invoices.map((inv, index) => (
          <div key={inv.id} className="border border-border-subtle bg-surface-low p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-mono-md font-semibold text-primary">
                INVOICE #{index + 1}
              </span>
              <div className="flex items-center gap-2">
                {invoices.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveInvoice(index)}
                    className="h-8 w-8 border border-border-subtle bg-surface-bright hover:bg-status-error-container text-ink-secondary hover:text-status-error flex items-center justify-center"
                    aria-label="Remove invoice"
                  >
                    <Icon name="delete" size={16} />
                  </button>
                )}
              </div>
            </div>

            {isNoWeighmentOrCourier ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    Serving Company<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                  </label>
                  <SearchableSelect
                    value={inv.insideCompany}
                    onChange={(val) => updateInvoice(index, { insideCompany: val })}
                    options={INSIDE_COMPANIES}
                    hideClear
                  />
                </div>

                <div>
                  <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                    Bill Image<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <label className="uws-btn-secondary rounded-none h-9 px-3 text-body-sm cursor-pointer">
                      <Icon name="upload_file" size={17} />
                      {inv.billImageDataUrl ? 'Change Bill Image' : 'Upload Bill Image'}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handleBillImageUpload(index, e)}
                        className="hidden"
                      />
                    </label>
                    {inv.billImageDataUrl && (
                      <img
                        src={inv.billImageDataUrl}
                        alt={`Bill ${index + 1}`}
                        className="h-9 w-14 object-cover border border-border-subtle"
                      />
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Section 1: PO Number & Invoice Number (scanned from invoice, override with fingerprint) */}
                <section className="border border-border-subtle bg-surface-bright p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon name="qr_code_scanner" size={18} className="text-primary dark:text-primary-tint shrink-0" />
                      <h3 className="text-label-sm uppercase font-bold text-ink-primary">PO & Invoice Number</h3>
                      {inv.ocrProcessed && (
                        <span
                          className={`uws-pill font-mono text-white ${
                            inv.isManualEdit ? 'bg-[#EA580C]' : 'bg-[#16A34A]'
                          }`}
                        >
                          {inv.isManualEdit ? 'Overridden' : 'Scanned'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleScanInvoice(index)}
                        disabled={scanningIndex === index}
                        className="uws-btn-primary rounded-none px-3 text-body-sm"
                      >
                        <Icon name="document_scanner" size={16} />
                        {scanningIndex === index
                          ? 'Extracting...'
                          : inv.ocrProcessed
                            ? 'Retake Scan'
                            : 'Scan Invoice'}
                      </button>
                      {inv.ocrProcessed && (
                        <button
                          type="button"
                          onClick={() => handleTogglePoOverride(index)}
                          className="uws-btn-secondary rounded-none px-3 text-body-sm"
                        >
                          <Icon name={inv.isEditingOcr ? 'undo' : 'edit'} size={16} />
                          {inv.isEditingOcr ? 'Revert' : 'Override'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
                    {inv.billImageDataUrl && (
                      <div className="w-full sm:w-[420px] shrink-0">
                        <div className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                          Challan Image
                        </div>
                        <a
                          href={inv.billImageDataUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open full image"
                          className="group relative block border border-border-subtle bg-white hover:border-primary transition-colors duration-state ease-state"
                        >
                          <img
                            src={inv.billImageDataUrl}
                            alt={`Challan ${index + 1}`}
                            className="w-full h-56 object-contain"
                          />
                          <span className="absolute bottom-2 right-2 h-7 px-2 inline-flex items-center gap-1 bg-primary text-primary-foreground text-[11px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity duration-state ease-state">
                            <Icon name="open_in_full" size={14} />
                            View
                          </span>
                        </a>
                      </div>
                    )}
                    <div className="w-full sm:w-64 shrink-0 space-y-3">
                      <div>
                        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                          PO Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                        </label>
                        <input
                          type="text"
                          value={inv.poNumber || ''}
                          disabled={!inv.isEditingOcr}
                          onChange={(e) =>
                            updateInvoice(index, { poNumber: e.target.value.toUpperCase() })
                          }
                          placeholder={inv.ocrProcessed ? 'Enter PO number' : 'Scan invoice to read PO number'}
                          className="uws-input rounded-none h-9 font-mono text-mono-md uppercase disabled:bg-surface-low"
                        />
                      </div>
                      <div>
                        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                          Invoice Number<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                        </label>
                        <input
                          type="text"
                          value={inv.invoiceNumber || ''}
                          disabled={!inv.isEditingOcr}
                          onChange={(e) =>
                            updateInvoice(index, { invoiceNumber: e.target.value.toUpperCase() })
                          }
                          placeholder={
                            inv.ocrProcessed ? 'Enter invoice number' : 'Scan invoice to read invoice number'
                          }
                          className="uws-input rounded-none h-9 font-mono text-mono-md uppercase disabled:bg-surface-low"
                        />
                      </div>
                    </div>
                  </div>

                  {inv.ocrProcessed && (inv.isEditingOcr || inv.isManualEdit) && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 border border-border-subtle bg-secondary-container/40">
                      <div className={inv.manualReasonCode === 'other' ? '' : 'sm:col-span-2'}>
                        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                          PO / Invoice Override Reason<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                        </label>
                        <SearchableSelect
                          value={inv.manualReasonCode || ''}
                          onChange={(val) => updateInvoice(index, { manualReasonCode: val })}
                          options={MANUAL_OVERRIDE_REASONS}
                          placeholder="Select reason"
                        />
                      </div>

                      {inv.manualReasonCode === 'other' && (
                        <div>
                          <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                            Specify Reason<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                          </label>
                          <input
                            type="text"
                            value={inv.manualReasonCustom || ''}
                            onChange={(e) =>
                              updateInvoice(index, { manualReasonCustom: e.target.value })
                            }
                            placeholder="Write reason"
                            className="uws-input rounded-none h-9"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </section>

                {/* Section 2: Invoice details */}
                <section className="border border-border-subtle bg-surface-bright p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon name="receipt_long" size={18} className="text-primary dark:text-primary-tint shrink-0" />
                      <h3 className="text-label-sm uppercase font-bold text-ink-primary">Invoice Details</h3>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        Serving Company<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                      </label>
                      <SearchableSelect
                        value={inv.insideCompany}
                        onChange={(val) => updateInvoice(index, { insideCompany: val })}
                        options={INSIDE_COMPANIES}
                        hideClear
                      />
                    </div>

                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        Vendor Company Name
                        {isUnloading && <span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>}
                      </label>
                      <input
                        type="text"
                        value={inv.outsideCompany}
                        onChange={(e) => updateInvoice(index, { outsideCompany: e.target.value })}
                        placeholder={isUnloading ? 'Required for unloading' : 'Enter vendor company'}
                        className="uws-input rounded-none disabled:bg-surface-low"
                      />
                    </div>

                    <div>
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                        Material Name<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                      </label>
                      <SearchableSelect
                        value={inv.materialName}
                        onChange={(val) => updateInvoice(index, { materialName: val })}
                        options={materialOptions}
                        placeholder="Select material"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">
                          Quantity<span className="text-[#EF4444] text-[14px] leading-none font-extrabold ml-1 align-middle" aria-hidden="true">*</span>
                        </label>
                        <input
                          type="number"
                          value={inv.quantity}
                          onChange={(e) => updateInvoice(index, { quantity: e.target.value })}
                          placeholder="0"
                          className="uws-input rounded-none font-mono text-mono-md disabled:bg-surface-low"
                        />
                      </div>
                      <div>
                        <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">Unit</label>
                        {/* Unit is always KG */}
                        <div className="uws-input rounded-none h-9 flex items-center font-mono text-mono-md text-ink-primary bg-surface-low cursor-default select-none">
                          KG
                        </div>
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-label-sm uppercase font-bold text-ink-secondary mb-1.5">Comments</label>
                      <input
                        type="text"
                        value={inv.comment}
                        onChange={(e) => updateInvoice(index, { comment: e.target.value })}
                        placeholder="Enter remarks"
                        className="uws-input rounded-none"
                      />
                    </div>

                  </div>
                </section>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="shrink-0 flex justify-end pt-3 border-t border-border-subtle">
        <button
          type="button"
          onClick={handleFinalSubmit}
          className="uws-btn-primary rounded-none px-6"
        >
          <Icon name="check_circle" size={18} />
          {submitLabel}
        </button>
      </div>
    </section>
  );
}
