import { useState } from 'react';
import { extractApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import AlertBanner from './AlertBanner';
import ConfirmModal from './ConfirmModal';
import { DownloadIcon, UploadCloudIcon } from './Icons';
import Modal from './Modal';
import StatusBadge from './StatusBadge';

function formatBytes(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ExcelBulkModal({
  open,
  onClose,
  title,
  subtitle,
  columns,
  onDownloadTemplate,
  onPreviewFile,
  onImportFile,
  onImportSuccess,
}) {
  const toast = useToast();
  const [selectedFile, setSelectedFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [previewFilter, setPreviewFilter] = useState('ALL'); // 'ALL' | 'VALID' | 'INVALID'
  const [previewData, setPreviewData] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);
  const [confirmPartialOpen, setConfirmPartialOpen] = useState(false);

  const resetState = () => {
    setSelectedFile(null);
    setDragActive(false);
    setUploadPercent(0);
    setPreviewFilter('ALL');
    setPreviewData(null);
    setImportResult(null);
    setErrorMsg('');
    setLoadingPreview(false);
    setImporting(false);
    setConfirmPartialOpen(false);
  };

  const handleClose = () => {
    resetState();
    onClose?.();
  };

  const handleFileChange = async (file) => {
    if (!file) return;
    setSelectedFile(file);
    setPreviewData(null);
    setImportResult(null);
    setPreviewFilter('ALL');
    setErrorMsg('');
    setUploadPercent(10);
    setLoadingPreview(true);
    try {
      const result = await onPreviewFile(file, (evt) => {
        if (evt.total) {
          setUploadPercent(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
        }
      });
      setUploadPercent(100);
      setPreviewData(result);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to parse and validate Excel file.');
      setErrorMsg(msg);
      toast.error(msg, 'Excel Validation Error');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFileChange(file);
  };

  const executeImport = async () => {
    if (!selectedFile) return;
    setConfirmPartialOpen(false);
    setImporting(true);
    setUploadPercent(15);
    setErrorMsg('');
    try {
      const result = await onImportFile(selectedFile, (evt) => {
        if (evt.total) {
          setUploadPercent(Math.min(95, Math.round((evt.loaded / evt.total) * 100)));
        }
      });
      setUploadPercent(100);
      setImportResult(result);
      toast.success(
        `${result.imported_count} record(s) imported, ${result.rejected_count} rejected.`,
        'Excel Import Completed'
      );
      onImportSuccess?.(result);
    } catch (err) {
      const msg = extractApiError(err, 'Failed to import Excel data.');
      setErrorMsg(msg);
      toast.error(msg, 'Import Failed');
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmClick = () => {
    if (!previewData || previewData.valid_count === 0) return;
    if (previewData.invalid_count > 0) {
      setConfirmPartialOpen(true);
    } else {
      executeImport();
    }
  };

  const filteredRows = (previewData?.rows || []).filter((r) => {
    if (previewFilter === 'VALID') return r.is_valid;
    if (previewFilter === 'INVALID') return !r.is_valid;
    return true;
  });

  return (
    <>
      <Modal
        open={open}
        onClose={importing ? undefined : handleClose}
        title={title}
        subtitle={subtitle}
        maxWidth="max-w-5xl"
        footer={
          <>
            <button
              type="button"
              onClick={handleClose}
              disabled={importing}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {importResult ? 'Done' : 'Cancel'}
            </button>
            {previewData && !importResult && (
              <button
                type="button"
                onClick={handleConfirmClick}
                disabled={importing || previewData.valid_count === 0}
                className="rounded-xl bg-[#182026] px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {importing
                  ? 'Importing...'
                  : `Confirm & Import (${previewData.valid_count} Valid)`}
              </button>
            )}
          </>
        }
      >
        <div className="space-y-5">
          {/* Template & Instructions Strip */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-teal-200/80 bg-teal-50/50 p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-teal-950">
                1. Download Official Excel Template (.xlsx)
              </p>
              <p className="text-xs text-teal-900/75">
                Columns: <span className="font-medium text-teal-950">{columns.map((c) => c.key).join(', ')}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#0F766E] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F766E] transition hover:bg-teal-50"
            >
              <DownloadIcon className="h-4 w-4" />
              Download Template
            </button>
          </div>

          {/* Drag-and-Drop Upload Area */}
          {!importResult && (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setDragActive(false);
              }}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
                dragActive
                  ? 'border-[#0F766E] bg-teal-50/70 ring-4 ring-teal-500/10'
                  : 'border-slate-300 bg-slate-50/60 hover:border-[#0F766E] hover:bg-teal-50/25'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100/80 text-[#0F766E]">
                <UploadCloudIcon className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                {selectedFile
                  ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                  : 'Drag & drop your Excel file here, or click to browse'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Only .xlsx spreadsheets are accepted. Rows are validated and previewed before saving.
              </p>
              <input
                type="file"
                accept=".xlsx,.xlsm"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  handleFileChange(file);
                }}
              />
            </label>
          )}

          {/* Upload Progress Bar */}
          {(loadingPreview || importing) && (
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span>
                  {loadingPreview
                    ? 'Parsing and validating Excel rows...'
                    : 'Importing validated records into database...'}
                </span>
                <span className="tabular-nums">{uploadPercent}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                  style={{ width: `${uploadPercent}%` }}
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <AlertBanner
              type="error"
              title="Validation Error"
              message={errorMsg}
              onClose={() => setErrorMsg('')}
            />
          )}

          {/* Import Result Summary */}
          {importResult && (
            <div className="space-y-4">
              <AlertBanner
                type={importResult.rejected_count > 0 ? 'warning' : 'success'}
                title="Excel Import Summary"
                message={`Processed ${importResult.total_rows} row(s): ${importResult.imported_count} imported successfully, ${importResult.rejected_count} rejected.`}
              />
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
                  <p className="text-xs font-medium text-slate-500">Total Rows</p>
                  <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                    {importResult.total_rows}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
                  <p className="text-xs font-medium text-emerald-700">Successfully Imported</p>
                  <p className="mt-1 text-xl font-bold text-emerald-800 tabular-nums">
                    {importResult.imported_count}
                  </p>
                </div>
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-center">
                  <p className="text-xs font-medium text-rose-700">Rejected</p>
                  <p className="mt-1 text-xl font-bold text-rose-800 tabular-nums">
                    {importResult.rejected_count}
                  </p>
                </div>
              </div>

              {importResult.rejected_records?.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-rose-200">
                  <div className="bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-900">
                    Rejected Rows Details
                  </div>
                  <div className="max-h-56 divide-y divide-rose-100 overflow-y-auto bg-white">
                    {importResult.rejected_records.map((rec) => (
                      <div
                        key={rec.row_number}
                        className="flex items-start justify-between gap-4 px-4 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-slate-700">Row {rec.row_number}</span>
                        <span className="flex-1 text-rose-700">{rec.errors?.join(' ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Validation Preview Table */}
          {previewData && !importResult && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
                  {[
                    { key: 'ALL', label: `All (${previewData.total_rows})` },
                    { key: 'VALID', label: `Valid (${previewData.valid_count})` },
                    { key: 'INVALID', label: `Invalid (${previewData.invalid_count})` },
                  ].map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setPreviewFilter(pill.key)}
                      className={`rounded-lg px-3 py-1 font-semibold transition ${
                        previewFilter === pill.key
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <p className="text-xs text-slate-500">
                  Invalid or duplicate rows are highlighted and will be skipped automatically.
                </p>
              </div>

              <div className="max-h-80 overflow-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                  <thead className="sticky top-0 bg-slate-50">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold text-slate-600 uppercase">Row</th>
                      {columns.map((c) => (
                        <th key={c.key} className="px-3 py-2.5 font-semibold text-slate-600 uppercase">
                          {c.label}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 font-semibold text-slate-600 uppercase">Status</th>
                      <th className="px-3 py-2.5 font-semibold text-slate-600 uppercase">
                        Validation Message
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredRows.map((row) => (
                      <tr
                        key={row.row_number}
                        className={row.is_valid ? 'bg-white' : 'bg-rose-50/55'}
                      >
                        <td className="px-3 py-2 font-medium text-slate-500 tabular-nums">{row.row_number}</td>
                        {columns.map((c) => (
                          <td key={c.key} className="px-3 py-2 text-slate-800">
                            {row.data?.[c.key] ?? '—'}
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          <StatusBadge
                            label={row.is_valid ? 'Valid' : 'Invalid'}
                            tone={row.is_valid ? 'emerald' : 'rose'}
                          />
                        </td>
                        <td className="px-3 py-2 text-rose-700">
                          {row.errors?.length ? row.errors.join(' ') : 'Ready to import'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={confirmPartialOpen}
        onClose={() => setConfirmPartialOpen(false)}
        onConfirm={executeImport}
        title="Confirm Partial Excel Import"
        message={
          previewData
            ? `${previewData.invalid_count} invalid or duplicate row(s) will be rejected. Proceed with importing the ${previewData.valid_count} valid record(s)?`
            : ''
        }
        confirmLabel="Import Valid Records"
      />
    </>
  );
}
