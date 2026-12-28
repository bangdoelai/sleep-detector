import { useCallback, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from './services/api.js';
import { useWebSocket } from './hooks/useWebSocket.js';
import { BottomNav } from './components/BottomNav.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { MonitorPage } from './pages/MonitorPage.jsx';
import { HistoryPage } from './pages/HistoryPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

const DEFAULT_SETTINGS = {
  ear_threshold: 0.22,
  closed_duration_ms: 1500,
  yawn_threshold: 0.6,
  alarm_sound: 'siren',
  sensitivity: 'medium',
};

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState('monitor');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const ws = useWebSocket(Boolean(user));

  const loadProfileAndSettings = useCallback(async () => {
    try {
      const [meRes, settingsRes] = await Promise.all([api.me(), api.getSettings()]);
      setUser(meRes.user);
      setSettings(settingsRes.settings);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    if (getStoredToken()) {
      loadProfileAndSettings();
    } else {
      setBooting(false);
    }
  }, [loadProfileAndSettings]);

  const handleAuthenticated = useCallback(async (loggedUser) => {
    setUser(loggedUser);
    try {
      const res = await api.getSettings();
      setSettings(res.settings);
    } catch {
      setSettings(DEFAULT_SETTINGS);
    }
  }, []);

  const handleUpdateSettings = useCallback(async (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    try {
      const res = await api.updateSettings(patch);
      setSettings(res.settings);
    } catch {
      // Tetap gunakan state lokal jika sedang offline
    }
  }, []);

  const handleLogout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setActiveTab('monitor');
  }, []);

  if (booting) {
    return (
      <div className="min-h-full flex items-center justify-center bg-zinc-950 text-zinc-400 text-sm">
        Memuat aplikasi...
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100">
      {activeTab === 'monitor' && (
        <MonitorPage
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          ws={ws}
        />
      )}
      {activeTab === 'history' && <HistoryPage />}
      {activeTab === 'settings' && (
        <SettingsPage
          user={user}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onLogout={handleLogout}
        />
      )}

      <BottomNav activeTab={activeTab} onChange={setActiveTab} />
    </div>
  );
}
