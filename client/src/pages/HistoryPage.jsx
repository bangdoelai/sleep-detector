import { useEffect, useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, Clock, RefreshCw } from 'lucide-react';
import { api } from '../services/api.js';
import { formatDateTime, formatDuration } from '../utils/formatters.js';

const EVENT_LABELS = {
  eye_closed: 'Mata Tertutup',
  yawn: 'Menguap',
  head_nod: 'Kepala Menunduk',
};

export function HistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [eventsMap, setEventsMap] = useState({});

  async function loadSessions() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSessions();
      setSessions(res.sessions);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSessions();
  }, []);

  async function toggleExpand(sessionId) {
    if (expandedId === sessionId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(sessionId);
    if (!eventsMap[sessionId]) {
      try {
        const res = await api.getSessionDetail(sessionId);
        setEventsMap((prev) => ({ ...prev, [sessionId]: res.events }));
      } catch {
        setEventsMap((prev) => ({ ...prev, [sessionId]: [] }));
      }
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-5 pb-24 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Riwayat Sesi</h1>
          <p className="text-xs text-zinc-400">Catatan pemantauan & peringatan kantuk</p>
        </div>
        <button
          type="button"
          onClick={loadSessions}
          className="rounded-xl bg-zinc-900 border border-zinc-800 p-2.5 text-zinc-300 active:scale-95"
          aria-label="Muat ulang"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-950/60 border border-red-800 p-4 text-xs text-red-200">
          {error}
        </div>
      )}

      {!loading && sessions.length === 0 && !error && (
        <div className="rounded-3xl bg-zinc-900/60 border border-zinc-800 p-8 text-center text-sm text-zinc-400">
          Belum ada sesi pemantauan tersimpan.
        </div>
      )}

      <div className="space-y-3">
        {sessions.map((s) => {
          const durationMs = s.ended_at
            ? new Date(s.ended_at).getTime() - new Date(s.started_at).getTime()
            : 0;
          const isOpen = expandedId === s.id;
          const events = eventsMap[s.id];

          return (
            <div
              key={s.id}
              className="rounded-2xl bg-zinc-900/90 border border-zinc-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => toggleExpand(s.id)}
                className="w-full p-4 text-left flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-zinc-100">
                    {formatDateTime(s.started_at)}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {s.ended_at ? formatDuration(durationMs) : 'Aktif'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-red-400">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {s.critical_count} Bahaya
                    </span>
                    <span>{s.yawn_count} Menguap</span>
                  </div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-zinc-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-zinc-500 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="border-t border-zinc-800 bg-zinc-950/60 px-4 py-3 space-y-2">
                  {!events ? (
                    <p className="text-xs text-zinc-500">Memuat detail...</p>
                  ) : events.length === 0 ? (
                    <p className="text-xs text-zinc-500">Tidak ada kejadian kantuk pada sesi ini.</p>
                  ) : (
                    events.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between text-xs py-1 border-b border-zinc-900 last:border-0"
                      >
                        <span
                          className={
                            ev.severity === 'critical'
                              ? 'font-semibold text-red-400'
                              : 'text-amber-300'
                          }
                        >
                          {EVENT_LABELS[ev.event_type] || ev.event_type}
                        </span>
                        <span className="text-zinc-500 tabular-nums">
                          {new Date(ev.occurred_at).toLocaleTimeString('id-ID')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
