import { createContext, use, useCallback, useRef, useState } from 'react';

const ToastContext = createContext(null);
export const useToast = () => use(ToastContext);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(0);

  const show = useCallback((message, tone = 'success') => {
    clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = setTimeout(() => setToast(null), tone === 'error' ? 8000 : 5000);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <div className={`toast toast-${toast.tone}`}>
            {toast.message}
            <button type="button" onClick={() => setToast(null)} aria-label="Dismiss message">×</button>
          </div>
        )}
      </div>
    </ToastContext>
  );
}
