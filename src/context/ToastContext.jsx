import { createContext, useCallback, useContext, useState } from 'react';
import { CloseIcon } from '../components/common/Icons';

const ToastContext = createContext(null);

let toastSeq = 0;

const TOAST_STYLES = {
  success: 'border-[#A7F3D0] bg-white text-[#12131A] shadow-[0_12px_32px_-8px_rgba(18,19,26,0.14)] ring-1 ring-[#10B981]/15',
  error: 'border-[#FECDD3] bg-white text-[#12131A] shadow-[0_12px_32px_-8px_rgba(18,19,26,0.14)] ring-1 ring-[#F43F5E]/15',
  warning: 'border-[#FDE68A] bg-white text-[#12131A] shadow-[0_12px_32px_-8px_rgba(18,19,26,0.14)] ring-1 ring-[#F59E0B]/15',
  info: 'border-[#DCE3FF] bg-white text-[#12131A] shadow-[0_12px_32px_-8px_rgba(18,19,26,0.14)] ring-1 ring-[#3E38F5]/15',
};

const DOT_STYLES = {
  success: 'bg-[#10B981]',
  error: 'bg-[#F43F5E]',
  warning: 'bg-[#F59E0B]',
  info: 'bg-[#3E38F5]',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    ({ type = 'info', title, message, duration = 4500 }) => {
      const id = ++toastSeq;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);
      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
      return id;
    },
    [dismiss]
  );

  const toast = {
    success: (message, title = 'Success') => push({ type: 'success', title, message }),
    error: (message, title = 'Action Failed') => push({ type: 'error', title, message, duration: 6000 }),
    warning: (message, title = 'Notice') => push({ type: 'warning', title, message, duration: 5500 }),
    info: (message, title = 'Info') => push({ type: 'info', title, message }),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 transition-all duration-200 ${
              TOAST_STYLES[item.type] || TOAST_STYLES.info
            }`}
          >
            <span
              className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                DOT_STYLES[item.type] || DOT_STYLES.info
              }`}
            />
            <div className="min-w-0 flex-1">
              {item.title && <p className="text-xs font-semibold text-[#12131A]">{item.title}</p>}
              {item.message && <p className="mt-0.5 text-xs leading-relaxed text-[#646A7B]">{item.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="rounded-lg p-1 text-[#7A8194] transition hover:bg-[#F4F5FA] hover:text-[#12131A]"
              aria-label="Close notification"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
