// ---------------------------------------------------------------------------
// Slury — prefix assimilation and related transformations
//
// Ada's TRY_SLURY handles:
// 1. TC_Slur: bidirectional prefix assimilation (ad↔a~, in↔i~, ob↔o~, sub↔su~)
// 2. TC_Flip: one-direction prefix replacement
// 3. TC_Flip_Flop: bidirectional prefix replacement
//
// Ada's Pass tries it only for a word nothing else reads (WordsEngine.parseWord).
// ---------------------------------------------------------------------------

import type { DictionaryIndex } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { listSweep, type SweepOptions } from "./list-sweep.js";
import { type SyncopeResult, trySyncope } from "./syncope.js";
import { analyzeWord, type ParseResult } from "./word-analysis.js";

export interface SluryResult {
  /** Short annotation, e.g. "Slur ad/a~" */
  readonly label: string;
  /** Long annotation, e.g. "An initial 'ad' may be rendered by a~" */
  readonly explanation: string;
  /** Parse results for the transformed form */
  readonly results: readonly ParseResult[];
  /** The transformed form's syncope ("admorunt": ammorunt as ammoverunt) */
  readonly syncope: SyncopeResult | null;
}

// ---------------------------------------------------------------------------
// Slury trick table — mirrors Ada's *_Slur_Tricks tables
// ---------------------------------------------------------------------------

type SluryOp =
  | { type: "slur"; prefix: string }
  | { type: "flip"; old: string; new: string }
  | { type: "flip_flop"; x1: string; x2: string };

const VOWELS = new Set(["a", "e", "i", "o", "u"]);

// Ada's A_Slur_Tricks
const A_SLUR: SluryOp[] = [
  { type: "flip_flop", x1: "abs", x2: "aps" },
  { type: "flip_flop", x1: "acq", x2: "adq" },
  { type: "flip_flop", x1: "ante", x2: "anti" },
  { type: "flip_flop", x1: "auri", x2: "aure" },
  { type: "flip_flop", x1: "auri", x2: "auru" },
  { type: "slur", prefix: "ad" },
];

// Ada's C_Slur_Tricks
const C_SLUR: SluryOp[] = [
  { type: "flip", old: "circum", new: "circun" },
  { type: "flip_flop", x1: "con", x2: "com" },
  { type: "flip", old: "co", new: "com" },
  { type: "flip", old: "co", new: "con" },
  { type: "flip_flop", x1: "conl", x2: "coll" },
];

// Ada's I_Slur_Tricks
const I_SLUR: SluryOp[] = [
  { type: "slur", prefix: "in" },
  { type: "flip_flop", x1: "inb", x2: "imb" },
  { type: "flip_flop", x1: "inp", x2: "imp" },
];

// Ada's N_Slur_Tricks
const N_SLUR: SluryOp[] = [{ type: "flip", old: "nun", new: "non" }];

// Ada's O_Slur_Tricks
const O_SLUR: SluryOp[] = [{ type: "slur", prefix: "ob" }];

// Ada's Q_Slur_Tricks
const Q_SLUR: SluryOp[] = [{ type: "flip_flop", x1: "quadri", x2: "quadru" }];

// Ada's S_Slur_Tricks
const S_SLUR: SluryOp[] = [
  { type: "flip", old: "se", new: "ce" },
  { type: "slur", prefix: "sub" },
];

const SLUR_TABLE: Record<string, SluryOp[]> = {
  a: A_SLUR,
  c: C_SLUR,
  i: I_SLUR,
  n: N_SLUR,
  o: O_SLUR,
  q: Q_SLUR,
  s: S_SLUR,
};

// ---------------------------------------------------------------------------
// Core slury logic
// ---------------------------------------------------------------------------

/**
 * Ada's Tword: a transformed word's swept readings and its syncope, or null
 * if it has neither.
 */
type Tword = (word: string) => Pick<SluryResult, "results" | "syncope"> | null;

/**
 * Ada's Slur procedure — bidirectional prefix assimilation.
 * Direction 1: prefix + consonant → vowel + doubled consonant
 *   "adtingo" → "attingo" (ad + t → a + tt)
 * Direction 2: vowel + doubled consonant → prefix + consonant
 *   "ammoveo" → "admoveo" (a + mm → ad + m)
 */
