import React, { useEffect, useRef, useState } from 'react';
import { StockItem } from '../../../store/medisinaStore';
import {
  BOTICA_ID,
  DOSAGE_FORMS,
  DOSAGE_PRESET_CHIPS,
  PACKAGING_UNITS,
  STOCK_OCR_PRESETS,
} from '../constants';
import { TrendingMedicine } from '../types';
import { getDefaultExpiryDate, predictAssignedStockCode } from '../utils';

interface AddStockModalProps {
  stockItems: StockItem[];
  initialMedicine?: TrendingMedicine | null;
  onClose: () => void;
  onPublish: (input: {
    medName: string;
    stockCount: number;
    unitPrice: number;
    dosage: string;
    attachToReminders: boolean;
    photoUrl?: string;
    genericName?: string;
    brandName?: string;
    dosageForm?: string;
    packagingUnit?: string;
    rxRequired?: boolean;
    expiryDate?: string;
    batchNumber?: string;
    reorderThreshold?: number;
  }) => void;
  onNotify: (message: string) => void;
}

/** Accessible Picture-to-Stock modal (<15s flow) with full Philippine botica fields. */
export const AddStockModal: React.FC<AddStockModalProps> = ({
  stockItems,
  initialMedicine,
  onClose,
  onPublish,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [snapStatus, setSnapStatus] = useState('OCR ready · 11s elapsed');
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [captureStartedAt, setCaptureStartedAt] = useState<number | null>(null);

  const [medName, setMedName] = useState(
    initialMedicine
      ? `${initialMedicine.genericName} ${initialMedicine.strengthForm}`
      : STOCK_OCR_PRESETS[0].name
  );
  const [brandName, setBrandName] = useState(initialMedicine?.commonReference ?? '');
  const [dosageForm, setDosageForm] = useState<string>(initialMedicine?.dosageForm ?? 'Tablet');
  const [packagingUnit, setPackagingUnit] = useState<string>('Per Tab/Cap');
  const [rxRequired, setRxRequired] = useState<boolean>(initialMedicine?.rxRequired ?? true);
  const [stockCount, setStockCount] = useState<string>(
    String(initialMedicine?.recommendedSafetyStock ?? STOCK_OCR_PRESETS[0].count)
  );
  const [unitPrice, setUnitPrice] = useState<string>(
    initialMedicine?.defaultPrice ?? STOCK_OCR_PRESETS[0].price
  );
  const [reorderThreshold, setReorderThreshold] = useState<string>('15');
  const [expiryDate, setExpiryDate] = useState<string>(getDefaultExpiryDate);
  const [batchNumber, setBatchNumber] = useState<string>('');
  const [dosage, setDosage] = useState<string>(
    initialMedicine?.defaultDosage ?? STOCK_OCR_PRESETS[0].dosage
  );
  const [attachReminders, setAttachReminders] = useState(true);

  useEffect(() => {
    if (!initialMedicine) return;
    setMedName(`${initialMedicine.genericName} ${initialMedicine.strengthForm}`);
    setBrandName(initialMedicine.commonReference);
    setDosageForm(initialMedicine.dosageForm);
    setRxRequired(initialMedicine.rxRequired);
    setStockCount(String(initialMedicine.recommendedSafetyStock));
    setUnitPrice(initialMedicine.defaultPrice);
    setDosage(initialMedicine.defaultDosage);
    setCaptureStartedAt(Date.now());
    setSnapStatus(`Pre-filled from PNDF #${initialMedicine.rank}`);
  }, [initialMedicine]);

  const handleFileCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCapturedPhotoUrl(reader.result);
        setCaptureStartedAt(Date.now());
        setSnapStatus('Photo captured · live timer running');
        onNotify('Packaging photo captured — verify fields & publish');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDemoPreset = () => {
    const nextIdx = (presetIdx + 1) % STOCK_OCR_PRESETS.length;
    const preset = STOCK_OCR_PRESETS[nextIdx];
    setPresetIdx(nextIdx);
    setMedName(preset.name);
    setStockCount(String(preset.count));
    setUnitPrice(preset.price);
    setDosage(preset.dosage);
    setCaptureStartedAt(Date.now());
    setSnapStatus('Demo preset loaded · live timer running');
    onNotify(`Demo preset loaded: ${preset.name}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCount = Math.max(1, Number.parseInt(stockCount, 10) || 42);
    const parsedPrice = Math.max(0.5, Number.parseFloat(unitPrice) || 6.5);
    const parsedThreshold = Math.max(1, Number.parseInt(reorderThreshold, 10) || 15);
    const assignedCode = predictAssignedStockCode(stockItems, medName, BOTICA_ID);

    onPublish({
      medName,
      genericName: medName,
      brandName: brandName.trim() || undefined,
      dosageForm,
      packagingUnit,
      rxRequired,
      stockCount: parsedCount,
      unitPrice: parsedPrice,
      reorderThreshold: parsedThreshold,
      expiryDate: expiryDate || undefined,
      batchNumber: batchNumber.trim() || undefined,
      dosage,
      attachToReminders: attachReminders,
      photoUrl: capturedPhotoUrl ?? undefined,
    });

    if (captureStartedAt !== null) {
      const elapsedSec = ((Date.now() - captureStartedAt) / 1000).toFixed(1);
      onNotify(`${medName} (${assignedCode}) published in ${elapsedSec}s (<15s target)`);
    } else {
      onNotify(`${medName} (${assignedCode}) published ("Confirmed just now")`);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add Stock Picture-to-Stock"
      onClick={onClose}
      className="fixed inset-0 z-40 bg-on-surface/60 flex items-center justify-center p-page-margin"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md shadow-xl"
      >
        <div className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
          <div className="min-w-0">
            <h3 className="font-headline text-headline-md text-on-surface">Add Stock</h3>
            <p className="font-body text-label-sm text-on-surface-variant">
              Picture-to-Stock &amp; FEFO shelf entry (&lt;15s)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Add Stock modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-md bg-surface-container text-on-surface hover:bg-surface-container-high shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileCapture}
          className="hidden"
        />

        {/* Capture Card */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-xs">
            <button
              type="button"
              onClick={handleDemoPreset}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant text-on-surface font-label text-label-sm whitespace-nowrap hover:bg-surface-container transition-colors"
            >
              <span>Demo Preset</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-gutter-xs min-h-[44px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap hover:bg-primary-container transition-colors"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                photo_camera
              </span>
              <span>Snap</span>
            </button>
          </div>

          <div className="bg-surface-container-low border border-outline-variant rounded-DEFAULT p-gutter-sm flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              {capturedPhotoUrl ? (
                <img
                  src={capturedPhotoUrl}
                  alt="Captured medicine packaging"
                  className="w-11 h-11 rounded-DEFAULT object-cover shrink-0 border border-outline-variant"
                />
              ) : (
                <div className="w-11 h-11 rounded-DEFAULT bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    inventory_2
                  </span>
                </div>
              )}
              <div className="min-w-0">
                <p className="font-label text-label-sm text-on-surface">Box Photo</p>
                <p className="font-mono text-mono-sm text-on-surface-variant truncate">
                  {snapStatus}
                </p>
              </div>
            </div>
            <span
              className="material-symbols-outlined text-title-md text-primary shrink-0"
              aria-hidden="true"
            >
              check_circle
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          {/* Medicine Identity Card */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface">
                Generic Name &amp; Strength
              </span>
              <input
                type="text"
                required
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                className="w-full min-h-[44px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface">
                Brand Name (optional)
              </span>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Norvasc, Biogesic"
                className="w-full min-h-[44px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              />
            </label>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">Dosage Form</span>
                <select
                  value={dosageForm}
                  onChange={(e) => setDosageForm(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                >
                  {DOSAGE_FORMS.map((form) => (
                    <option key={form} value={form}>
                      {form}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">Packaging Unit</span>
                <select
                  value={packagingUnit}
                  onChange={(e) => setPackagingUnit(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
                >
                  {PACKAGING_UNITS.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
              <span className="font-label text-label-sm text-on-surface">Dispensing Class</span>
              <div className="grid grid-cols-2 gap-gutter-xs">
                {[
                  { value: true, label: 'Rx Required' },
                  { value: false, label: 'OTC' },
                ].map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setRxRequired(opt.value)}
                    className={`min-h-[36px] px-gutter-sm rounded-DEFAULT font-label text-label-sm transition-colors ${
                      rxRequired === opt.value
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing, Quantity & FEFO Card */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <div className="grid grid-cols-3 gap-gutter-xs">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">Qty</span>
                <input
                  type="number"
                  min={1}
                  value={stockCount}
                  onChange={(e) => setStockCount(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">Price (₱)</span>
                <input
                  type="text"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">Low Alert</span>
                <input
                  type="number"
                  min={1}
                  value={reorderThreshold}
                  onChange={(e) => setReorderThreshold(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-md text-on-surface tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-gutter-sm">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">FEFO Expiry</span>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface"
                />
              </label>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface">Batch / Lot #</span>
                <input
                  type="text"
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="Optional"
                  className="w-full min-h-[44px] px-gutter-sm rounded-md bg-surface-container-low border border-outline-variant font-mono text-mono-sm text-on-surface"
                />
              </label>
            </div>
          </div>

          {/* Dosage & Reminder Card */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-md p-gutter-md flex flex-col gap-gutter-sm">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface">
                Recommended Dosage (for Reminders)
              </span>
              <input
                type="text"
                value={dosage}
                onChange={(e) => setDosage(e.target.value)}
                className="w-full min-h-[44px] px-gutter-md rounded-md bg-surface-container-low border border-outline-variant text-body-md text-on-surface"
              />
            </label>
            <div className="flex flex-wrap gap-gutter-xs" aria-label="Dosage quick presets">
              {DOSAGE_PRESET_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setDosage(chip)}
                  className="min-h-[36px] px-gutter-sm py-gutter-xs rounded-DEFAULT bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-high transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-gutter-sm bg-surface-container-low rounded-DEFAULT p-gutter-sm cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={attachReminders}
                onChange={(e) => setAttachReminders(e.target.checked)}
                className="rounded-sm text-primary focus:ring-primary w-4 h-4"
              />
              <span className="font-body text-body-md text-on-surface">
                Attach dosage to patient&apos;s reminder queue
              </span>
            </label>
          </div>

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-md bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change ease-state-change"
          >
            Publish to Live Stock
          </button>
        </form>
      </div>
    </div>
  );
};
