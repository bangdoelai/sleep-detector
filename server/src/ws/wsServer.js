import { WebSocketServer } from 'ws';
import { z } from 'zod';
import { query } from '../config/db.js';
import { verifyToken } from '../middleware/auth.js';

const baseMsgSchema = z.object({
  type: z.enum([
    'SESSION_START',
    'HEARTBEAT',
    'DROWSINESS_ALERT',
    'YAWN_DETECTED',
    'HEAD_NOD',
    'SESSION_END',
  ]),
  sessionId: z.string().uuid().optional(),
  clientEventId: z.string().min(1).max(128).optional(),
  deviceInfo: z.string().max(255).optional(),
  severity: z.enum(['warning', 'critical']).optional(),
  earValue: z.number().min(0).max(2).nullable().optional(),
  marValue: z.number().min(0).max(3).nullable().optional(),
  durationMs: z.number().int().min(0).max(600_000).nullable().optional(),
  occurredAt: z.string().datetime().optional(),
});

const EVENT_TYPE_MAP = {
  DROWSINESS_ALERT: 'eye_closed',
  YAWN_DETECTED: 'yawn',
  HEAD_NOD: 'head_nod',
};

function sendJson(ws, payload) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

async function handleMessage(ws, raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw.toString());
  } catch {
    return sendJson(ws, { type: 'ERROR', error: 'Format JSON tidak valid' });
  }

  const check = baseMsgSchema.safeParse(parsed);
  if (!check.success) {
    return sendJson(ws, { type: 'ERROR', error: 'Payload WebSocket tidak valid' });
  }

  const msg = check.data;
  const userId = ws.user.id;

  if (msg.type === 'SESSION_START') {
    const result = await query(
      `INSERT INTO monitoring_sessions (id, user_id, device_info, status)
       VALUES (COALESCE($1, gen_random_uuid()), $2, $3, 'active')
       ON CONFLICT (id) DO UPDATE SET status = 'active'
       WHERE monitoring_sessions.user_id = $2
       RETURNING id, started_at`,
      [msg.sessionId ?? null, userId, msg.deviceInfo ?? null]
    );
    if (result.rows.length === 0) {
      return sendJson(ws, { type: 'ERROR', error: 'Sesi tidak dapat dimulai' });
    }
    ws.activeSessionId = result.rows[0].id;
    return sendJson(ws, {
      type: 'SESSION_ACK',
      sessionId: result.rows[0].id,
      startedAt: result.rows[0].started_at,
    });
  }

  const sessionId = msg.sessionId || ws.activeSessionId;
  if (!sessionId) {
    return sendJson(ws, { type: 'ERROR', error: 'sessionId belum aktif' });
  }

  if (msg.type === 'HEARTBEAT') {
    return sendJson(ws, { type: 'HEARTBEAT_ACK', sessionId, ts: new Date().toISOString() });
  }

  if (msg.type === 'SESSION_END') {
    await query(
      `UPDATE monitoring_sessions
       SET status = 'completed', ended_at = NOW()
       WHERE id = $1 AND user_id = $2`,
      [sessionId, userId]
    );
    if (ws.activeSessionId === sessionId) {
      ws.activeSessionId = null;
    }
    return sendJson(ws, { type: 'SESSION_ACK', sessionId, status: 'completed' });
  }

  const dbEventType = EVENT_TYPE_MAP[msg.type];
  if (dbEventType) {
    const owner = await query(
      'SELECT 1 FROM monitoring_sessions WHERE id = $1 AND user_id = $2',
      [sessionId, userId]
    );
    if (owner.rows.length === 0) {
      return sendJson(ws, { type: 'ERROR', error: 'Sesi tidak ditemukan' });
    }

    const severity = msg.severity || (dbEventType === 'eye_closed' ? 'critical' : 'warning');
    await query(
      `INSERT INTO drowsiness_events
         (session_id, client_event_id, event_type, severity, ear_value, mar_value, duration_ms, occurred_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::timestamptz, NOW()))
       ON CONFLICT (session_id, client_event_id) WHERE client_event_id IS NOT NULL DO NOTHING`,
      [
        sessionId,
        msg.clientEventId ?? null,
        dbEventType,
        severity,
        msg.earValue ?? null,
        msg.marValue ?? null,
        msg.durationMs ?? null,
        msg.occurredAt ?? null,
      ]
    );

    return sendJson(ws, {
      type: 'EVENT_SAVED',
      sessionId,
      clientEventId: msg.clientEventId ?? null,
      eventType: dbEventType,
    });
  }
}

export function attachWebSocketServer(httpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws, req) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const token = url.searchParams.get('token');
      if (!token) {
        ws.close(4001, 'Missing token');
        return;
      }
      const payload = verifyToken(token);
      ws.user = { id: payload.sub, email: payload.email };
      ws.isAlive = true;
    } catch {
      ws.close(4001, 'Invalid token');
      return;
    }

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', (data) => {
      handleMessage(ws, data).catch((err) => {
        console.error('WS message error:', err.message);
        sendJson(ws, { type: 'ERROR', error: 'Gagal memproses event' });
      });
    });
  });

  const interval = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30_000);
  interval.unref();

  wss.on('close', () => clearInterval(interval));
  return wss;
}