function trySlurOp(word: string, prefix: string, tword: Tword): SluryResult | null {
  const pl = prefix.length;
  const vowelPart = prefix.slice(0, pl - 1); // e.g., "a" for "ad", "su" for "sub"

  // Direction 1: word starts with prefix + consonant → try vowel + doubled consonant
  if (word.length >= pl + 2 && word.startsWith(prefix)) {
    const c = word[pl];
    if (c && !VOWELS.has(c)) {
      const transformed = vowelPart + c + word.slice(pl);
      const read = tword(transformed);
      if (read) {
        return {
          label: `Slur ${prefix}/${vowelPart}~`,
          explanation: `An initial '${prefix}' may be rendered by ${vowelPart}~`,
          ...read,
        };
      }
    }
  }

  // Direction 2: word starts with vowel part + doubled consonant → try prefix + consonant
  if (
    word.length >= pl + 2 &&
    word.startsWith(vowelPart) &&
    word[pl - 1] === word[pl] &&
    word[pl] !== undefined &&
    !VOWELS.has(word[pl])
  ) {
    const transformed = prefix + word.slice(pl);
    const read = tword(transformed);
    if (read) {
      return {
        label: `Slur ${vowelPart}~/${prefix}`,
        explanation: `An initial '${vowelPart}~' may be rendered by ${prefix}`,
        ...read,
      };
    }
  }

  return null;
}

/**
 * Ada's Flip procedure — one-direction replacement at word start.
 */
function tryFlipOp(
  word: string,
  old: string,
  replacement: string,
  tword: Tword,
): SluryResult | null {
  if (word.length >= old.length + 2 && word.startsWith(old)) {
    const transformed = replacement + word.slice(old.length);
    const read = tword(transformed);
    if (read) {
      return {
        label: `Word mod ${old}/${replacement}`,
        explanation: `An initial '${old}' may be rendered by '${replacement}'`,
        ...read,
      };
    }
  }
  return null;
}

/**
 * Ada's Flip_Flop procedure — bidirectional replacement at word start.
 */
function tryFlipFlopOp(word: string, x1: string, x2: string, tword: Tword): SluryResult | null {
  // x1 → x2
  if (word.length >= x1.length + 2 && word.startsWith(x1)) {
    const transformed = x2 + word.slice(x1.length);
    const read = tword(transformed);
    if (read) {
      return {
        label: `Word mod ${x1}/${x2}`,
        explanation: `An initial '${x1}' may be rendered by '${x2}'`,
        ...read,
      };
    }
  }
  // x2 → x1, explained as x1 → x2 still (tricks.adb:917-921): comiugis is
  // "Word mod com/con", "An initial 'con' may be rendered by 'com'"
  if (word.length >= x2.length + 2 && word.startsWith(x2)) {
    const transformed = x1 + word.slice(x2.length);
    const read = tword(transformed);
    if (read) {
      return {
        label: `Word mod ${x2}/${x1}`,
        explanation: `An initial '${x1}' may be rendered by '${x2}'`,
        ...read,
      };
    }
  }
  return null;
}

/**
 * Try all slury transformations on a word. Returns the first match.
 * Ada only checks first-letter-specific tables.
 */
export function trySlury(
  word: string,
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): SluryResult | null {
  if (word.length < 4) return null;

  const firstChar = word[0];
  if (!firstChar) return null;
  const ops = SLUR_TABLE[firstChar];
  if (!ops) return null;

  const tword: Tword = (w) => {
    const results = analyzeWord(w, inflIndex, dictIndex);
    const syncope = trySyncope(w, inflIndex, dictIndex, options);
    if (results.length === 0 && !syncope) return null;
    return { results: results.length > 0 ? listSweep(results, options) : [], syncope };
  };
  for (const op of ops) {
    let result: SluryResult | null = null;
    switch (op.type) {
      case "slur":
        result = trySlurOp(word, op.prefix, tword);
        break;
      case "flip":
        result = tryFlipOp(word, op.old, op.new, tword);
        break;
      case "flip_flop":
        result = tryFlipFlopOp(word, op.x1, op.x2, tword);
        break;
    }
    if (result) return result;
  }

  return null;
}
