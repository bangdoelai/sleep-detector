-- 001_init.sql: Initial schema for Deteksi Ngantuk

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  ear_threshold REAL NOT NULL DEFAULT 0.22,
  closed_duration_ms INTEGER NOT NULL DEFAULT 1500,
  yawn_threshold REAL NOT NULL DEFAULT 0.60,
  alarm_sound TEXT NOT NULL DEFAULT 'siren',
  sensitivity TEXT NOT NULL DEFAULT 'medium',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS monitoring_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
  device_info TEXT
);

CREATE INDEX IF NOT EXISTS idx_monitoring_sessions_user_started
  ON monitoring_sessions (user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS drowsiness_events (
  id BIGSERIAL PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES monitoring_sessions(id) ON DELETE CASCADE,
  client_event_id TEXT,
  event_type TEXT NOT NULL CHECK (event_type IN ('eye_closed', 'yawn', 'head_nod')),
  severity TEXT NOT NULL CHECK (severity IN ('warning', 'critical')),
  ear_value REAL,
  mar_value REAL,
  duration_ms INTEGER,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_drowsiness_events_session_occurred
  ON drowsiness_events (session_id, occurred_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_drowsiness_events_idempotent
  ON drowsiness_events (session_id, client_event_id)
  WHERE client_event_id IS NOT NULL;
