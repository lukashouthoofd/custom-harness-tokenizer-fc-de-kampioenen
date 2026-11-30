// Tests for the from-scratch BPE encoder. Reference: the js-tiktoken library (dev-only check).
// Run: node --test server/tokenizer.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { getEncoding } from 'js-tiktoken';
import { encodeText, decodeIds, countTokens, VOCAB_SIZE } from './tokenizer.mjs';

const reference = getEncoding('o200k_base');
const SAMPLES = [
  'Mijn gedacht! Bonzour tout le monde!',
  'Awel copain, ik zal eens een promptement opstellen voor mijn technisch directeur. Voor zijne prijs mag hij werken, hé.',
  'Une affaire professionnelle avec du rendement, c\'est pas compliqué.',
  'Emoji 🥓🧠 and CJK 你好世界 and Cyrillic привет',
  'function f(x) {\n  return x * 2; // comment\n}\n',
  'Numbers: 1234567890 and 3.14159, ratios 99%',
  '  leading and   multiple   spaces\n\n\nnewlines\t\ttabs',
  "It's don't we'll I'm",
  'Ärger, Groß, naïve café — façade',
];

test('vocabulary is loaded', () => {
  assert.equal(VOCAB_SIZE, 199998, `expected the o200k_base vocabulary size, got ${VOCAB_SIZE}`);
});

for (const text of SAMPLES) {
  test(`matches reference encoding: ${text.slice(0, 40)}`, () => {
    const ours = encodeText(text).map((t) => t.id);
    const theirs = reference.encode(text);
    assert.deepEqual(ours, theirs);
  });

  test(`round-trips bytes: ${text.slice(0, 40)}`, () => {
    const ids = encodeText(text).map((t) => t.id);
    assert.equal(decodeIds(ids), text);
  });
}

test('empty string has zero tokens', () => {
  assert.equal(countTokens(''), 0);
  assert.deepEqual(encodeText(''), []);
});

test('per-token text joins back to the input', () => {
  const text = SAMPLES[1];
  const joined = encodeText(text).map((t) => t.text).join('');
  assert.equal(joined, text);
});
