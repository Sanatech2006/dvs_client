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
              className="dvs-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
            >
              {importResult ? 'Done' : 'Cancel'}
            </button>
            {previewData && !importResult && (
              <button
                type="button"
                onClick={handleConfirmClick}
                disabled={importing || previewData.valid_count === 0}
                className="dvs-btn-primary rounded-full px-5 py-2 text-sm font-semibold"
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
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE3FF] bg-[#F3F5FF] p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#12131A]">
                1. Download Official Excel Template (.xlsx)
              </p>
              <p className="text-xs text-[#646A7B]">
                Columns:{' '}
                <span className="font-medium text-[#12131A]">
                  {columns.map((c) => c.key).join(', ')}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="dvs-btn-secondary inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
            >
              <DownloadIcon className="h-4 w-4 text-[#3E38F5]" />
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
                  ? 'border-[#3E38F5] bg-[#EEF2FF] ring-4 ring-[#3E38F5]/12'
                  : 'border-[#D5DBE9] bg-[#F7F8FC] hover:border-[#3E38F5] hover:bg-[#F3F5FF]'
              }`}
            >
              <div className="dvs-icon-frame flex h-12 w-12 items-center justify-center rounded-2xl">
                <UploadCloudIcon className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#12131A]">
                {selectedFile
                  ? `${selectedFile.name} (${formatBytes(selectedFile.size)})`
                  : 'Drag & drop your Excel file here, or click to browse'}
              </p>
              <p className="mt-1 text-xs text-[#646A7B]">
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
            <div className="space-y-1.5 rounded-2xl border border-[#EAECEF] bg-[#F7F8FC] p-3.5">
              <div className="flex items-center justify-between text-xs font-medium text-[#333747]">
                <span>
                  {loadingPreview
                    ? 'Parsing and validating Excel rows...'
                    : 'Importing validated records into database...'}
                </span>
                <span className="tabular-nums text-[#12131A]">{uploadPercent}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#E6E9F2]">
                <div
                  className="h-full rounded-full bg-[#3E38F5] transition-all duration-200"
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
                <div className="rounded-2xl border border-[#EAECEF] bg-[#F7F8FC] p-3.5 text-center">
                  <p className="text-xs font-medium text-[#646A7B]">Total Rows</p>
                  <p className="mt-1 text-xl font-bold text-[#12131A] tabular-nums">
                    {importResult.total_rows}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3.5 text-center">
                  <p className="text-xs font-medium text-[#047857]">Successfully Imported</p>
                  <p className="mt-1 text-xl font-bold text-[#065F46] tabular-nums">
                    {importResult.imported_count}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#FECDD3] bg-[#FFF1F2] p-3.5 text-center">
                  <p className="text-xs font-medium text-[#BE123C]">Rejected</p>
                  <p className="mt-1 text-xl font-bold text-[#9F1239] tabular-nums">
                    {importResult.rejected_count}
                  </p>
                </div>
              </div>

              {importResult.rejected_records?.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-[#FECDD3]">
                  <div className="bg-[#FFF1F2] px-4 py-2 text-xs font-semibold text-[#BE123C]">
                    Rejected Rows Details
                  </div>
                  <div className="max-h-56 divide-y divide-[#FFE4E6] overflow-y-auto bg-white">
                    {importResult.rejected_records.map((rec) => (
                      <div
                        key={rec.row_number}
                        className="flex items-start justify-between gap-4 px-4 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-[#12131A]">Row {rec.row_number}</span>
                        <span className="flex-1 text-[#BE123C]">{rec.errors?.join(' ')}</span>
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
                <div className="inline-flex rounded-full border border-[#EAECEF] bg-[#F4F5FA] p-1 text-xs">
                  {[
                    { key: 'ALL', label: `All (${previewData.total_rows})` },
                    { key: 'VALID', label: `Valid (${previewData.valid_count})` },
                    { key: 'INVALID', label: `Invalid (${previewData.invalid_count})` },
                  ].map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      onClick={() => setPreviewFilter(pill.key)}
                      className={`rounded-full px-3.5 py-1 font-semibold transition ${
                        previewFilter === pill.key
                          ? 'bg-[#3E38F5] text-white shadow-xs'
                          : 'text-[#646A7B] hover:text-[#12131A]'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <p className="text-xs text-[#646A7B]">
                  Invalid or duplicate rows are highlighted and will be skipped automatically.
                </p>
              </div>

              <div className="max-h-80 overflow-auto rounded-2xl border border-[#EAECEF]">
                <table className="min-w-full divide-y divide-[#ECEEF4] text-left text-xs">
                  <thead className="sticky top-0 bg-[#F7F8FC]">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold text-[#646A7B] uppercase">Row</th>
                      {columns.map((c) => (
                        <th key={c.key} className="px-3 py-2.5 font-semibold text-[#646A7B] uppercase">
                          {c.label}
                        </th>
                      ))}
                      <th className="px-3 py-2.5 font-semibold text-[#646A7B] uppercase">Status</th>
                      <th className="px-3 py-2.5 font-semibold text-[#646A7B] uppercase">
                        Validation Message
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F3F8] bg-white">
                    {filteredRows.map((row) => (
                      <tr
                        key={row.row_number}
                        className={row.is_valid ? 'bg-white' : 'bg-[#FFF5F6]'}
                      >
                        <td className="px-3 py-2 font-medium text-[#646A7B] tabular-nums">{row.row_number}</td>
                        {columns.map((c) => (
                          <td key={c.key} className="px-3 py-2 text-[#12131A]">
                            {row.data?.[c.key] ?? '—'}
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          <StatusBadge
                            label={row.is_valid ? 'Valid' : 'Invalid'}
                            tone={row.is_valid ? 'emerald' : 'rose'}
                          />
                        </td>
                        <td className={`px-3 py-2 ${row.errors?.length ? 'text-[#BE123C]' : 'text-[#047857]'}`}>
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
