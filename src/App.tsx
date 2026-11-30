import { useCallback, useEffect, useState } from 'react';
import { api, streamMessage, type Chat, type ChatSummary, type Config, type ContextInfo, type Pref } from './lib/api';
import { effortLabel, fmt, modelLabel } from './lib/prompt';
import { Sidebar, type View } from './components/Sidebar';
import { IntroVideo } from './components/IntroVideo';
import { Welcome } from './components/Welcome';
import { ChatView } from './components/ChatView';
import { PromptEditor } from './components/PromptEditor';
import { BooksView, OfficeView, StaffView } from './components/Views';
import { ApiKeyDialog } from './components/ApiKeyDialog';
import { TokenPanel } from './components/TokenPanel';
import { ProviderChoice } from './components/ProviderChoice';

const INTRO_KEY = 'balthazar-intro-seen';
const TOKENS_KEY = 'balthazar-show-tokens';
const CHOICE_KEY = 'balthazar-provider-choice';
const PROVIDER_LABEL: Record<Pref['provider'], string> = { openai: 'OpenAI (cloud)', ollama: 'Lokaal · Ollama' };
const TITLES: Partial<Record<View, string>> = {
  welcome: 'Nieuwe affaire', editor: 'Promptement · Editor', books: 'De boekhouding',
  staff: 'Mijn personeel', office: 'Directiekantoor',
};

