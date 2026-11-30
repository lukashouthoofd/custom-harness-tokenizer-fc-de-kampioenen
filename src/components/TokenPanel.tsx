import { useEffect, useState } from 'react';
import { api, type Chat, type ContextInfo, type UsageTotals } from '../lib/api';
import { fmt, modelLabel } from '../lib/prompt';

type TokenizeResult = { vocab: string; count: number; tokens: { id: number; text: string; bytes: string }[] };

const TOKEN_COLORS = [
  'bg-burgundy/15 text-burgundy',
  'bg-gold/25 text-ink',
  'bg-forest/15 text-forest',
  'bg-cream ring-1 ring-black/10 text-ink',
  'bg-burgundy/5 text-ink',
  'bg-gold/10 text-burgundy',
];

// Make spaces, newlines and tabs visible inside a token chip.
const showWhitespace = (s: string) => s.replace(/ /g, '·').replace(/\n/g, '↵\n').replace(/\t/g, '→');

/** Right-hand slide-out with tokenizer, context use, last reply usage and totals. Can also hide tokens in the chat. */
export function TokenPanel({
  open, onClose, showTokens, onToggle, context, chat,
}: {
  open: boolean;
  onClose: () => void;
  showTokens: boolean;
  onToggle: () => void;
  context: ContextInfo | null;
  chat: Chat | null;
}) {
  const [totals, setTotals] = useState<UsageTotals | null>(null);
  const [sample, setSample] = useState('Mijn gedacht! Bonzour tout le monde!');
  const [tok, setTok] = useState<TokenizeResult | null>(null);
  const messageCount = chat?.messages.length ?? 0;

  useEffect(() => {
    if (open) api<UsageTotals>('/api/usage').then(setTotals).catch(() => setTotals(null));
  }, [open, messageCount]);

  // Token-by-token view: the server runs our own BPE encoder on the text (debounced).
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      api<TokenizeResult>('/api/tokenize', { method: 'POST', body: JSON.stringify({ text: sample }) })
        .then(setTok)
        .catch(() => setTok(null));
    }, 250);
    return () => clearTimeout(t);
  }, [open, sample]);

  if (!open) return null;

  const last = [...(chat?.messages ?? [])].reverse().find((m) => m.role === 'assistant' && m.usage);
  const pct = context ? Math.min(100, (context.used / context.window) * 100) : null;

  // A docked column next to the chat, not an overlay: the chat and composer stay usable while it is open.
  return (
    <div className="flex h-full shrink-0">
      <aside
        className="flex h-full w-[340px] flex-col overflow-y-auto border-l border-black/10 bg-paper p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-bold text-burgundy">Tokenizer</h2>
          <button type="button" onClick={onClose} aria-label="Sluit paneel" className="text-xl text-muted hover:text-ink">×</button>
        </div>

        <button
          type="button"
          onClick={onToggle}
          aria-pressed={showTokens}
          className="mt-4 rounded-lg border border-black/15 px-4 py-2 text-left text-sm hover:border-burgundy"
        >
          {showTokens ? 'Verberg tokens in de chat' : 'Toon tokens in de chat'}
        </button>

        <Section title="Token voor token">
          <textarea
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            rows={3}
            spellCheck={false}
            className="w-full rounded-lg border border-black/15 bg-paper px-3 py-2 text-sm outline-none focus:border-burgundy"
          />
          {tok && (
            <p className="mt-2 text-xs text-muted">
              {tok.vocab} · {fmt(tok.count)} tokens · eigen BPE-encoder
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            {tok?.tokens.map((t, i) => (
              <span
                key={i}
                title={`id ${t.id} · bytes ${t.bytes}`}
                className={`rounded px-1.5 py-0.5 font-mono text-[12px] whitespace-pre ${TOKEN_COLORS[i % TOKEN_COLORS.length]}`}
              >
                {showWhitespace(t.text)}
                <sup className="ml-1 text-[9px] opacity-60">{t.id}</sup>
              </span>
            ))}
          </div>
        </Section>

        <Section title="Context venster">
          {context && pct !== null ? (
            <>
              <div className="relative h-2 w-full overflow-hidden rounded-full bg-black/10">
                <div className="absolute inset-y-0 left-0 bg-burgundy" style={{ width: `${Math.max(pct, 0.5)}%` }} />
              </div>
              <p className="mt-2 text-sm">
                {fmt(context.used)} van {fmt(context.window)} tokens ({pct < 1 ? pct.toFixed(2) : pct.toFixed(1)}%)
              </p>
              <p className="mt-1 text-xs text-muted">Venstergrootte is een instelling in .env, geen officiële limiet.</p>
            </>
          ) : (
            <p className="text-sm text-muted">Nog geen antwoord in deze sessie.</p>
          )}
        </Section>

        <Section title="Laatste antwoord">
          {last?.usage ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted">Input</dt><dd className="text-right">{fmt(last.usage.input)}</dd>
              <dt className="text-muted">Output</dt><dd className="text-right">{fmt(last.usage.output)}</dd>
              <dt className="text-muted">Reasoning</dt><dd className="text-right">{fmt(last.usage.reasoning)}</dd>
              <dt className="text-muted">Cache</dt><dd className="text-right">{fmt(last.usage.cached)}</dd>
              <dt className="text-muted">Bron</dt><dd className="text-right">{last.usage.source === 'api' ? 'Provider-usage' : 'Schatting'}</dd>
              <dt className="text-muted">Model</dt><dd className="text-right">{last.model ? modelLabel(last.model) : '—'}</dd>
            </dl>
          ) : (
            <p className="text-sm text-muted">Nog geen gebruik geregistreerd.</p>
          )}
        </Section>

        <Section title="Totaal (alle affaires)">
          {totals ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted">Input</dt><dd className="text-right">{fmt(totals.input)}</dd>
              <dt className="text-muted">Output</dt><dd className="text-right">{fmt(totals.output)}</dd>
              <dt className="text-muted">Berichten</dt><dd className="text-right">{fmt(totals.messages)}</dd>
              <dt className="text-muted">Kost</dt><dd className="text-right">{totals.costKnown ? `$${totals.cost.toFixed(4)}` : 'geen prijs ingesteld'}</dd>
            </dl>
          ) : (
            <p className="text-sm text-muted">Laden…</p>
          )}
        </Section>

        <p className="mt-auto pt-6 text-xs text-muted">
          Schattingen gebruiken de o200k_base-tokenizer en zijn niet gelijk aan de factuur van de provider. Provider-usage is het echte verbruik.
        </p>
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 rounded-xl bg-cream p-4">
      <h3 className="mb-3 text-xs font-bold tracking-[0.12em] text-burgundy uppercase">{title}</h3>
      {children}
    </section>
  );
}
