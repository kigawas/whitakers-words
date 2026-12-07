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

/** A changed word Ada's Try_Slury reads, and how it explains it. */
type SlurTrial = Pick<SluryResult, "label" | "explanation"> & { readonly form: string };

/**
 * Ada's Slur procedure — bidirectional prefix assimilation.
 * Direction 1: prefix + consonant → vowel + doubled consonant
 *   "adtingo" → "attingo" (ad + t → a + tt)
 * Direction 2, only when direction 1 doesn't fit: vowel + doubled consonant
 * → prefix + consonant
 *   "ammoveo" → "admoveo" (a + mm → ad + m)
 */
function slurTrial(word: string, prefix: string): SlurTrial | undefined {
  const pl = prefix.length;
  const vowelPart = prefix.slice(0, pl - 1); // e.g., "a" for "ad", "su" for "sub"
  if (word.length < pl + 2) return undefined;

  const c = word[pl];
  if (word.startsWith(prefix) && c && !VOWELS.has(c)) {
    return {
      form: vowelPart + c + word.slice(pl),
      label: `Slur ${prefix}/${vowelPart}~`,
      explanation: `An initial '${prefix}' may be rendered by ${vowelPart}~`,
    };
  }
  if (word.startsWith(vowelPart) && word[pl - 1] === c && c && !VOWELS.has(c)) {
    return {
      form: prefix + word.slice(pl),
      label: `Slur ${vowelPart}~/${prefix}`,
      explanation: `An initial '${vowelPart}~' may be rendered by ${prefix}`,
    };
  }
  return undefined;
}

/**
 * Ada's Flip procedure — one-direction replacement at word start.
 */
function flipTrial(word: string, old: string, replacement: string): SlurTrial | undefined {
  if (word.length < old.length + 2 || !word.startsWith(old)) return undefined;
  return {
    form: replacement + word.slice(old.length),
    label: `Word mod ${old}/${replacement}`,
    explanation: `An initial '${old}' may be rendered by '${replacement}'`,
  };
}

/**
 * Ada's Flip_Flop procedure — bidirectional replacement at word start. x2 →
 * x1 is explained as x1 → x2 still (tricks.adb:917-921): comiugis is "Word
 * mod com/con", "An initial 'con' may be rendered by 'com'".
 */
function flipFlopTrial(word: string, x1: string, x2: string): SlurTrial | undefined {
  const explanation = `An initial '${x1}' may be rendered by '${x2}'`;
  const x1Trial = flipTrial(word, x1, x2);
  if (x1Trial) return x1Trial;
  const x2Trial = flipTrial(word, x2, x1);
  return x2Trial && { ...x2Trial, explanation };
}

/** The changed words Ada's Try_Slury reads, in its table's order: at most one for each trick. */
function slurTrials(word: string): SlurTrial[] {
  const ops = SLUR_TABLE[word[0] ?? ""] ?? [];
  return ops.flatMap((op) => {
    const trial =
      op.type === "slur"
        ? slurTrial(word, op.prefix)
        : op.type === "flip"
          ? flipTrial(word, op.old, op.new)
          : flipFlopTrial(word, op.x1, op.x2);
    return trial ? [trial] : [];
  });
}

/**
 * The changed words Ada's Try_Slury reads (tricks.adb:813-1061), in order.
 * Its Tword reads each with Word, then its syncope.
 */
export function slurForms(word: string): string[] {
  return slurTrials(word).map((trial) => trial.form);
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
  for (const { form, label, explanation } of slurTrials(word)) {
    // Ada's Tword: the changed word's readings and its syncope
    const results = analyzeWord(form, inflIndex, dictIndex);
    const syncope = trySyncope(form, inflIndex, dictIndex, options);
    if (results.length === 0 && !syncope) continue;
    return {
      label,
      explanation,
      results: results.length > 0 ? listSweep(results, options) : [],
      syncope,
    };
  }
  return null;
}
