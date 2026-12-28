export function TelemetryBar({ metrics }) {
  return (
    <div className="grid grid-cols-4 gap-2 rounded-2xl bg-zinc-900/90 border border-zinc-800 p-2.5 text-center">
      <div>
        <div className="text-[10px] uppercase tracking-wider text-zinc-400">EAR</div>
        <div className="text-sm font-bold text-zinc-100 tabular-nums">
          {metrics.faceDetected ? metrics.ear.toFixed(2) : '--'}
        </div>
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-zinc-400">MAR</div>
        <div className="text-sm font-bold text-zinc-100 tabular-nums">
          {metrics.faceDetected ? metrics.mar.toFixed(2) : '--'}
        </div>
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-zinc-400">PERCLOS</div>
        <div className="text-sm font-bold text-zinc-100 tabular-nums">{metrics.perclos}%</div>
      </div>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-zinc-400">FPS</div>
        <div className="text-sm font-bold text-emerald-400 tabular-nums">{metrics.fps}</div>
      </div>
    </div>
  );
}
