import { CloseIcon } from './Icons';

const VARIANTS = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  error: 'border-rose-200 bg-rose-50 text-rose-900',
  info: 'border-teal-200 bg-teal-50 text-teal-900',
};

export default function AlertBanner({ type = 'info', title, message, items = [], onClose }) {
  if (!message && (!items || items.length === 0)) return null;

  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${VARIANTS[type] || VARIANTS.info}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          {title && <p className="font-semibold">{title}</p>}
          {message && <p className="leading-relaxed">{message}</p>}
          {items.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
              {items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
            aria-label="Dismiss alert"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
