import { useState } from 'react';
import { LogOut, Volume2 } from 'lucide-react';
import { useAlarm } from '../hooks/useAlarm.js';

const PRESETS = {
  low: { ear_threshold: 0.19, closed_duration_ms: 2000, yawn_threshold: 0.65 },
  medium: { ear_threshold: 0.22, closed_duration_ms: 1500, yawn_threshold: 0.6 },
  high: { ear_threshold: 0.25, closed_duration_ms: 1000, yawn_threshold: 0.55 },
};

export function SettingsPage({ user, settings, onUpdateSettings, onLogout }) {
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const { unlockAudio, triggerAlarm, stopAlarm } = useAlarm();

  async function applyChange(patch) {
    setSaving(true);
    setSavedMsg('');
    try {
      await onUpdateSettings(patch);
      setSavedMsg('Tersimpan');
      setTimeout(() => setSavedMsg(''), 2000);
    } finally {
      setSaving(false);
    }
  }

  function handlePreset(level) {
    applyChange({ sensitivity: level, ...PRESETS[level] });
  }

  function testAlarm() {
    unlockAudio();
    triggerAlarm(settings.alarm_sound);
    setTimeout(stopAlarm, 1200);
  }

  return (
    <div className="mx-auto max-w-md px-4 pt-5 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Pengaturan</h1>
          <p className="text-xs text-zinc-400">{user?.name} ({user?.email})</p>
        </div>
        {savedMsg && (
          <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-300">
            {savedMsg}
          </span>
        )}
      </div>

      <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-4 space-y-3">
        <div className="text-sm font-semibold text-zinc-200">Sensitivitas Deteksi</div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'low', label: 'Rendah' },
            { id: 'medium', label: 'Sedang' },
            { id: 'high', label: 'Tinggi' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={saving}
              onClick={() => handlePreset(opt.id)}
              className={`rounded-2xl py-2.5 text-xs font-semibold border transition-colors ${
                settings.sensitivity === opt.id
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="pt-2 space-y-3 text-xs text-zinc-300">
          <div>
            <div className="flex justify-between mb-1">
              <span>Ambang Batas EAR</span>
              <span className="font-bold tabular-nums">{settings.ear_threshold}</span>
            </div>
            <input
              type="range"
              min="0.15"
              max="0.32"
              step="0.01"
              value={settings.ear_threshold}
              onChange={(e) => applyChange({ ear_threshold: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1">
              <span>Durasi Mata Tertutup</span>
              <span className="font-bold tabular-nums">
                {(settings.closed_duration_ms / 1000).toFixed(1)} detik
              </span>
            </div>
            <input
              type="range"
              min="700"
              max="3000"
              step="100"
              value={settings.closed_duration_ms}
              onChange={(e) => applyChange({ closed_duration_ms: Number(e.target.value) })}
              className="w-full accent-emerald-500"
            />
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-zinc-900/90 border border-zinc-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-zinc-200">Nada Alarm</span>
          <button
            type="button"
            onClick={testAlarm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 active:scale-95"
          >
            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            Uji Suara
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'siren', label: 'Sirene' },
            { id: 'beep', label: 'Beep' },
            { id: 'chime', label: 'Chime' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => applyChange({ alarm_sound: opt.id })}
              className={`rounded-2xl py-2.5 text-xs font-semibold border transition-colors ${
                settings.alarm_sound === opt.id
                  ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <button
        type="button"
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-zinc-900 border border-zinc-800 py-3.5 text-sm font-semibold text-red-400 active:scale-[0.99]"
      >
        <LogOut className="w-4 h-4" />
        <span>Keluar Akun</span>
      </button>
    </div>
  );
}
