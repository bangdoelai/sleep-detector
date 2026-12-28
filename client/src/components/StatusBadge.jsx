const STATUS_CONFIG = {
  alert: {
    label: 'Waspada',
    classes: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    dot: 'bg-emerald-400',
  },
  warning: {
    label: 'Peringatan',
    classes: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    dot: 'bg-amber-400',
  },
  critical: {
    label: 'BAHAYA NGANTUK',
    classes: 'bg-red-500/30 text-red-200 border-red-500/60',
    dot: 'bg-red-500 animate-ping',
  },
};

export function StatusBadge({ status = 'alert', wsState = 'offline' }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.alert;

  return (
    <div className="flex items-center justify-between gap-2">
      <div
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold tracking-wide ${cfg.classes}`}
      >
        <span className={`h-2.5 w-2.5 rounded-full ${cfg.dot}`} />
        <span>{cfg.label}</span>
      </div>

      <div className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900/80 px-2.5 py-1 text-[11px] text-zinc-400 border border-zinc-800">
        <span
          className={`h-2 w-2 rounded-full ${
            wsState === 'connected'
              ? 'bg-emerald-400'
              : wsState === 'connecting'
                ? 'bg-amber-400 animate-pulse'
                : 'bg-zinc-500'
          }`}
        />
        <span>{wsState === 'connected' ? 'Live' : wsState === 'connecting' ? 'Menyambung' : 'Offline'}</span>
      </div>
    </div>
  );
}
