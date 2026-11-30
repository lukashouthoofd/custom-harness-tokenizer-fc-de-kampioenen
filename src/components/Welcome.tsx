import { Avatar } from './Avatar';
import { Composer } from './Composer';

const SUGGESTIONS = [
  'Maak een promptement',
  'Zet mijn personeel aan het werk',
  'Controleer mijn architectuur',
  'Optimaliseer mijn tokenverbruik',
];

export function Welcome({ onSend, busy }: { onSend: (text: string) => void; busy: boolean }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6">
        <Avatar size={52} />
        <h1 className="mt-6 text-center font-serif text-4xl font-bold text-burgundy md:text-5xl">Bonzour, copain!</h1>
        <p className="mt-3 text-center text-[17px] text-muted">
          Welke affaire gaan we vandaag professioneel arrangeren?
        </p>
        <div className="mt-10 grid w-full max-w-[640px] grid-cols-1 gap-3 sm:grid-cols-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => onSend(s)}
              className="rounded-xl bg-paper px-5 py-4 text-left text-[15px] shadow-sm transition hover:-translate-y-0.5 hover:shadow disabled:opacity-50"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
      <div className="px-6 pb-4">
        <Composer onSend={onSend} disabled={busy} />
        <p className="mt-4 text-center text-xs text-muted">Boma Promptindustrie NV · Buziness is buziness.</p>
      </div>
    </div>
  );
}
