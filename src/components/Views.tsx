import { useEffect, useState } from 'react';
import { api, type Config, type UsageTotals } from '../lib/api';
import { fmt, modelLabel } from '../lib/prompt';

const Card = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-black/5">{children}</div>
);

export function BooksView() {
  const [t, setT] = useState<UsageTotals | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<UsageTotals>('/api/usage').then(setT).catch((e) => setErr((e as Error).message)); }, []);
  const stat = (label: string, value: string) => (
    <Card key={label}><div className="text-xs text-muted">{label}</div><div className="mt-2 font-serif text-3xl font-bold">{value}</div></Card>
  );
  return (
    <div className="h-full overflow-y-auto px-4 py-8 md:px-10">
      <h1 className="font-serif text-4xl font-bold text-burgundy">De boekhouding</h1>
      <p className="mt-2 text-sm text-muted">Tokenadministratie van deze werkplek. Waarden uit de API-usage; schattingen zijn gemarkeerd.</p>
      {err && <p className="mt-4 text-red-700">{err}</p>}
      {t && (
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {stat('Affaires', fmt(t.chats))}
          {stat('Berichten', fmt(t.messages))}
          {stat('Input tokens', fmt(t.input))}
          {stat('Output tokens', fmt(t.output))}
          {stat('Reasoning tokens', fmt(t.reasoning))}
          {stat('Cached tokens', fmt(t.cached))}
          {stat('Geschatte kost', t.costKnown ? `$${t.cost.toFixed(4)}` : 'Geen prijs ingesteld')}
        </div>
      )}
      <p className="mt-6 max-w-2xl text-xs text-muted">
        Kostprijzen komen enkel uit PRICE_INPUT_PER_MTOK en PRICE_OUTPUT_PER_MTOK in .env. Zonder die waarden toont de app geen kost.
      </p>
    </div>
  );
}

const STAFF = [
  ['Claude Fable', 'De algemeen directeur'],
  ['Claude Opus', 'De dure consultant'],
  ['Claude Sonnet', 'De betrouwbare ingenieur'],
  ['Claude Haiku', 'De zuinige werknemer'],
  ['GPT Astra', 'De technisch directeur'],
  ['GPT Sol', 'De implementatiespecialist'],
  ['GPT Terra', 'De man van de etalage en de vormgeving'],
  ['GPT Luna', 'De analytische specialist en motor van de firma'],
];

export function StaffView() {
  return (
    <div className="h-full overflow-y-auto px-4 py-8 md:px-10">
      <h1 className="font-serif text-4xl font-bold text-burgundy">Mijn personeel</h1>
      <p className="mt-2 text-sm text-muted">Interne bijnamen uit SOUL.md. Kies het model op basis van taak en kost, niet op bijnaam.</p>
      <div className="mt-8 grid gap-3 md:grid-cols-2">
        {STAFF.map(([name, nick]) => (
          <Card key={name}><div className="font-semibold">{name}</div><div className="mt-1 text-sm text-muted">{nick}</div></Card>
        ))}
      </div>
    </div>
  );
}

export function OfficeView({ config }: { config: Config | null }) {
  if (!config) return <div className="p-10 text-muted">Laden…</div>;
  const rows: [string, string][] = [
    ['Standaardmodel', modelLabel(config.model)],
    ['Standaard effort', config.effort],
    ['Context window (ingesteld)', `${fmt(config.contextWindow)} tokens`],
    ['OpenAI-sleutel', config.hasKey ? 'Aanwezig (alleen server-side)' : 'Ontbreekt in .env'],
    ['Startvideo', config.introAvailable ? 'Beschikbaar' : 'Niet gevonden'],
  ];
  return (
    <div className="h-full overflow-y-auto px-4 py-8 md:px-10">
      <h1 className="font-serif text-4xl font-bold text-burgundy">Directiekantoor</h1>
      <div className="mt-8 max-w-2xl divide-y divide-black/10 rounded-2xl bg-paper shadow-sm ring-1 ring-black/5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 px-6 py-4 text-sm">
            <span className="text-muted">{k}</span><span className="text-right font-medium">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
