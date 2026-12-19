import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';
import { classNames } from '../utils/format.js';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    icon: CheckCircle2,
    wrapper: 'border-emerald-200 bg-white text-emerald-900 dark:border-emerald-500/30 dark:bg-slate-900 dark:text-emerald-100',
    iconClass: 'text-emerald-500',
  },
  error: {
    icon: AlertCircle,
    wrapper: 'border-rose-200 bg-white text-rose-900 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-100',
    iconClass: 'text-rose-500',
  },
  warning: {
    icon: AlertTriangle,
    wrapper: 'border-amber-200 bg-white text-amber-900 dark:border-amber-500/30 dark:bg-slate-900 dark:text-amber-100',
    iconClass: 'text-amber-500',
  },
  info: {
    icon: Info,
    wrapper: 'border-sky-200 bg-white text-sky-900 dark:border-sky-500/30 dark:bg-slate-900 dark:text-sky-100',
    iconClass: 'text-sky-500',
  },
};

export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback(
    (type, message, options = {}) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const toast = { id, type, message, title: options.title || null };
      setToasts((current) => [...current, toast].slice(-4));
      const duration = options.duration ?? 4500;
      if (duration > 0) {
        const timer = setTimeout(() => removeToast(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [removeToast]
  );

  const notify = useMemo(
    () => ({
      success: (message, options) => pushToast('success', message, options),
      error: (message, options) => pushToast('error', message, options),
      warning: (message, options) => pushToast('warning', message, options),
      info: (message, options) => pushToast('info', message, options),
      remove: removeToast,
    }),
    [pushToast, removeToast]
  );

  const value = useMemo(() => ({ toasts, notify, removeToast }), [toasts, notify, removeToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6">
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              role={toast.type === 'error' || toast.type === 'warning' ? 'alert' : 'status'}
              aria-atomic="true"
              className={classNames(
                'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border p-3.5 shadow-soft animate-slide-in-right',
                style.wrapper
              )}
            >
              <Icon className={classNames('mt-0.5 h-5 w-5 shrink-0', style.iconClass)} />
              <div className="min-w-0 flex-1">
                {toast.title ? <p className="text-sm font-semibold">{toast.title}</p> : null}
                <p className="text-sm leading-snug">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label={t('common.close')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}

export default ToastContext;
