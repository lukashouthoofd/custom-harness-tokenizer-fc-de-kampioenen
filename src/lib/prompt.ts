// A "prompt" is the fenced block the model is instructed to produce for other agents (```text, ```markdown or ```md).
const PROMPT_BLOCK = /```(?:text|markdown|md)[ \t]*\n([\s\S]*?)```/;

export function splitPrompt(content: string): { prose: string; prompt: string | null } {
  const m = PROMPT_BLOCK.exec(content);
  if (!m) return { prose: content, prompt: null };
  return { prose: content.replace(PROMPT_BLOCK, '').trim(), prompt: m[1].trim() };
}

/** Title shown on the prompt card: first Markdown H1, else the first non-empty line. */
export function promptTitle(prompt: string): string {
  const h1 = /^#\s+(.+)$/m.exec(prompt);
  const first = prompt.split('\n').find((l) => l.trim()) ?? 'Prompt';
  return (h1 ? h1[1] : first).replace(/^#+\s*/, '').slice(0, 60);
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export const modelLabel = (m: string) => {
  const parts = m.split('-');
  const name = parts[parts.length - 1];
  const version = m.startsWith('gpt-') ? parts[1] : '';
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}${version ? ` · ${version}` : ''}`;
};

export const effortLabel = (e: string) =>
  ({ none: 'Geen effort', low: 'Low effort', medium: 'Medium effort', high: 'High effort' } as Record<string, string>)[e] ?? e;

export const fmt = (n: number) => n.toLocaleString('nl-BE');
