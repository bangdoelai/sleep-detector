const QUEUE_KEY = 'deteksingantuk_offline_queue';

function readQueue() {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    if (!raw) return { sessions: [], events: [] };
    const parsed = JSON.parse(raw);
    return {
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      events: Array.isArray(parsed.events) ? parsed.events : [],
    };
  } catch {
    return { sessions: [], events: [] };
  }
}

function writeQueue(queue) {
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export const offlineQueue = {
  enqueueSession(session) {
    const q = readQueue();
    const idx = q.sessions.findIndex((s) => s.id === session.id);
    if (idx >= 0) {
      q.sessions[idx] = { ...q.sessions[idx], ...session };
    } else {
      q.sessions.push(session);
    }
    writeQueue(q);
  },

  enqueueEvent(event) {
    const q = readQueue();
    q.events.push(event);
    writeQueue(q);
  },

  getPending() {
    return readQueue();
  },

  hasPending() {
    const q = readQueue();
    return q.sessions.length > 0 || q.events.length > 0;
  },

  clear() {
    localStorage.removeItem(QUEUE_KEY);
  },
};
