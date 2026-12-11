import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDownIcon, CloseIcon, SearchIcon } from './Icons';

export default function SearchableSelect({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select an option...',
  searchPlaceholder = 'Search...',
  emptyText = 'No matching options',
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const selectedOption = useMemo(
    () => options.find((opt) => String(opt.value) === String(value)),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        String(opt.label || '').toLowerCase().includes(q) ||
        String(opt.sublabel || '').toLowerCase().includes(q) ||
        String(opt.badge || '').toLowerCase().includes(q)
    );
  }, [options, query]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      setQuery('');
    }
  }, [open]);

  const handleSelect = (optValue) => {
    onChange?.(optValue);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-sm transition outline-none ${
          disabled
            ? 'cursor-not-allowed border-[#E5E8F0] bg-[#F4F5FA] text-[#9298AA]'
            : open
            ? 'border-[#3E38F5] bg-white text-[#12131A] ring-3 ring-[#3E38F5]/14'
            : 'border-[#DFE3EE] bg-white text-[#12131A] hover:border-[#BFC6DC]'
        }`}
      >
        <span
          className={`truncate ${
            selectedOption
              ? disabled
                ? 'font-medium text-[#646A7B]'
                : 'font-medium text-[#12131A]'
              : disabled
              ? 'text-[#9298AA]'
              : 'text-[#8E95A8]'
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          {selectedOption && String(selectedOption.value) !== '' && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange?.('');
              }}
              className="rounded-full p-0.5 text-[#7A8194] hover:bg-[#EFF1F7] hover:text-[#12131A]"
              aria-label="Clear selection"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </span>
          )}
          <ChevronDownIcon
            className={`h-4 w-4 ${disabled ? 'text-[#9298AA]' : 'text-[#7A8194]'} transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="absolute z-40 mt-1.5 w-full overflow-hidden rounded-2xl border border-[#E5E8F0] bg-white shadow-[0_18px_40px_-10px_rgba(18,19,26,0.16)]">
          <div className="border-b border-[#ECEEF4] bg-[#FAFBFD] p-2">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#7A8194]" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="dvs-input h-8 w-full rounded-lg pr-2.5 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[#646A7B]">{emptyText}</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = String(opt.value) === String(value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(String(opt.value))}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'bg-[#EEF2FF] font-semibold text-[#3E38F5]'
                        : 'text-[#333747] hover:bg-[#F5F6FB] hover:text-[#12131A]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{opt.label}</p>
                      {opt.sublabel && (
                        <p className="truncate text-[11px] font-normal text-[#646A7B]">
                          {opt.sublabel}
                        </p>
                      )}
                    </div>
                    {opt.badge && (
                      <span className="shrink-0 rounded-full border border-[#DCE3FF] bg-[#EEF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#3E38F5]">
                        {opt.badge}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
