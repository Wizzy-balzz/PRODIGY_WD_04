import React from 'react';
import { X } from 'lucide-react';

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white dark:bg-darkcard border border-muted dark:border-darkborder rounded-3xl max-w-md w-full p-6 shadow-float">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-heading font-bold text-lg text-ink dark:text-white">{title}</h3>
          <button
            onClick={onCancel}
            aria-label="Close modal"
            className="p-1 rounded-xl text-ink/50 hover:text-ink dark:text-white/50 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="mt-2 text-sm text-ink/70 dark:text-white/70">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-muted dark:border-darkborder hover:bg-muted/40 dark:hover:bg-white/5"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              danger
                ? 'bg-coral text-white hover:opacity-90'
                : 'bg-ink text-white dark:bg-lavender dark:text-ink hover:opacity-90'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
