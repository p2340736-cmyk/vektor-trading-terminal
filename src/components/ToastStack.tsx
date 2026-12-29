import React from 'react';
import { X } from 'lucide-react';
import { useTrading } from '../context/TradingContext';

export const ToastStack: React.FC = () => {
  const { toasts, dismissToast } = useTrading();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[70] flex flex-col gap-2 max-w-[340px] w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((t) => {
        const toneColor =
          t.tone === 'bull'
            ? 'text-[#00C853]'
            : t.tone === 'bear'
            ? 'text-[#FF3D00]'
            : t.tone === 'warn'
            ? 'text-amber-500'
            : 'text-sky-500';
        return (
          <div
            key={t.id}
            className="animate-toast-in pointer-events-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131E33] shadow-xl px-3.5 py-2.5 flex items-start justify-between gap-3"
          >
            <div className="min-w-0">
              <div className={`text-xs font-bold ${toneColor}`}>{t.title}</div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">{t.message}</div>
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0 mt-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
