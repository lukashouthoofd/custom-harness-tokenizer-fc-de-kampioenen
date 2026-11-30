import { useEffect, useRef, useState } from 'react';
import type { Chat, Message } from '../lib/api';
import { countTokens } from '../lib/api';
import { copyText, downloadText, fmt, promptTitle, splitPrompt } from '../lib/prompt';
import { Avatar } from './Avatar';
import { Composer } from './Composer';
import { Markdown } from './Markdown';

export function ChatView({
  chat, busy, showTokens, onSend, onOpenEditor,
}: {
  chat: Chat | null;
  busy: boolean;
  showTokens: boolean;
  onSend: (text: string) => void;
  onOpenEditor: (messageId: string) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [chat?.messages]);

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-8 md:px-10">
        <div className="mx-auto flex max-w-[860px] flex-col gap-6">
          {chat?.messages.map((m) => (
            <MessageRow key={m.id} message={m} showTokens={showTokens} onOpenEditor={onOpenEditor} />
          ))}
          {busy && chat?.messages.at(-1)?.content === '' && (
            <div className="flex items-center gap-3 text-sm text-muted">
              <Avatar size={36} />
              <span className="animate-pulse">Balthazar formuleert zijn meesterwerk…</span>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>
      <div className="px-4 pb-4 md:px-10">
        <Composer onSend={onSend} disabled={busy} showTokens={showTokens} width="max-w-[860px]" placeholder="Welke affaire gaan we arrangeren?" />
      </div>
    </div>
  );
}

function MessageRow({ message, showTokens, onOpenEditor }: { message: Message; showTokens: boolean; onOpenEditor: (id: string) => void }) {
  if (message.role === 'user') {
    return (
      <div className="ml-auto max-w-[80%] rounded-xl bg-[#ebe4d3] px-5 py-3 text-[15px] whitespace-pre-wrap">
        {message.content}
      </div>
    );
  }
  if (!message.content) return null;
  const { prose, prompt } = splitPrompt(message.content);
  return (
    <div className="flex gap-4">
      <Avatar size={36} className="mt-1" />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold text-burgundy">Balthazar · PDG</div>
        {prose && <Markdown className="mt-1">{prose}</Markdown>}
        {prompt && <PromptCard prompt={prompt} showTokens={showTokens} onOpen={() => onOpenEditor(message.id)} />}
        {showTokens && message.usage && <UsageLine message={message} />}
      </div>
    </div>
  );
}

function PromptCard({ prompt, showTokens, onOpen }: { prompt: string; showTokens: boolean; onOpen: () => void }) {
  const [tokens, setTokens] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const title = promptTitle(prompt);
  useEffect(() => { countTokens(prompt).then(setTokens).catch(() => setTokens(null)); }, [prompt]);

  return (
    <div className="mt-4 rounded-2xl bg-paper p-6 shadow-sm ring-1 ring-black/5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold tracking-[0.12em] text-burgundy">AGENT PROMPT</div>
          <h3 className="mt-1 font-serif text-2xl font-bold">{title}</h3>
        </div>
        <div className="flex gap-3 text-xs text-muted">
          <button type="button" className="hover:text-burgundy" onClick={async () => { if (await copyText(prompt)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}>
            {copied ? 'Gekopieerd ✓' : 'Copy'}
          </button>
          <span>·</span>
          <button type="button" className="hover:text-burgundy" onClick={() => downloadText('balthazar-prompt.md', prompt)}>Export .md</button>
          <span>·</span>
          <button type="button" className="hover:text-burgundy" onClick={onOpen}>Open editor</button>
        </div>
      </div>
      <div className="mt-4 border-t border-black/10 pt-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap text-ink/90 line-clamp-[12]">
        {prompt}
      </div>
      {showTokens && <div className="mt-4 text-xs text-muted">Estimated · {tokens !== null ? `${fmt(tokens)} tokens` : '…'}</div>}
    </div>
  );
}

function UsageLine({ message }: { message: Message }) {
  const u = message.usage!;
  const src = u.source === 'api' ? 'API' : 'Schatting';
  return (
    <div className="mt-3 text-[11px] text-muted">
      {src} · in {fmt(u.input)} · uit {fmt(u.output)}
      {u.reasoning ? ` · reasoning ${fmt(u.reasoning)}` : ''}
      {u.cached ? ` · cache ${fmt(u.cached)}` : ''}
      {message.model ? ` · ${message.model}` : ''}
      {message.cost != null ? ` · ≈ $${message.cost.toFixed(4)}` : ''}
    </div>
  );
}
