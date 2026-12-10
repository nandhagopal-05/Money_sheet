import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  Settings,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppSettings, CurrencyCode, FinanceState, Transaction } from '../types/finance';
import { parseSpreadsheetFile } from '../utils/excel';

interface DataTabProps {
  state: FinanceState;
  year: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportXlsx: () => void;
  onExportCsv: () => void;
  onImportTransactions: (rows: Transaction[], mode: 'merge' | 'replace') => void;
  onClearAllData: () => void;
}

export const DataTab: React.FC<DataTabProps> = ({
  state,
  year,
  onUpdateSettings,
  onExportXlsx,
  onExportCsv,
  onImportTransactions,
  onClearAllData,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importMsg, setImportMsg] = useState<string>('');
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseSpreadsheetFile(file);
      if (parsed.length === 0) {
        setImportMsg(
          'No valid rows found. Make sure your Excel/CSV has columns like Date, Type, Category, Description, Amount.'
        );
      } else {
        onImportTransactions(parsed, importMode);
        setImportMsg(
          `Successfully ${importMode === 'replace' ? 'loaded' : 'added'} ${parsed.length} rows from ${file.name}.`
        );
      }
    } catch {
      setImportMsg('Could not read that file. Please upload a valid .xlsx, .xls, or .csv file.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      {/* Excel Export & Import */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Excel (.xlsx) &amp; CSV Sync
            </h2>
            <p className="text-xs text-slate-500">
              All data is stored privately on this device. Export anytime to open in Microsoft Excel, Google Sheets, or Apple Numbers.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onExportXlsx}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-2xs transition"
          >
            <Download className="w-4 h-4" />
            Export Full Excel Workbook ({year}.xlsx)
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition"
          >
            <Download className="w-4 h-4" />
            Export Transactions (.csv)
          </button>
        </div>

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Import from Excel (.xlsx / .csv)
            </span>
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  importMode === 'merge' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Add to existing
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-2.5 py-1 rounded-md font-medium ${
                  importMode === 'replace' ? 'bg-white text-rose-600 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Replace sheet
              </button>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/40 text-slate-700 text-sm font-medium transition"
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            Choose Excel (.xlsx) or CSV File to Import
          </button>

          {importMsg && (
            <div className="text-xs px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
              {importMsg}
            </div>
          )}
        </div>
      </div>

      {/* App Settings */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-slate-700" />
          <h3 className="text-base font-bold text-slate-900">Money Targets &amp; Settings</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <label className="block">
            <span className="text-xs font-medium text-slate-500">Default Currency</span>
            <select
              value={state.settings.currencyCode}
              onChange={(e) =>
                onUpdateSettings({ currencyCode: e.target.value as CurrencyCode })
              }
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-medium"
            >
              <option value="TWD">NTD — Taiwan Dollars (NT$)</option>
              <option value="USD">USD — US Dollars ($)</option>
              <option value="SGD">SGD — Singapore Dollars (S$)</option>
              <option value="MYR">MYR — Malaysian Ringgit (RM)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Yearly Savings Goal</span>
            <input
              type="number"
              min={0}
              step={5000}
              placeholder="e.g. 240000"
              value={state.settings.yearlySavingsGoal}
              onChange={(e) =>
                onUpdateSettings({
                  yearlySavingsGoal: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold tabular-nums"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Target Monthly Save %</span>
            <input
              type="number"
              min={1}
              max={90}
              value={state.settings.targetSavingsRate}
              onChange={(e) =>
                onUpdateSettings({
                  targetSavingsRate: Math.min(90, Math.max(1, Number(e.target.value) || 20)),
                })
              }
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold tabular-nums"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-slate-500">Payday (Day of Month)</span>
            <input
              type="number"
              min={1}
              max={31}
              value={state.settings.paydayDay}
              onChange={(e) =>
                onUpdateSettings({
                  paydayDay: Math.min(31, Math.max(1, Number(e.target.value) || 5)),
                })
              }
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-slate-200 font-semibold tabular-nums"
            />
          </label>
        </div>
      </div>

      {/* Add to Phone Home Screen (PWA Guide) */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm sm:text-base">
          <Smartphone className="w-5 h-5 text-emerald-700" />
          <span>Install on Your Phone Home Screen (PWA)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-emerald-950/90">
          <div className="bg-white/80 rounded-xl p-3 border border-emerald-100 space-y-1">
            <div className="font-bold">iPhone (Safari)</div>
            <p>1. Open this app URL in Safari.</p>
            <p>2. Tap the Share button (square with arrow).</p>
            <p>3. Tap "Add to Home Screen" → Add.</p>
          </div>
          <div className="bg-white/80 rounded-xl p-3 border border-emerald-100 space-y-1">
            <div className="font-bold">Android (Chrome)</div>
            <p>1. Open this app URL in Chrome.</p>
            <p>2. Tap the ⋮ menu in the top right.</p>
            <p>3. Tap "Install App" or "Add to Home screen".</p>
          </div>
        </div>
      </div>

      {/* Reset / Start Fresh */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Reset Data</h3>
        <div className="flex flex-wrap gap-2.5">
          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All Data &amp; Start Fresh
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setConfirmClear(false);
                  setImportMsg('All data cleared.');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
              >
                Confirm Erase Everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
