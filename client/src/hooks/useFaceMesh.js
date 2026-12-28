import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import {
  computeAverageEAR,
  computeHeadPitchRatio,
  computeMAR,
} from '../utils/earMarCalculator.js';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export function useFaceMesh({ videoRef, active, settings, onEvent }) {
  const landmarkerRef = useRef(null);
  const rafRef = useRef(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const [modelStatus, setModelStatus] = useState('idle'); // idle | loading | ready | error
  const [modelError, setModelError] = useState('');
  const [metrics, setMetrics] = useState({
    faceDetected: false,
    ear: 0,
    mar: 0,
    perclos: 0,
    fps: 0,
    status: 'alert', // alert | warning | critical
    reason: '',
  });

  // Mutable tracking refs for real-time loop
  const eyeClosedStartRef = useRef(null);
  const criticalFiredRef = useRef(false);
  const lastYawnAtRef = useRef(0);
  const lastNodAtRef = useRef(0);
  const perclosSamplesRef = useRef([]); // { ts, closed }
  const calibrationSamplesRef = useRef(null);

  const ensureModel = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current;
    setModelStatus('loading');
    setModelError('');
    try {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      const landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numFaces: 1,
      });
      landmarkerRef.current = landmarker;
      setModelStatus('ready');
      return landmarker;
    } catch {
      setModelStatus('error');
      setModelError('Gagal memuat model deteksi wajah. Periksa koneksi internet.');
      return null;
    }
  }, []);

  const startCalibration = useCallback(() => {
    calibrationSamplesRef.current = [];
  }, []);

  const finishCalibration = useCallback(() => {
    const samples = calibrationSamplesRef.current || [];
    calibrationSamplesRef.current = null;
    if (samples.length < 10) return null;
    const avgOpenEar = samples.reduce((a, b) => a + b, 0) / samples.length;
    const recommended = Math.min(0.3, Math.max(0.16, Number((avgOpenEar * 0.74).toFixed(2))));
    return { avgOpenEar: Number(avgOpenEar.toFixed(2)), recommendedThreshold: recommended };
  }, []);

  useEffect(() => {
    if (!active) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      eyeClosedStartRef.current = null;
      criticalFiredRef.current = false;
      perclosSamplesRef.current = [];
      setMetrics({
        faceDetected: false,
        ear: 0,
        mar: 0,
        perclos: 0,
        fps: 0,
        status: 'alert',
        reason: '',
      });
      return;
    }

    let cancelled = false;
    let lastFrameTs = 0;
    let fpsCounter = 0;
    let fpsWindowStart = performance.now();
    let currentFps = 0;

    async function run() {
      const landmarker = await ensureModel();
      if (!landmarker || cancelled) return;

      const loop = (now) => {
        if (cancelled) return;
        rafRef.current = requestAnimationFrame(loop);

        // Throttle ke ~20 FPS untuk hemat baterai & CPU ponsel
        if (now - lastFrameTs < 48) return;
        lastFrameTs = now;

        const video = videoRef.current;
        if (!video || video.readyState < 2) return;

        fpsCounter += 1;
        if (now - fpsWindowStart >= 1000) {
          currentFps = fpsCounter;
          fpsCounter = 0;
          fpsWindowStart = now;
        }

        const result = landmarker.detectForVideo(video, now);
        const landmarks = result.faceLandmarks?.[0];

        if (!landmarks) {
          eyeClosedStartRef.current = null;
          criticalFiredRef.current = false;
          setMetrics((prev) => ({
            ...prev,
            faceDetected: false,
            fps: currentFps,
            status: 'alert',
            reason: 'Wajah tidak terdeteksi',
          }));
          return;
        }

        const ear = computeAverageEAR(landmarks);
        const mar = computeMAR(landmarks);
        const pitch = computeHeadPitchRatio(landmarks);
        const cfg = settingsRef.current;

        if (calibrationSamplesRef.current !== null && ear > 0.15) {
          calibrationSamplesRef.current.push(ear);
        }

        const wallNow = Date.now();
        const isEyeClosed = ear < cfg.ear_threshold;

        // Hitung PERCLOS 30 detik terakhir
        perclosSamplesRef.current.push({ ts: wallNow, closed: isEyeClosed });
        const cutoff = wallNow - 30_000;
        while (perclosSamplesRef.current.length > 0 && perclosSamplesRef.current[0].ts < cutoff) {
          perclosSamplesRef.current.shift();
        }
        const closedFrames = perclosSamplesRef.current.filter((s) => s.closed).length;
        const perclos = Math.round((closedFrames / perclosSamplesRef.current.length) * 100);

        let status = 'alert';
        let reason = '';

        if (isEyeClosed) {
          if (!eyeClosedStartRef.current) {
            eyeClosedStartRef.current = wallNow;
            criticalFiredRef.current = false;
          }
          const closedMs = wallNow - eyeClosedStartRef.current;
          if (closedMs >= cfg.closed_duration_ms) {
            status = 'critical';
            reason = `Mata tertutup ${(closedMs / 1000).toFixed(1)}d`;
            if (!criticalFiredRef.current) {
              criticalFiredRef.current = true;
              onEventRef.current?.({
                wsType: 'DROWSINESS_ALERT',
                dbEventType: 'eye_closed',
                severity: 'critical',
                earValue: Number(ear.toFixed(3)),
                marValue: Number(mar.toFixed(3)),
                durationMs: closedMs,
              });
            }
          } else if (closedMs >= cfg.closed_duration_ms * 0.5) {
            status = 'warning';
            reason = 'Mata mulai terpejam';
          }
        } else {
          eyeClosedStartRef.current = null;
          criticalFiredRef.current = false;
        }

        // Deteksi menguap
        if (mar > cfg.yawn_threshold) {
          if (status === 'alert') {
            status = 'warning';
            reason = 'Terdeteksi menguap';
          }
          if (wallNow - lastYawnAtRef.current > 5000) {
            lastYawnAtRef.current = wallNow;
            onEventRef.current?.({
              wsType: 'YAWN_DETECTED',
              dbEventType: 'yawn',
              severity: 'warning',
              earValue: Number(ear.toFixed(3)),
              marValue: Number(mar.toFixed(3)),
              durationMs: 0,
            });
          }
        }

        // Deteksi kepala menunduk
        if (pitch > 0.68) {
          if (status === 'alert') {
            status = 'warning';
            reason = 'Kepala menunduk';
          }
          if (wallNow - lastNodAtRef.current > 5000) {
            lastNodAtRef.current = wallNow;
            onEventRef.current?.({
              wsType: 'HEAD_NOD',
              dbEventType: 'head_nod',
              severity: 'warning',
              earValue: Number(ear.toFixed(3)),
              marValue: Number(mar.toFixed(3)),
              durationMs: 0,
            });
          }
        }

        if (status === 'alert' && perclos >= 35) {
          status = 'warning';
          reason = `PERCLOS tinggi (${perclos}%)`;
        }

        setMetrics({
          faceDetected: true,
          ear: Number(ear.toFixed(2)),
          mar: Number(mar.toFixed(2)),
          perclos,
          fps: currentFps,
          status,
          reason,
        });
      };

      rafRef.current = requestAnimationFrame(loop);
    }

    run();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, ensureModel, videoRef]);

  return {
    modelStatus,
    modelError,
    metrics,
    startCalibration,
    finishCalibration,
  };
}
