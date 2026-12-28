import { CameraOff, Loader2 } from 'lucide-react';

export function CameraFeed({ videoRef, isActive, isReady, modelStatus, error, faceDetected }) {
  return (
    <div className="relative w-full aspect-[3/4] max-h-[54vh] rounded-3xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-inner">
      <video
        ref={videoRef}
        playsInline
        muted
        className={`h-full w-full object-cover -scale-x-100 ${isReady ? 'opacity-100' : 'opacity-0'}`}
      />

      {!isActive && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-zinc-400">
          <CameraOff className="w-12 h-12 mb-3 text-zinc-600" />
          <p className="text-sm font-medium text-zinc-300">Kamera siap digunakan</p>
          <p className="text-xs text-zinc-500 mt-1">
            Tekan tombol Mulai di bawah untuk memulai pemantauan kantuk. Video diproses lokal di perangkat.
          </p>
        </div>
      )}

      {isActive && modelStatus === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/70 text-zinc-200">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mb-2" />
          <p className="text-xs">Memuat model deteksi wajah...</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-red-950/90 border border-red-700/60 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {isActive && isReady && modelStatus === 'ready' && !faceDetected && !error && (
        <div className="absolute inset-x-4 bottom-4 rounded-xl bg-zinc-950/80 border border-amber-500/40 px-3 py-2 text-center text-xs text-amber-300">
          Posisikan wajah di depan kamera
        </div>
      )}
    </div>
  );
}
