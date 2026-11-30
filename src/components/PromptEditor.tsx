import { useEffect, useMemo, useState } from 'react';
import { api, countTokens, type Chat } from '../lib/api';
import { copyText, downloadText, fmt, promptTitle, splitPrompt } from '../lib/prompt';

export function PromptEditor({
  chat, messageId, onBack, onSaved,
}: {
  chat: Chat | null;
  messageId: string | null;
  onBack: () => void;
  onSaved: (chat: Chat) => void;
}) {
  const message = chat?.messages.find((m) => m.id === messageId);
  const original = useMemo(() => (message ? (message.editedPrompt ?? splitPrompt(message.content).prompt ?? '') : ''), [message]);
  const [text, setText] = useState(original);
  const [tokens, setTokens] = useState(0);
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => { setText(original); }, [original]);
  useEffect(() => {
    const t = setTimeout(() => countTokens(text).then(setTokens).catch(() => undefined), 250);
    return () => clearTimeout(t);
  }, [text]);

  if (!chat || !message) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 text-muted">
        <p>Geen prompt geselecteerd.</p>
        <button type="button" onClick={onBack} className="text-burgundy underline">Terug naar chat</button>
      </div>
    );
  }

  const dirty = text !== original;
  const lines = text.split('\n');
  const title = promptTitle(text || original);

  const save = async () => {
    try {
      await api(`/api/chats/${chat.id}/messages/${message.id}`, {
        method: 'PATCH', body: JSON.stringify({ editedPrompt: text }),
      });
      onSaved({ ...chat, messages: chat.messages.map((m) => (m.id === message.id ? { ...m, editedPrompt: text } : m)) });
      setStatus('Bewaard in de affaire.');
    } catch (e) {
      setStatus((e as Error).message);
    }
  };

  return (
    <div className="flex h-full flex-col px-4 py-8 md:px-10">
      <div className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl font-bold text-burgundy">{title}</h1>
            <p className="mt-2 text-sm text-muted">Professional English / Markdown</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={async () => { if (await copyText(text)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}
              className="rounded-lg bg-burgundy px-5 py-3 text-sm text-cream transition hover:bg-burgundy/85"
            >
              {copied ? 'Gekopieerd ✓' : 'Kopieer prompt'}
            </button>
          </div>
        </div>

        <div className="mt-8 flex min-h-0 flex-1 overflow-hidden rounded-2xl bg-paper shadow-sm ring-1 ring-black/5">
          <div aria-hidden className="select-none overflow-hidden border-r border-black/5 px-4 py-5 text-right font-mono text-[13px] leading-[1.7] text-muted">
            {lines.map((_, i) => <div key={i}>{String(i + 1).padStart(2, '0')}</div>)}
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            className="min-h-[420px] flex-1 resize-none bg-transparent px-5 py-5 font-mono text-[13px] leading-[1.7] text-ink outline-none"
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted">
          <span>Markdown · Estimated {fmt(tokens)} tokens{dirty ? ' · niet bewaard' : ''}</span>
          <div className="flex items-center gap-3 text-sm">
            {status && <span className="text-xs">{status}</span>}
            <button type="button" onClick={save} disabled={!dirty} className="text-burgundy disabled:opacity-40">Bewaar wijzigingen</button>
            <span>·</span>
            <button type="button" onClick={() => downloadText('balthazar-prompt.md', text)} className="text-burgundy">Export .md</button>
            <span>·</span>
            <button type="button" onClick={onBack} className="text-burgundy">Terug naar chat</button>
          </div>
        </div>
      </div>
    </div>
  );
}
