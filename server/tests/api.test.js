import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import WebSocket from 'ws';
import { createApp } from '../src/app.js';
import { attachWebSocketServer } from '../src/ws/wsServer.js';
import { pool } from '../src/config/db.js';

let server;
let baseUrl;
let wsUrl;
const testEmail = `test-${crypto.randomUUID()}@example.com`;
let token;
let userId;
let sessionId;

test.before(async () => {
  const app = createApp();
  server = http.createServer(app);
  attachWebSocketServer(server);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
  wsUrl = `ws://127.0.0.1:${port}/ws`;
});

test.after(async () => {
  if (userId) {
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
  }
  await new Promise((resolve) => server.close(resolve));
  await pool.end();
});

test('GET /api/health returns ok and connected db', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.db, 'connected');
});

test('Auth register, login, and settings flow', async () => {
  const reg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Tester', email: testEmail, password: 'password123' }),
  });
  assert.equal(reg.status, 201);
  const regBody = await reg.json();
  assert.ok(regBody.token);
  userId = regBody.user.id;
  token = regBody.token;

  const settingsRes = await fetch(`${baseUrl}/api/settings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(settingsRes.status, 200);
  const settingsBody = await settingsRes.json();
  assert.equal(settingsBody.settings.alarm_sound, 'siren');

  const putRes = await fetch(`${baseUrl}/api/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ sensitivity: 'high', closed_duration_ms: 1200 }),
  });
  assert.equal(putRes.status, 200);
  const putBody = await putRes.json();
  assert.equal(putBody.settings.sensitivity, 'high');
  assert.equal(putBody.settings.closed_duration_ms, 1200);
});

test('WebSocket session start, drowsiness alert, and session end persist to PostgreSQL', async () => {
  sessionId = crypto.randomUUID();
  const ws = new WebSocket(`${wsUrl}?token=${encodeURIComponent(token)}`);

  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });

  const nextMsg = () =>
    new Promise((resolve) => {
      ws.once('message', (data) => resolve(JSON.parse(data.toString())));
    });

  ws.send(JSON.stringify({ type: 'SESSION_START', sessionId, deviceInfo: 'node-test' }));
  const ack1 = await nextMsg();
  assert.equal(ack1.type, 'SESSION_ACK');
  assert.equal(ack1.sessionId, sessionId);

  const clientEventId = crypto.randomUUID();
  ws.send(
    JSON.stringify({
      type: 'DROWSINESS_ALERT',
      sessionId,
      clientEventId,
      severity: 'critical',
      earValue: 0.14,
      durationMs: 1800,
    })
  );
  const ack2 = await nextMsg();
  assert.equal(ack2.type, 'EVENT_SAVED');
  assert.equal(ack2.clientEventId, clientEventId);

  ws.send(JSON.stringify({ type: 'SESSION_END', sessionId }));
  const ack3 = await nextMsg();
  assert.equal(ack3.type, 'SESSION_ACK');
  assert.equal(ack3.status, 'completed');

  ws.close();

  // Verify idempotent sync does not duplicate the same clientEventId
  const syncRes = await fetch(`${baseUrl}/api/sessions/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      sessions: [],
      events: [
        {
          client_event_id: clientEventId,
          session_id: sessionId,
          event_type: 'eye_closed',
          severity: 'critical',
          ear_value: 0.14,
          duration_ms: 1800,
          occurred_at: new Date().toISOString(),
        },
      ],
    }),
  });
  assert.equal(syncRes.status, 200);
  const syncBody = await syncRes.json();
  assert.equal(syncBody.synced_events, 0);

  const listRes = await fetch(`${baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(listRes.status, 200);
  const listBody = await listRes.json();
  assert.equal(listBody.sessions.length, 1);
  assert.equal(listBody.sessions[0].critical_count, 1);
});
