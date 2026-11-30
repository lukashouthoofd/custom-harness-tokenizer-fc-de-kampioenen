# Custom harness + tokenizer (FC De Kampioenen / Balthazar)

A small local chat harness for LLMs: streaming chat, persistent history, a prompt editor,
token accounting, and a tokenizer written from scratch.

Made to test Haiku for SWE tasks, while I was bored watching my agent work on a real project.

**Unofficial parody.** Balthazar is a parody persona inspired by a fictional character from
F.C. De Kampioenen. This project is not affiliated with, endorsed by, or connected to the
television series or its producers. No series footage is included.

## What is in here

- **Harness** (`server/index.mjs`): plain Node, no framework. Streams from the OpenAI Responses API
  or from a local Ollama server (e.g. Qwen). Keeps the API key on the server side. Persists chats to
  `data/` (gitignored).
- **Tokenizer** (`server/tokenizer.mjs`): a byte-pair-encoding tokenizer written from scratch
  (regex pre-tokenizer, lowest-rank merge loop). Only the o200k_base vocabulary table is read from
  the `js-tiktoken` package; the encoder is our own code. `server/tokenizer.test.mjs` checks it
  token-for-token against the reference `js-tiktoken` encoder.
- **Persona** (`server/prompts/SOUL.md`): the system prompt. Flemish conversation, professional English
  for generated agent prompts, and an honesty rule: if someone sincerely asks, it says it is an AI.
- **UI** (`src/`): Vite, React, TypeScript, Tailwind. Provider choice after the intro, chat with
  Markdown, prompt cards with copy/export, a prompt editor, and a tokenizer panel with token-by-token view.

## Run it

Requirements: Node.js LTS. Optional: Ollama with a model such as `qwen2.5:7b`, and an OpenAI API key.

```powershell
Copy-Item .env.example .env   # then edit .env if you want
npm install
npm run build
npm start                     # http://localhost:8787
```

Or on Windows, double-click `Start-Balthazar.bat`.

The OpenAI key can also be pasted in the app sidebar; it is stored in `data/settings.json` and never sent back to the browser.

## Tests

```powershell
node --test server/tokenizer.test.mjs
```

21 tests: vocabulary size, token-for-token match with the reference encoder on Dutch, French,
emoji, CJK, code and whitespace samples, byte round-trip, and empty input.

## Known limits

- Token counts are estimates (o200k_base). Provider usage from the API is shown separately when available.
- The model names in the UI come from a local cache and are only verified when a real call succeeds.
- The local model does not always follow the persona or the Flemish instruction as well as the cloud model.

## License

MIT. See `LICENSE`.
