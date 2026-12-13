'use client';

import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useApp } from '@/i18n/context';

export function ToastRegion() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 end-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 md:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className="pointer-events-auto flex items-center justify-between gap-3 bg-wh-white border border-wh-border rounded-xl px-4 py-3 shadow-lg text-sm text-wh-navy"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.tone === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-wh-success shrink-0" />
            )}
            {toast.tone === 'error' && (
              <AlertCircle className="w-4 h-4 text-wh-error shrink-0" />
            )}
            {toast.tone === 'info' && (
              <Info className="w-4 h-4 text-wh-navy shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="text-wh-muted hover:text-wh-navy p-1 rounded-full shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
