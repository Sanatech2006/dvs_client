import { useEffect } from 'react';
import { CloseIcon } from './Icons';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
  footer,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F111A]/45 p-4 backdrop-blur-[3px]">
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[24px] border border-[#E5E8F0] bg-white text-[#12131A] shadow-[0_24px_60px_-15px_rgba(18,19,26,0.22)] ${maxWidth}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#ECEEF4] bg-[#FAFBFD] px-6 py-4">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-[#12131A]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-xs text-[#646A7B]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#7A8194] transition hover:bg-[#EFF1F7] hover:text-[#12131A]"
            aria-label="Close modal"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 text-[#333747]">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-3 border-t border-[#ECEEF4] bg-[#FAFBFD] px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
