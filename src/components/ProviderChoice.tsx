import type { Config, Pref } from '../lib/api';
import { Avatar } from './Avatar';

/** First-run choice after the intro: run everything locally (Ollama) or use the OpenAI API. */
export function ProviderChoice({ config, onChoose }: { config: Config; onChoose: (p: Pref) => void }) {
  const ollama = config.providers.ollama;
  const qwen = ollama.models.find((m) => /qwen/i.test(m)) ?? ollama.models[0] ?? '';
  const openaiReady = config.hasKey;

  return (
    <div className="flex h-full flex-col items-center justify-center bg-cream px-6">
      <Avatar size={56} />
      <h1 className="mt-6 text-center font-serif text-4xl font-bold text-burgundy md:text-5xl">Welke motor, copain?</h1>
      <p className="mt-3 max-w-xl text-center text-[17px] text-muted">
        Kies waar Balthazar denkt. Dat kunt ge later altijd wijzigen in de chat.
      </p>

      <div className="mt-10 grid w-full max-w-[760px] gap-5 md:grid-cols-2">
        <button
          type="button"
          disabled={!ollama.available || !qwen}
          onClick={() => onChoose({ provider: 'ollama', model: qwen, effort: 'none' })}
          className="rounded-2xl bg-paper p-7 text-left shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow disabled:opacity-50"
        >
          <div className="text-[11px] font-bold tracking-[0.14em] text-gold">LOKAAL · OLLAMA</div>
          <h2 className="mt-2 font-serif text-2xl font-bold">Qwen op deze pc</h2>
          <p className="mt-3 text-sm text-muted">
            Alles blijft op uw eigen machine. Geen sleutel, geen kosten per token.
          </p>
          <p className="mt-4 text-xs text-muted">
            {ollama.available ? `Model: ${qwen}` : 'Ollama draait niet. Start Ollama om dit te kiezen.'}
          </p>
        </button>

        <button
          type="button"
          disabled={!openaiReady}
          onClick={() => onChoose({ provider: 'openai', model: config.model, effort: config.effort })}
          className="rounded-2xl bg-paper p-7 text-left shadow-sm ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow disabled:opacity-50"
        >
          <div className="text-[11px] font-bold tracking-[0.14em] text-gold">API · OPENAI</div>
          <h2 className="mt-2 font-serif text-2xl font-bold">Cloud-model</h2>
          <p className="mt-3 text-sm text-muted">
            Sterker redeneren, met providerusage en kostprijs per antwoord. De sleutel blijft op de server.
          </p>
          <p className="mt-4 text-xs text-muted">
            {openaiReady ? `Model: ${config.model}` : 'Voeg eerst een API-sleutel toe via de zijbalk.'}
          </p>
        </button>
      </div>
    </div>
  );
}
