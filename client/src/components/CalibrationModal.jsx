import { useEffect, useState } from 'react';
import { Eye, X } from 'lucide-react';

export function CalibrationModal({ onClose, startCalibration, finishCalibration, onApply }) {
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [result, setResult] = useState(null);

  useEffect(() => {
    startCalibration();
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          const res = finishCalibration();
          setResult(res || { error: 'Wajah tidak cukup terdeteksi. Pastikan pencahayaan cukup.' });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [startCalibration, finishCalibration]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-zinc-900 border border-zinc-800 p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-100">Kalibrasi Mata</h3>
          <button type="button" onClick={onClose} className="p-1.5 text-zinc-400 hover:text-zinc-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 text-center">
          <Eye className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
          {secondsLeft > 0 ? (
            <>
              <p className="text-sm text-zinc-300">Tatap kamera dengan mata terbuka normal.</p>
              <div className="mt-4 text-4xl font-extrabold text-emerald-400 tabular-nums">
                {secondsLeft}
              </div>
            </>
          ) : result?.error ? (
            <p className="text-sm text-amber-300">{result.error}</p>
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-zinc-300">
                EAR normal terukur: <span className="font-bold text-white">{result?.avgOpenEar}</span>
              </p>
              <p className="text-xs text-zinc-400">
                Ambang batas disarankan: <span className="font-semibold text-emerald-400">{result?.recommendedThreshold}</span>
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-2xl bg-zinc-800 py-3 text-sm font-semibold text-zinc-300"
          >
            Tutup
          </button>
          {result?.recommendedThreshold && (
            <button
              type="button"
              onClick={() => onApply(result.recommendedThreshold)}
              className="flex-1 rounded-2xl bg-emerald-600 py-3 text-sm font-semibold text-white"
            >
              Terapkan
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
