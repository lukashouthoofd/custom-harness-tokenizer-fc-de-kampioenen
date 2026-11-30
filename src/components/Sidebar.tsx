import type { ChatSummary } from '../lib/api';

export type View = 'intro' | 'choose' | 'welcome' | 'chat' | 'editor' | 'books' | 'staff' | 'office';

const DIRECTIE: { view: View; label: string }[] = [
  { view: 'staff', label: 'Mijn personeel' },
  { view: 'books', label: 'De boekhouding' },
  { view: 'office', label: 'Directiekantoor' },
];

export function Sidebar({
  chats, activeId, view, hasKey, onNew, onOpen, onDelete, onNav, onKey, className = '',
}: {
  chats: ChatSummary[];
  activeId: string | null;
  view: View;
  hasKey: boolean;
  onKey: () => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onNav: (v: View) => void;
  className?: string;
}) {
  return (
    <aside className={`w-[250px] shrink-0 flex-col bg-forest text-cream ${className}`}>
      <div className="flex items-center gap-3 px-6 pb-4 pt-6">
        <span className="font-serif text-4xl font-bold leading-none text-gold">B.</span>
        <div>
          <div className="text-[15px] font-bold tracking-wide">BALTHAZAR</div>
          <div className="text-[9px] tracking-[0.12em] text-gold">PROMPTINDUSTRIE NV</div>
        </div>
      </div>

      <div className="px-5">
        <button
          type="button"
          onClick={onNew}
          className="w-full rounded-lg bg-burgundy px-4 py-3 text-left text-sm font-medium transition hover:bg-burgundy/85"
        >
          + Nieuwe affaire
        </button>
      </div>

      <div className="mt-7 px-4">
        <div className="px-2 text-[10px] font-bold tracking-[0.12em] text-gold">RECENTE AFFAIRES</div>
        <ul className="mt-2 space-y-0.5">
          {chats.length === 0 && <li className="px-3 py-2 text-sm text-cream/50">Nog geen affaires</li>}
          {chats.slice(0, 10).map((c) => (
            <li key={c.id} className="group flex items-center">
              <button
                type="button"
                onClick={() => onOpen(c.id)}
                className={`min-w-0 flex-1 truncate rounded-lg px-3 py-2 text-left text-sm transition ${
                  c.id === activeId && view === 'chat' ? 'bg-forest-2 text-cream' : 'text-cream/85 hover:bg-forest-2/60'
                }`}
              >
                {c.title}
              </button>
              <button
                type="button"
                onClick={() => onDelete(c.id)}
                aria-label={`Verwijder ${c.title}`}
                className="ml-1 hidden rounded px-2 text-cream/50 hover:text-gold group-hover:block"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-7 px-4">
        <div className="px-2 text-[10px] font-bold tracking-[0.12em] text-gold">DIRECTIE</div>
        <ul className="mt-2 space-y-0.5">
          {DIRECTIE.map((d) => (
            <li key={d.view}>
              <button
                type="button"
                onClick={() => onNav(d.view)}
                className={`w-full rounded-lg px-3 py-2 text-left text-[15px] transition ${
                  view === d.view ? 'bg-forest-2 text-cream' : 'text-cream/85 hover:bg-forest-2/60'
                }`}
              >
                {d.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto px-6 pb-5 text-xs">
        <span className="text-gold">Lokale werkplek</span>
        <span className="text-cream/50"> · v0.1</span>
        <button
          type="button"
          onClick={onKey}
          className={`mt-2 block text-left transition hover:underline ${hasKey ? 'text-cream/70' : 'font-semibold text-red-300'}`}
        >
          {hasKey ? '● API verbonden · wijzigen' : '● Voeg API-sleutel toe'}
        </button>
      </div>
    </aside>
  );
}
