import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getStoredToken } from '../services/api.js';
import { offlineQueue } from '../services/offlineQueue.js';

export function useWebSocket(enabled) {
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const attemptRef = useRef(0);
  const [connectionState, setConnectionState] = useState('offline');

  const flushOfflineQueue = useCallback(async () => {
    if (!navigator.onLine || !offlineQueue.hasPending()) return;
    try {
      const pending = offlineQueue.getPending();
      await api.syncOffline(pending);
      offlineQueue.clear();
    } catch {
      // Tetap simpan di queue untuk dicoba lagi nanti
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      setConnectionState('offline');
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    let unmounted = false;

    function connect() {
      const token = getStoredToken();
      if (!token || unmounted) return;

      setConnectionState('connecting');
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) {
          ws.close();
          return;
        }
        attemptRef.current = 0;
        setConnectionState('connected');
        flushOfflineQueue();
      };

      ws.onclose = () => {
        if (unmounted) return;
        setConnectionState('offline');
        const delay = Math.min(1000 * 2 ** attemptRef.current, 15_000);
        attemptRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();
    window.addEventListener('online', flushOfflineQueue);

    return () => {
      unmounted = true;
      window.removeEventListener('online', flushOfflineQueue);
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [enabled, flushOfflineQueue]);

  const sendRaw = useCallback((payload) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const startSession = useCallback(
    (sessionId) => {
      const payload = {
        type: 'SESSION_START',
        sessionId,
        deviceInfo: navigator.userAgent.slice(0, 120),
      };
      if (!sendRaw(payload)) {
        offlineQueue.enqueueSession({
          id: sessionId,
          started_at: new Date().toISOString(),
          status: 'active',
          device_info: payload.deviceInfo,
        });
      }
    },
    [sendRaw]
  );

  const endSession = useCallback(
    (sessionId) => {
      if (!sendRaw({ type: 'SESSION_END', sessionId })) {
        offlineQueue.enqueueSession({
          id: sessionId,
          started_at: new Date().toISOString(),
          ended_at: new Date().toISOString(),
          status: 'completed',
        });
      }
    },
    [sendRaw]
  );

  const sendHeartbeat = useCallback(
    (sessionId) => {
      sendRaw({ type: 'HEARTBEAT', sessionId });
    },
    [sendRaw]
  );

  const sendDrowsinessEvent = useCallback(
    ({ sessionId, wsType, dbEventType, severity, earValue, marValue, durationMs }) => {
      const clientEventId = crypto.randomUUID();
      const occurredAt = new Date().toISOString();
      const sent = sendRaw({
        type: wsType,
        sessionId,
        clientEventId,
        severity,
        earValue,
        marValue,
        durationMs,
        occurredAt,
      });

      if (!sent) {
        offlineQueue.enqueueEvent({
          client_event_id: clientEventId,
          session_id: sessionId,
          event_type: dbEventType,
          severity,
          ear_value: earValue ?? null,
          mar_value: marValue ?? null,
          duration_ms: durationMs ?? null,
          occurred_at: occurredAt,
        });
      }
    },
    [sendRaw]
  );

  return {
    connectionState,
    startSession,
    endSession,
    sendHeartbeat,
    sendDrowsinessEvent,
  };
}
