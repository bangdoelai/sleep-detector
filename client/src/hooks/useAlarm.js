import { useCallback, useEffect, useRef } from 'react';

export function useAlarm() {
  const ctxRef = useRef(null);
  const timerRef = useRef(null);
  const activeRef = useRef(false);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        ctxRef.current = new AudioCtx();
      }
    }
    if (ctxRef.current?.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  const playPulse = useCallback((soundType) => {
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (soundType === 'siren') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.linearRampToValueAtTime(980, now + 0.25);
      osc.frequency.linearRampToValueAtTime(660, now + 0.5);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.52);
      osc.start(now);
      osc.stop(now + 0.55);
    } else if (soundType === 'chime') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174, now + 0.15);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.48);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }, [ensureContext]);

  const stopAlarm = useCallback(() => {
    activeRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (navigator.vibrate) {
      navigator.vibrate(0);
    }
  }, []);

  const triggerAlarm = useCallback(
    (soundType = 'siren') => {
      if (activeRef.current) return;
      activeRef.current = true;

      const fire = () => {
        playPulse(soundType);
        if (navigator.vibrate) {
          navigator.vibrate([300, 120, 300]);
        }
      };

      fire();
      timerRef.current = setInterval(fire, 750);
    },
    [playPulse]
  );

  const playWarningBeep = useCallback(() => {
    playPulse('chime');
    if (navigator.vibrate) {
      navigator.vibrate(150);
    }
  }, [playPulse]);

  useEffect(() => stopAlarm, [stopAlarm]);

  return {
    unlockAudio: ensureContext,
    triggerAlarm,
    stopAlarm,
    playWarningBeep,
  };
}
