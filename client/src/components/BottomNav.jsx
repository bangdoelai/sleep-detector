import { Eye, History, Settings } from 'lucide-react';

const TABS = [
  { id: 'monitor', label: 'Pantau', icon: Eye },
  { id: 'history', label: 'Riwayat', icon: History },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function BottomNav({ activeTab, onChange }) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-zinc-800/80 bg-zinc-950/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-md items-center justify-around py-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`flex flex-col items-center gap-1 rounded-xl px-5 py-1.5 text-xs font-medium transition-colors ${
                active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
