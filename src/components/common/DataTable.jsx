import { SortArrowsIcon } from './Icons';

export default function DataTable({
  columns,
  rows,
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Add records individually or use bulk import to get started.',
  emptyAction,
  keyField = 'id',
  page,
  totalCount,
  pageSize = 25,
  onPageChange,
  // Sorting
  ordering = '',
  onSortChange,
  // Row selection & Bulk actions
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  isRowSelectable,
  bulkActions,
}) {
  const totalPages = totalCount && pageSize ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;

  const selectableRows = selectable
    ? rows.filter((r) => (isRowSelectable ? isRowSelectable(r) : true))
    : [];
  const allChecked =
    selectableRows.length > 0 &&
    selectableRows.every((r) => selectedIds.includes(r[keyField]));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allChecked) {
      const pageIds = new Set(selectableRows.map((r) => r[keyField]));
      onSelectionChange(selectedIds.filter((id) => !pageIds.has(id)));
    } else {
      const merged = new Set(selectedIds);
      selectableRows.forEach((r) => merged.add(r[keyField]));
      onSelectionChange(Array.from(merged));
    }
  };

  const toggleRow = (id) => {
    if (!onSelectionChange) return;
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((item) => item !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const handleSortClick = (col) => {
    if (!col.sortable || !onSortChange) return;
    const sortKey = col.sortKey || col.key;
    if (ordering === sortKey) {
      onSortChange(`-${sortKey}`);
    } else if (ordering === `-${sortKey}`) {
      onSortChange('');
    } else {
      onSortChange(sortKey);
    }
  };

  const getSortDir = (col) => {
    if (!col.sortable) return 'none';
    const sortKey = col.sortKey || col.key;
    if (ordering === sortKey) return 'asc';
    if (ordering === `-${sortKey}`) return 'desc';
    return 'none';
  };

  return (
    <div className="dvs-card overflow-hidden rounded-[20px] border border-[#EAECEF] bg-white">
      {/* Contextual Bulk Action Bar */}
      {selectable && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3FF] bg-[#EEF2FF] px-5 py-2.5">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex h-6 items-center rounded-full bg-[#3E38F5] px-2.5 font-semibold text-white">
              {selectedIds.length} selected
            </span>
            <button
              type="button"
              onClick={() => onSelectionChange?.([])}
              className="font-medium text-[#4A5060] transition hover:text-[#12131A]"
            >
              Clear selection
            </button>
          </div>
          {bulkActions && <div className="flex items-center gap-2">{bulkActions}</div>}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[#ECEEF4] text-left text-sm">
          <thead className="bg-[#F7F8FC]">
            <tr>
              {selectable && (
                <th className="w-10 px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    disabled={selectableRows.length === 0 || loading}
                    onChange={toggleAll}
                    aria-label="Select all rows"
                    className="h-4 w-4 rounded border-[#CBD2E1] accent-[#3E38F5]"
                  />
                </th>
              )}
              {columns.map((col) => {
                const dir = getSortDir(col);
                return (
                  <th
                    key={col.key}
                    className={`px-4 py-3.5 text-[11px] font-semibold tracking-wider text-[#646A7B] uppercase whitespace-nowrap ${
                      col.headerClassName || ''
                    }`}
                  >
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => handleSortClick(col)}
                        className="inline-flex items-center gap-1 text-left transition hover:text-[#3E38F5]"
                      >
                        <span>{col.label}</span>
                        <SortArrowsIcon direction={dir} />
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F3F8] bg-white">
            {loading ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`skeleton-${idx}`}>
                  {selectable && (
                    <td className="px-4 py-3.5">
                      <div className="h-4 w-4 animate-pulse rounded bg-[#EFF1F7]" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3.5">
                      <div className="h-4 w-3/4 animate-pulse rounded bg-[#EFF1F7]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0)}
                  className="px-6 py-12 text-center"
                >
                  <div className="mx-auto max-w-sm space-y-2">
                    <p className="text-sm font-semibold text-[#12131A]">{emptyTitle}</p>
                    <p className="text-xs leading-relaxed text-[#646A7B]">{emptyDescription}</p>
                    {emptyAction && <div className="pt-2">{emptyAction}</div>}
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row, rowIndex) => {
                const rowId = row[keyField] ?? rowIndex;
                const canSelect = isRowSelectable ? isRowSelectable(row) : true;
                const isChecked = selectable && selectedIds.includes(rowId);
                return (
                  <tr
                    key={rowId}
                    className={`transition-colors ${
                      isChecked ? 'bg-[#F0F3FF]' : 'hover:bg-[#F9FAFD]'
                    }`}
                  >
                    {selectable && (
                      <td className="px-4 py-3.5">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={!canSelect}
                          onChange={() => toggleRow(rowId)}
                          aria-label={`Select row ${rowId}`}
                          className="h-4 w-4 rounded border-[#CBD2E1] accent-[#3E38F5] disabled:opacity-35"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3.5 text-[#333747] align-middle ${col.cellClassName || ''}`}
                      >
                        {col.render ? col.render(row, rowIndex) : row[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {onPageChange && totalCount > pageSize && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[#ECEEF4] bg-[#FAFBFD] px-5 py-3 text-xs text-[#646A7B] sm:flex-row">
          <span className="tabular-nums">
            Page <strong className="text-[#12131A]">{page}</strong> of{' '}
            <strong className="text-[#12131A]">{totalPages}</strong> • {totalCount} records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onPageChange(page - 1)}
              disabled={page <= 1 || loading}
              className="dvs-btn-secondary rounded-full px-3.5 py-1.5 font-medium"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => onPageChange(page + 1)}
              disabled={page >= totalPages || loading}
              className="dvs-btn-secondary rounded-full px-3.5 py-1.5 font-medium"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
