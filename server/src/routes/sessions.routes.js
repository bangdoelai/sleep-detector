import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/errorHandler.js';

const router = Router();

const syncEventSchema = z.object({
  client_event_id: z.string().min(1).max(128),
  session_id: z.string().uuid(),
  event_type: z.enum(['eye_closed', 'yawn', 'head_nod']),
  severity: z.enum(['warning', 'critical']),
  ear_value: z.number().min(0).max(2).nullable().optional(),
  mar_value: z.number().min(0).max(3).nullable().optional(),
  duration_ms: z.number().int().min(0).max(600_000).nullable().optional(),
  occurred_at: z.string().datetime(),
});

const syncPayloadSchema = z.object({
  sessions: z
    .array(
      z.object({
        id: z.string().uuid(),
        started_at: z.string().datetime(),
        ended_at: z.string().datetime().nullable().optional(),
        status: z.enum(['active', 'completed']).default('completed'),
        device_info: z.string().max(255).nullable().optional(),
      })
    )
    .max(50)
    .default([]),
  events: z.array(syncEventSchema).max(500).default([]),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const result = await query(
      `SELECT
         s.id,
         s.started_at,
         s.ended_at,
         s.status,
         s.device_info,
         COUNT(e.id)::int AS total_events,
         COUNT(e.id) FILTER (WHERE e.severity = 'critical')::int AS critical_count,
         COUNT(e.id) FILTER (WHERE e.event_type = 'yawn')::int AS yawn_count
       FROM monitoring_sessions s
       LEFT JOIN drowsiness_events e ON e.session_id = s.id
       WHERE s.user_id = $1
       GROUP BY s.id
       ORDER BY s.started_at DESC
       LIMIT 50`,
      [req.user.id]
    );

    return res.json({ sessions: result.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  const sessionId = req.params.id;
  if (!z.string().uuid().safeParse(sessionId).success) {
    return res.status(400).json({ error: 'ID sesi tidak valid' });
  }

  try {
    const sessionRes = await query(
      `SELECT id, started_at, ended_at, status, device_info
       FROM monitoring_sessions
       WHERE id = $1 AND user_id = $2`,
      [sessionId, req.user.id]
    );

    if (sessionRes.rows.length === 0) {
      return res.status(404).json({ error: 'Sesi tidak ditemukan' });
    }

    const eventsRes = await query(
      `SELECT id, event_type, severity, ear_value, mar_value, duration_ms, occurred_at
       FROM drowsiness_events
       WHERE session_id = $1
       ORDER BY occurred_at DESC
       LIMIT 200`,
      [sessionId]
    );

    return res.json({
      session: sessionRes.rows[0],
      events: eventsRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/sync', requireAuth, validate(syncPayloadSchema), async (req, res, next) => {
  const { sessions, events } = req.body;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    for (const s of sessions) {
      await client.query(
        `INSERT INTO monitoring_sessions (id, user_id, started_at, ended_at, status, device_info)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           ended_at = COALESCE(EXCLUDED.ended_at, monitoring_sessions.ended_at),
           status = CASE WHEN EXCLUDED.status = 'completed' THEN 'completed' ELSE monitoring_sessions.status END
         WHERE monitoring_sessions.user_id = $2`,
        [s.id, req.user.id, s.started_at, s.ended_at ?? null, s.status, s.device_info ?? null]
      );
    }

    let syncedCount = 0;
    for (const ev of events) {
      const ownerCheck = await client.query(
        'SELECT 1 FROM monitoring_sessions WHERE id = $1 AND user_id = $2',
        [ev.session_id, req.user.id]
      );
      if (ownerCheck.rows.length === 0) continue;

      const ins = await client.query(
        `INSERT INTO drowsiness_events
           (session_id, client_event_id, event_type, severity, ear_value, mar_value, duration_ms, occurred_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (session_id, client_event_id) WHERE client_event_id IS NOT NULL DO NOTHING`,
        [
          ev.session_id,
          ev.client_event_id,
          ev.event_type,
          ev.severity,
          ev.ear_value ?? null,
          ev.mar_value ?? null,
          ev.duration_ms ?? null,
          ev.occurred_at,
        ]
      );
      syncedCount += ins.rowCount;
    }

    await client.query('COMMIT');
    return res.json({ synced_events: syncedCount });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
});

export default router;
