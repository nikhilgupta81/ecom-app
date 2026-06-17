// ============================================================
// ToastContext.jsx — Lightweight global toast notifications
// ============================================================
// Usage:  const toast = useToast();  toast.success("Added to cart");
// Renders a stack of auto-dismissing toasts at the bottom-center.
// ============================================================
import { createContext, useContext, useState, useCallback, useRef } from "react";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const remove = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback((message, type = "default", icon) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, message, type, icon }]);
    setTimeout(() => remove(id), 2200);
  }, [remove]);

  const toast = {
    show:    (msg, icon) => push(msg, "default", icon),
    success: (msg, icon = "✅") => push(msg, "success", icon),
    error:   (msg, icon = "⚠️") => push(msg, "error", icon),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`} onClick={() => remove(t.id)}>
            {t.icon && <span>{t.icon}</span>}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
