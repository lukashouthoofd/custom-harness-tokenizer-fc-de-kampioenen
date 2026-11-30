// Byte-pair-encoding tokenizer written from scratch.
// Algorithm: split text with a regex pre-tokenizer, then repeatedly merge the adjacent byte pair with the
// lowest rank until no mergeable pair is left. Only the vocabulary table (token bytes + rank) is loaded
// from the o200k_base data file shipped in node_modules; the encoder itself is this file.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'node_modules', 'js-tiktoken', 'dist', 'ranks', 'o200k_base.cjs');

const require = createRequire(import.meta.url);
if (!fs.existsSync(DATA_FILE)) throw new Error(`Vocabulary niet gevonden: ${DATA_FILE}. Draai npm install.`);
const vocab = require(DATA_FILE);

// Vocabulary: lines of "_ offset tok1 tok2 ..." where tok is base64 bytes and rank = offset + position.
const ranks = new Map(); // key: token bytes as latin1 string -> rank
const tokenBytes = new Map(); // rank -> Buffer
for (const line of vocab.bpe_ranks.split('\n')) {
  if (!line) continue;
  const [, offsetStr, ...tokens] = line.split(' ');
  const offset = Number.parseInt(offsetStr, 10);
  tokens.forEach((b64, i) => {
    const buf = Buffer.from(b64, 'base64');
    ranks.set(buf.toString('latin1'), offset + i);
    tokenBytes.set(offset + i, buf);
  });
}
const PATTERN = new RegExp(vocab.pat_str, 'gu');

/** Merge bytes of one pre-token into vocabulary tokens (lowest rank first). Returns [start, end, rank] triples. */
function bpe(bytes) {
  const key = (a, b) => bytes.subarray(a, b).toString('latin1');
  // parts holds piece boundaries; piece i spans parts[i]..parts[i+1]
  const parts = [];
  for (let i = 0; i <= bytes.length; i++) parts.push(i);
  while (parts.length > 2) {
    let best = Infinity;
    let at = -1;
    for (let i = 0; i < parts.length - 2; i++) {
      const r = ranks.get(key(parts[i], parts[i + 2]));
      if (r !== undefined && r < best) { best = r; at = i; }
    }
    if (at < 0) break;
    parts.splice(at + 1, 1); // merge pieces `at` and `at+1`
  }
  const out = [];
  for (let i = 0; i < parts.length - 1; i++) {
    const s = parts[i];
    const e = parts[i + 1];
    const r = ranks.get(key(s, e));
    if (r === undefined) throw new Error('Onbekend byte-segment (vocabulaire onvolledig)');
    out.push([s, e, r]);
  }
  return out;
}

/** Encode text into tokens. Each token carries its id, decoded text (may be a partial UTF-8 sequence) and raw bytes. */
export function encodeText(text) {
  const tokens = [];
  if (!text) return tokens;
  // Pre-tokenise with the regex; text the regex does not match (e.g. some whitespace) is kept as its own piece.
  const pieces = [];
  let pos = 0;
  for (const m of text.matchAll(PATTERN)) {
    if (m.index > pos) pieces.push(text.slice(pos, m.index));
    pieces.push(m[0]);
    pos = m.index + m[0].length;
  }
  if (pos < text.length) pieces.push(text.slice(pos));
  for (const p of pieces) {
    const pieceBytes = Buffer.from(p, 'utf8');
    for (const [s, e, rank] of bpe(pieceBytes)) {
      const raw = Buffer.from(pieceBytes.subarray(s, e));
      tokens.push({ id: rank, text: raw.toString('utf8'), bytes: raw.toString('hex') });
    }
  }
  return tokens;
}

export const countTokens = (text) => encodeText(text).length;

/** Decode token ids back to text (for round-trip checks). */
export function decodeIds(ids) {
  return Buffer.concat(ids.map((id) => tokenBytes.get(id) ?? Buffer.alloc(0))).toString('utf8');
}

export const VOCAB_NAME = 'o200k_base';
export const VOCAB_SIZE = ranks.size;
