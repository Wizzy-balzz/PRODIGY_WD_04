import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useChatStore } from '../../store/useChatStore';

export function ToastContainer() {
  const toasts = useChatStore((s) => s.toasts);
  const removeToast = useChatStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-coral shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-lavender shrink-0" />
          );

        return (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-center gap-3 bg-white dark:bg-darkcard text-ink dark:text-white border border-muted dark:border-darkborder rounded-2xl px-4 py-3 shadow-float"
          >
            {icon}
            <p className="text-sm font-medium flex-1">{t.message}</p>
            <button
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
              className="text-ink/50 hover:text-ink dark:text-white/50 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
