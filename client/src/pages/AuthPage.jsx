import { useState } from 'react';
import { Eye } from 'lucide-react';
import { api, setStoredToken } from '../services/api.js';

export function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // login | register
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      setStoredToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-full flex flex-col justify-center px-5 py-10 mx-auto max-w-md">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 border border-emerald-500/30">
          <Eye className="w-7 h-7 text-emerald-400" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Deteksi Ngantuk</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Pemantau kelelahan real-time untuk keselamatan Anda
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-3xl bg-zinc-900/90 border border-zinc-800 p-6">
        <div className="grid grid-cols-2 rounded-2xl bg-zinc-950 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`rounded-xl py-2.5 transition-colors ${
              mode === 'login' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={`rounded-xl py-2.5 transition-colors ${
              mode === 'register' ? 'bg-zinc-800 text-white' : 'text-zinc-400'
            }`}
          >
            Daftar
          </button>
        </div>

        {mode === 'register' && (
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Nama</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap"
              className="w-full rounded-2xl bg-zinc-950 border border-zinc-800 px-4 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="w-full rounded-2xl bg-zinc-950 border border-zinc-800 px-4 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">Kata Sandi</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 6 karakter"
            className="w-full rounded-2xl bg-zinc-950 border border-zinc-800 px-4 py-3 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-red-950/70 border border-red-800 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-950/50 active:scale-[0.99] disabled:opacity-50"
        >
          {loading ? 'Memproses...' : mode === 'login' ? 'Masuk' : 'Buat Akun'}
        </button>
      </form>
    </div>
  );
}
