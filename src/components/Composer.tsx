import { useEffect, useRef, useState } from 'react';
import { countTokens } from '../lib/api';

export function Composer({
  onSend,
  disabled,
  showTokens = true,
  placeholder = 'Welke affaire gaan we arrangeren?',
  width = 'max-w-[760px]',
}: {
  onSend: (text: string) => void;
  disabled: boolean;
  showTokens?: boolean;
  placeholder?: string;
  width?: string;
}) {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState(0);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Live token estimate (tokenizer runs on the server; it is an estimate, not a bill).
  useEffect(() => {
    if (!text.trim()) { setTokens(0); return; }
    const t = setTimeout(() => countTokens(text).then(setTokens).catch(() => setTokens(0)), 250);
    return () => clearTimeout(t);
  }, [text]);

  const submit = () => {
    const value = text.trim();
    if (!value || disabled) return;
    onSend(value);
    setText('');
    ref.current?.focus();
  };

  return (
    <div className={`mx-auto w-full ${width} rounded-2xl border border-black/10 bg-paper px-5 pb-3 pt-4 shadow-sm`}>
      <textarea
        ref={ref}
        rows={2}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
        }}
        className="max-h-48 w-full resize-none bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
      />
      <div className="mt-2 flex items-center justify-between text-xs text-muted">
        <div className="flex items-center gap-3">
          <button type="button" disabled className="cursor-not-allowed opacity-60" title="Bijlagen komen later">+ Bijlage</button>
          <span>·</span>
          <span>{showTokens && tokens ? `~${tokens} tokens` : 'Enter om te versturen'}</span>
        </div>
        <button
          type="button"
          onClick={submit}
          disabled={disabled || !text.trim()}
          aria-label="Verstuur"
          className="flex h-9 w-9 items-center justify-center rounded-lg bg-burgundy text-lg font-bold text-cream transition hover:bg-burgundy/90 disabled:opacity-40"
        >
          ↑
        </button>
      </div>
    </div>
  );
}
