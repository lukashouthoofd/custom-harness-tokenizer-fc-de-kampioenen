export type Usage = { input: number; output: number; reasoning: number; cached: number; source: 'api' | 'estimate' };

export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  model?: string;
  effort?: string;
  usage?: Usage;
  cost?: number | null;
  editedPrompt?: string;
};

export type Provider = 'openai' | 'ollama';

export type ChatSummary = {
  id: string;
  title: string;
  updatedAt: string;
  provider: Provider;
  model: string;
  effort: string;
  messageCount: number;
};

export type Chat = ChatSummary & { messages: Message[] };

export type Pref = { provider: Provider; model: string; effort: string };

export type Config = {
  model: string;
  effort: string;
  efforts: string[];
  providers: Record<Provider, { available: boolean; models: string[] }>;
  contextWindow: number;
  hasKey: boolean;
  introAvailable: boolean;
  priceIn: number | null;
  priceOut: number | null;
};

export type ContextInfo = { used: number; estimated: number; window: number };

export type UsageTotals = {
  messages: number; input: number; output: number; reasoning: number; cached: number;
  cost: number; costKnown: boolean; chats: number;
};

export type StreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'done'; message: Message; chat: ChatSummary; context: ContextInfo }
  | { type: 'error'; message: string };

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`);
  return data as T;
}

export async function countTokens(text: string): Promise<number> {
  const r = await api<{ tokens: number }>('/api/tokens', { method: 'POST', body: JSON.stringify({ text }) });
  return r.tokens;
}

/** Streams an assistant reply over SSE. Calls onEvent for each server event. */
export async function streamMessage(
  chatId: string,
  payload: Pref & { content: string },
  onEvent: (e: StreamEvent) => void,
): Promise<void> {
  const res = await fetch(`/api/chats/${chatId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok || !res.headers.get('content-type')?.includes('text/event-stream')) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let idx: number;
    while ((idx = buf.indexOf('\n\n')) >= 0) {
      const block = buf.slice(0, idx);
      buf = buf.slice(idx + 2);
      const line = block.split('\n').find((l) => l.startsWith('data:'));
      if (line) onEvent(JSON.parse(line.slice(5).trim()) as StreamEvent);
    }
  }
}
