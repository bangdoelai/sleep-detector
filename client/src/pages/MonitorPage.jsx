import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, SlidersHorizontal, Square } from 'lucide-react';
import { useCamera } from '../hooks/useCamera.js';
import { useWakeLock } from '../hooks/useWakeLock.js';
import { useAlarm } from '../hooks/useAlarm.js';
import { useFaceMesh } from '../hooks/useFaceMesh.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { CameraFeed } from '../components/CameraFeed.jsx';
import { TelemetryBar } from '../components/TelemetryBar.jsx';
import { AlertOverlay } from '../components/AlertOverlay.jsx';
import { CalibrationModal } from '../components/CalibrationModal.jsx';

export function MonitorPage({ settings, onUpdateSettings, ws }) {
  const [monitoring, setMonitoring] = useState(false);
  const [dismissedAlert, setDismissedAlert] = useState(false);
  const [showCalibration, setShowCalibration] = useState(false);
  const sessionIdRef = useRef(null);

  const { videoRef, isReady, error: camError, startCamera, stopCamera } = useCamera();
  const { unlockAudio, triggerAlarm, stopAlarm, playWarningBeep } = useAlarm();

  useWakeLock(monitoring);

  const handleEvent = useCallback(
    (ev) => {
      if (ev.severity === 'critical') {
        setDismissedAlert(false);
        triggerAlarm(settings.alarm_sound);
      } else if (ev.severity === 'warning') {
        playWarningBeep();
      }

      if (sessionIdRef.current) {
        ws.sendDrowsinessEvent({
          sessionId: sessionIdRef.current,
          ...ev,
        });
      }
    },
    [playWarningBeep, settings.alarm_sound, triggerAlarm, ws]
  );

  const { modelStatus, modelError, metrics, startCalibration, finishCalibration } = useFaceMesh({
    videoRef,
    active: monitoring && isReady,
    settings,
    onEvent: handleEvent,
  });

  // Hentikan alarm otomatis saat mata kembali terbuka
  useEffect(() => {
    if (metrics.status !== 'critical') {
      stopAlarm();
      setDismissedAlert(false);
    }
  }, [metrics.status, stopAlarm]);

  // Kirim heartbeat tiap 15 detik selama sesi aktif
  useEffect(() => {
    if (!monitoring || !sessionIdRef.current) return;
    const id = setInterval(() => {
      if (sessionIdRef.current) {
        ws.sendHeartbeat(sessionIdRef.current);
      }
    }, 15_000);
    return () => clearInterval(id);
  }, [monitoring, ws]);

  async function handleToggle() {
    if (monitoring) {
      stopAlarm();
      stopCamera();
      setMonitoring(false);
      if (sessionIdRef.current) {
        ws.endSession(sessionIdRef.current);
        sessionIdRef.current = null;
      }
      return;
    }

    unlockAudio();
    const ok = await startCamera();
    if (!ok) return;

    const newSessionId = crypto.randomUUID();
    sessionIdRef.current = newSessionId;
    ws.startSession(newSessionId);
    setMonitoring(true);
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-3 px-4 pt-4 pb-24">
      <StatusBadge status={monitoring ? metrics.status : 'alert'} wsState={ws.connectionState} />

      <CameraFeed
        videoRef={videoRef}
        isActive={monitoring}
        isReady={isReady}
        modelStatus={modelStatus}
        error={camError || modelError}
        faceDetected={metrics.faceDetected}
      />

      <TelemetryBar metrics={metrics} />

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleToggle}
          className={`flex flex-1 items-center justify-center gap-2 rounded-2xl py-4 text-base font-bold text-white shadow-lg transition-transform active:scale-[0.98] ${
            monitoring
              ? 'bg-red-600 shadow-red-950/50'
              : 'bg-emerald-600 shadow-emerald-950/50'
          }`}
        >
          {monitoring ? (
            <>
              <Square className="w-5 h-5 fill-current" />
              <span>Berhenti</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5 fill-current" />
              <span>Mulai Pantau</span>
            </>
          )}
        </button>

        {monitoring && (
          <button
            type="button"
            onClick={() => setShowCalibration(true)}
            className="flex flex-col items-center justify-center rounded-2xl bg-zinc-900 border border-zinc-800 px-4 py-3 text-xs font-medium text-zinc-200 active:scale-[0.98]"
          >
            <SlidersHorizontal className="w-5 h-5 text-emerald-400 mb-0.5" />
            <span>Kalibrasi</span>
          </button>
        )}
      </div>

      <AlertOverlay
        active={monitoring && metrics.status === 'critical' && !dismissedAlert}
        reason={metrics.reason}
        onDismiss={() => {
          setDismissedAlert(true);
          stopAlarm();
        }}
      />

      {showCalibration && (
        <CalibrationModal
          onClose={() => setShowCalibration(false)}
          startCalibration={startCalibration}
          finishCalibration={finishCalibration}
          onApply={(threshold) => {
            onUpdateSettings({ ear_threshold: threshold });
            setShowCalibration(false);
          }}
        />
      )}
    </div>
  );
}
