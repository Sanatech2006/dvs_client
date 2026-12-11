import { CloseIcon } from './Icons';

const VARIANTS = {
  success: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
  warning: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
  error: 'border-[#FECDD3] bg-[#FFF1F2] text-[#9F1239]',
  info: 'border-[#DCE3FF] bg-[#EEF2FF] text-[#2E2A9E]',
};

export default function AlertBanner({ type = 'info', title, message, items = [], onClose }) {
  if (!message && (!items || items.length === 0)) return null;

  return (
    <div className={`rounded-2xl border px-4 py-3 text-sm ${VARIANTS[type] || VARIANTS.info}`}>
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