export default function App() {
  const [config, setConfig] = useState<Config | null>(null);
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [active, setActive] = useState<Chat | null>(null);
  const [view, setView] = useState<View>(() => {
    if (!sessionStorage.getItem(INTRO_KEY)) return 'intro';
    return localStorage.getItem(CHOICE_KEY) ? 'welcome' : 'choose';
  });
  const [pref, setPref] = useState<Pref>({ provider: 'openai', model: '', effort: '' });
  const [context, setContext] = useState<ContextInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [editorMsg, setEditorMsg] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [showTokens, setShowTokens] = useState(() => localStorage.getItem(TOKENS_KEY) !== 'off');
  const [tokenPanel, setTokenPanel] = useState(false);
  const toggleTokens = () => {
    setShowTokens((v) => {
      localStorage.setItem(TOKENS_KEY, v ? 'off' : 'on');
      return !v;
    });
  };

  const refreshChats = useCallback(async () => {
    const r = await api<{ chats: ChatSummary[] }>('/api/chats');
    setChats(r.chats);
  }, []);

  useEffect(() => {
    api<Config>('/api/config')
      .then((c) => { setConfig(c); setPref({ provider: 'openai', model: c.model, effort: c.effort }); })
      .catch((e) => setError((e as Error).message));
    refreshChats().catch(() => undefined);
  }, [refreshChats]);

  // No intro video on this machine: go straight to the welcome screen.
  useEffect(() => {
    if (view === 'intro' && config && !config.introAvailable) endIntro();
  }, [view, config]); // eslint-disable-line react-hooks/exhaustive-deps

  const endIntro = () => {
    sessionStorage.setItem(INTRO_KEY, '1');
    setView(localStorage.getItem(CHOICE_KEY) ? 'welcome' : 'choose');
  };

  const chooseProvider = (p: Pref) => {
    localStorage.setItem(CHOICE_KEY, p.provider);
    setPref(p);
    setView('welcome');
  };

  const loadChat = async (id: string) => {
    const r = await api<{ chat: Chat }>(`/api/chats/${id}`);
    setActive(r.chat);
    setPref({ provider: r.chat.provider, model: r.chat.model, effort: r.chat.effort });
    return r.chat;
  };

  const openChat = async (id: string) => {
    setError(null);
    setContext(null);
    await loadChat(id);
    setView('chat');
    setDrawer(false);
  };

  const newChat = () => {
    setActive(null);
    setContext(null);
    setError(null);
    setView('welcome');
    setDrawer(false);
  };

  const deleteChat = async (id: string) => {
    if (!window.confirm('Deze affaire definitief verwijderen?')) return;
    await api(`/api/chats/${id}`, { method: 'DELETE' });
    if (active?.id === id) newChat();
    refreshChats();
  };

  const changePref = async (next: Pref) => {
    setPref(next);
    if (active) {
      const r = await api<{ chat: ChatSummary }>(`/api/chats/${active.id}`, { method: 'PATCH', body: JSON.stringify(next) });
      setActive({ ...active, ...r.chat, messages: active.messages });
    }
  };

  const send = async (text: string) => {
    if (busy || !pref.model) return;
    // Check before creating a chat, so a message that cannot be sent leaves no empty affaire behind.
    if (pref.provider === 'openai' && !config?.hasKey) {
      setError('Voeg eerst je OpenAI-sleutel toe (linksonder), of kies een lokaal Qwen-model.');
      setShowKey(true);
      return;
    }
    if (pref.provider === 'ollama' && !config?.providers.ollama.available) {
      setError('Ollama draait niet. Start Ollama en probeer opnieuw.');
      return;
    }
    setError(null);
    setBusy(true);
    setView('chat');
    try {
      let chatId = active?.id;
      if (!chatId) {
        const r = await api<{ chat: Chat }>('/api/chats', { method: 'POST', body: JSON.stringify(pref) });
        chatId = r.chat.id;
      }
      const now = new Date().toISOString();
      const base: Chat = active?.id === chatId ? active : { ...(await api<{ chat: Chat }>(`/api/chats/${chatId}`)).chat };
      setActive({
        ...base,
        messages: [
          ...base.messages,
          { id: 'tmp-user', role: 'user', content: text, createdAt: now },
          { id: 'tmp-bot', role: 'assistant', content: '', createdAt: now },
        ],
      });
      await streamMessage(chatId, { content: text, ...pref }, (ev) => {
        if (ev.type === 'delta') {
          setActive((c) => (c ? { ...c, messages: c.messages.map((m) => (m.id === 'tmp-bot' ? { ...m, content: m.content + ev.text } : m)) } : c));
        } else if (ev.type === 'done') {
          setContext(ev.context);
        } else {
          setError(ev.message);
        }
      });
      await loadChat(chatId);
    } catch (e) {
      setError((e as Error).message);
      if (active?.id) await loadChat(active.id).catch(() => undefined);
    } finally {
      setBusy(false);
      refreshChats().catch(() => undefined);
    }
  };

  const openEditor = (messageId: string) => { setEditorMsg(messageId); setView('editor'); setDrawer(false); };

  if (view === 'choose') {
    if (!config) return <div className="flex h-full items-center justify-center text-muted">Laden…</div>;
    return <ProviderChoice config={config} onChoose={chooseProvider} />;
  }

  if (view === 'intro') {
    if (!config) return <div className="flex h-full items-center justify-center bg-[#171614] text-gold">Laden…</div>;
    if (!config.introAvailable) return null;
    return <IntroVideo onDone={endIntro} />;
  }

  const title = view === 'chat' ? (active?.title ?? 'Nieuwe affaire') : (TITLES[view] ?? '');
  const ctxPct = context ? Math.min(100, (context.used / context.window) * 100) : null;

  return (
    <div className="flex h-full">
      {drawer && <div className="fixed inset-0 z-20 bg-black/40 md:hidden" onClick={() => setDrawer(false)} />}
      <Sidebar
        chats={chats}
        activeId={active?.id ?? null}
        view={view}
        hasKey={Boolean(config?.hasKey)}
        onNew={newChat}
        onOpen={openChat}
        onDelete={deleteChat}
        onNav={(v) => { setView(v); setDrawer(false); }}
        onKey={() => setShowKey(true)}
        className={`${drawer ? 'fixed inset-y-0 left-0 z-30 flex' : 'hidden'} md:flex`}
      />

      {showKey && (
        <ApiKeyDialog
          hasKey={Boolean(config?.hasKey)}
          onClose={() => setShowKey(false)}
          onChanged={(hasKey) => setConfig((c) => (c ? { ...c, hasKey } : c))}
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[74px] shrink-0 items-center justify-between gap-4 border-b border-black/10 px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="rounded-md px-2 py-1 text-sm text-muted md:hidden" onClick={() => setDrawer((d) => !d)}>Menu</button>
            <h2 className="truncate text-lg font-medium md:text-[17px]">{title}</h2>
          </div>
          {config && (view === 'chat' || view === 'welcome' || view === 'editor') && (
            <div className="flex shrink-0 items-center gap-3 text-sm text-muted">
              <button
                type="button"
                onClick={() => setTokenPanel(true)}
                title="Open het tokenizer-paneel"
                className="rounded-md border border-black/15 px-2 py-1 text-xs hover:border-burgundy hover:text-ink"
              >
                Tokenizer ›
              </button>
              {showTokens && ctxPct !== null && context && (
                <span className="hidden items-center gap-2 lg:flex" title="Context window: geschat gebruik t.o.v. ingesteld venster">
                  <span className="relative h-1.5 w-24 overflow-hidden rounded-full bg-black/10">
                    <span className="absolute inset-y-0 left-0 bg-burgundy" style={{ width: `${Math.max(ctxPct, 0.5)}%` }} />
                  </span>
                  <span>{ctxPct < 1 ? ctxPct.toFixed(2) : ctxPct.toFixed(1)}% · {fmt(context.used)} tokens</span>
                </span>
              )}
              <select
                aria-label="Model"
                value={`${pref.provider}|${pref.model}`}
                onChange={(e) => {
                  const [provider, ...rest] = e.target.value.split('|');
                  changePref({ provider: provider as Pref['provider'], model: rest.join('|'), effort: pref.effort });
                }}
                className="max-w-[220px] rounded-md bg-transparent px-1 py-1 outline-none hover:text-ink"
              >
                {(Object.keys(config.providers) as Pref['provider'][]).map((prov) => (
                  <optgroup key={prov} label={PROVIDER_LABEL[prov]}>
                    {config.providers[prov].models.map((m) => (
                      <option key={`${prov}|${m}`} value={`${prov}|${m}`}>{prov === 'openai' ? modelLabel(m) : m}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <span>/</span>
              <select
                aria-label="Reasoning effort"
                value={pref.effort}
                disabled={pref.provider === 'ollama'}
                title={pref.provider === 'ollama' ? 'Reasoning effort geldt enkel voor OpenAI' : undefined}
                onChange={(e) => changePref({ ...pref, effort: e.target.value })}
                className="rounded-md bg-transparent px-1 py-1 outline-none hover:text-ink disabled:opacity-50"
              >
                {config.efforts.map((e) => <option key={e} value={e}>{effortLabel(e)}</option>)}
              </select>
            </div>
          )}
        </header>

        {error && (
          <div className="flex items-start justify-between gap-4 border-b border-red-300 bg-red-50 px-6 py-2 text-sm text-red-800">
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} className="shrink-0">×</button>
          </div>
        )}

        <main className="min-h-0 flex-1">
          {view === 'welcome' && <Welcome onSend={send} busy={busy} />}
          {view === 'chat' && <ChatView chat={active} busy={busy} showTokens={showTokens} onSend={send} onOpenEditor={openEditor} />}
          {view === 'editor' && (
            <PromptEditor
              chat={active}
              messageId={editorMsg}
              onBack={() => setView('chat')}
              onSaved={(c) => setActive(c)}
            />
          )}
          {view === 'books' && <BooksView />}
          {view === 'staff' && <StaffView />}
          {view === 'office' && <OfficeView config={config} />}
        </main>
      </div>

      <TokenPanel
        open={tokenPanel}
        onClose={() => setTokenPanel(false)}
        showTokens={showTokens}
        onToggle={toggleTokens}
        context={context}
        chat={active}
      />
    </div>
  );
}
