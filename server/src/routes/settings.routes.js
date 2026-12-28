import { Router } from 'express';
import { z } from 'zod';
import { query } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/errorHandler.js';

const router = Router();

const updateSettingsSchema = z.object({
  ear_threshold: z.number().min(0.1).max(0.45).optional(),
  closed_duration_ms: z.number().int().min(500).max(5000).optional(),
  yawn_threshold: z.number().min(0.3).max(1.2).optional(),
  alarm_sound: z.enum(['siren', 'beep', 'chime']).optional(),
  sensitivity: z.enum(['low', 'medium', 'high']).optional(),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    let result = await query(
      `SELECT ear_threshold, closed_duration_ms, yawn_threshold, alarm_sound, sensitivity, updated_at
       FROM user_settings WHERE user_id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      result = await query(
        `INSERT INTO user_settings (user_id) VALUES ($1)
         RETURNING ear_threshold, closed_duration_ms, yawn_threshold, alarm_sound, sensitivity, updated_at`,
        [req.user.id]
      );
    }

    return res.json({ settings: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.put('/', requireAuth, validate(updateSettingsSchema), async (req, res, next) => {
  const { ear_threshold, closed_duration_ms, yawn_threshold, alarm_sound, sensitivity } = req.body;
  try {
    const result = await query(
      `INSERT INTO user_settings (user_id, ear_threshold, closed_duration_ms, yawn_threshold, alarm_sound, sensitivity)
       VALUES ($1, COALESCE($2, 0.22), COALESCE($3, 1500), COALESCE($4, 0.60), COALESCE($5, 'siren'), COALESCE($6, 'medium'))
       ON CONFLICT (user_id) DO UPDATE SET
         ear_threshold = COALESCE($2, user_settings.ear_threshold),
         closed_duration_ms = COALESCE($3, user_settings.closed_duration_ms),
         yawn_threshold = COALESCE($4, user_settings.yawn_threshold),
         alarm_sound = COALESCE($5, user_settings.alarm_sound),
         sensitivity = COALESCE($6, user_settings.sensitivity),
         updated_at = NOW()
       RETURNING ear_threshold, closed_duration_ms, yawn_threshold, alarm_sound, sensitivity, updated_at`,
      [
        req.user.id,
        ear_threshold ?? null,
        closed_duration_ms ?? null,
        yawn_threshold ?? null,
        alarm_sound ?? null,
        sensitivity ?? null,
      ]
    );

    return res.json({ settings: result.rows[0] });
  } catch (err) {
    return next(err);
  }
});

export default router;
