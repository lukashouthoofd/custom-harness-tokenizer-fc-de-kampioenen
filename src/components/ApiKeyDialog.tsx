import { useState } from 'react';
import { api } from '../lib/api';

/** Enter the OpenAI key once in the UI. It is POSTed to the local backend, stored there, and never returned to the browser. */
export function ApiKeyDialog({ hasKey, onClose, onChanged }: { hasKey: boolean; onClose: () => void; onChanged: (hasKey: boolean) => void }) {
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ hasKey: boolean }>('/api/settings/key', { method: 'POST', body: JSON.stringify({ key: key.trim() }) });
      setKey('');
      onChanged(r.hasKey);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const r = await api<{ hasKey: boolean }>('/api/settings/key', { method: 'DELETE' });
      onChanged(r.hasKey);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-paper p-7 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-serif text-2xl font-bold text-burgundy">OpenAI-sleutel</h2>
        <p className="mt-2 text-sm text-muted">
          Plak je sleutel hier. Ze wordt lokaal opgeslagen in de backend (data/settings.json, niet in git) en verlaat je pc niet.
        </p>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder="sk-…"
          className="mt-5 w-full rounded-lg border border-black/15 bg-cream px-4 py-3 font-mono text-sm outline-none focus:border-burgundy"
        />
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <div className="mt-6 flex items-center justify-between">
          {hasKey ? (
            <button type="button" onClick={remove} disabled={busy} className="text-sm text-red-700 hover:underline disabled:opacity-40">Sleutel verwijderen</button>
          ) : <span />}
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm text-muted hover:text-ink">Annuleer</button>
            <button
              type="button"
              onClick={save}
              disabled={busy || !key.trim()}
              className="rounded-lg bg-burgundy px-5 py-2 text-sm text-cream transition hover:bg-burgundy/85 disabled:opacity-40"
            >
              Bewaar sleutel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
