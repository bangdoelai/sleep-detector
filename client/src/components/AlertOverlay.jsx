import { AlertTriangle } from 'lucide-react';

export function AlertOverlay({ active, reason, onDismiss }) {
  if (!active) return null;

  return (
    <div
      role="alert"
      onClick={onDismiss}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center animate-alert-flash backdrop-blur-[2px]"
    >
      <div className="rounded-3xl bg-zinc-950/90 border-2 border-red-500 p-6 shadow-2xl max-w-xs w-full">
        <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-3 animate-bounce" />
        <h2 className="text-2xl font-extrabold text-red-400 tracking-tight">
          AWAS NGANTUK!
        </h2>
        <p className="mt-2 text-sm text-zinc-200">{reason || 'Segera istirahat atau menepi.'}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-5 w-full rounded-2xl bg-red-600 py-3.5 text-sm font-bold text-white active:scale-[0.98]"
        >
          Saya Sudah Sadar
        </button>
      </div>
    </div>
  );
}
