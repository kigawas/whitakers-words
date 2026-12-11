// ---------------------------------------------------------------------------
// Syncope — syncopated perfect verb forms
//
// In Latin, perfect-system forms sometimes drop "v" (or "vi"/"ve"/"is")
// producing contracted forms. For example:
//   audivisti → audisti  (drop "vi")
//   amavere  → amare    (drop "av" before "ere")
//   noveris  → noris    (drop "ve")
//
// Ada treats this as a high-priority transformation: "In vast majority of
// cases, if there is a possible syncope it is the correct parse."
//
// Each rule scans the word right-to-left for a pattern, inserts the missing
// characters, and re-analyzes. Only accepted if the last reading, in Word's
// order, is a verb (V) with key=3 (perfect system); s => vis keeps any
// reading, and explains it only when the last is a perfect.
// ---------------------------------------------------------------------------

import type { DictionaryIndex } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { lastReading, listSweep, type SweepOptions } from "./list-sweep.js";
import { analyzeWord, type ParseResult } from "./word-analysis.js";

export interface SyncopeResult {
  /** The annotation line, e.g. "Syncope   r => v.r" */
  readonly label: string;
  /** The explanation line */
  readonly explanation: string;
  /** Parse results of the expanded (un-syncopated) form */
  readonly results: readonly ParseResult[];
}

interface SyncopeRule {
  /** Fragments to search for, all of one length */
  fragments: string[];
  /** Characters to insert after the fragment's first character */
  insert: string;
  /** The first position Ada scans */
  from: number;
  /** How many characters must follow the position (Ada's S'Last - n) */
  after: number;
  /** Annotation label */
  label: string;
  /** Explanation text */
  explanation: string;
  /**
   * Ada keeps this rule's readings whether or not the last is a perfect, and
   * leaves the explanation blank when it isn't (tricks.adb:131-144):
   * grassimus is gravissimus.
   */
  keepsAny?: boolean;
}

const SYNCOPE_RULES: SyncopeRule[] = [
  // Rule 1: ii → insert v → ivi (e.g., audii → audivi)
  {
    fragments: ["ii"],
    insert: "v",
    from: 0,
    after: 1,
    label: "Syncope  ii => ivi",
    explanation: "Syncopated perfect ivi can drop 'v' without contracting vowel",
  },
  // Rule 2: as/es/is/os → insert vi → avis/evis/ivis/ovis (e.g., petisti → petivisti)
  {
    fragments: ["as", "es", "is", "os"],
    insert: "vi",
    from: 0,
    after: 2,
    label: "Syncope   s => vis",
    explanation: "Syncopated perfect often drops the 'v' and contracts vowel",
    keepsAny: true,
  },
  // Rule 3: ar/er/or → insert ve → aver/ever/over (e.g., noris → noveris)
  {
    fragments: ["ar", "er", "or"],
    insert: "ve",
    from: 1,
    after: 2,
    label: "Syncope   r => v.r",
    explanation: "Syncopated perfect often drops the 'v' and contracts vowel",
  },
  // Rule 4: ier → insert v → iver (e.g., audierint → audiverint)
  {
    fragments: ["ier"],
    insert: "v",
    from: 0,
    after: 3,
    label: "Syncope  ier=>iver",
    explanation: "Syncopated perfect often drops the 'v' and contracts vowel",
  },
  // Rule 5: s or x → insert is → sis/xis (e.g., dixti → dixisti)
  {
    fragments: ["s", "x"],
    insert: "is",
    from: 0,
    after: 2,
    label: "Syncope s/x => +is",
    explanation: "Syncopated perfect sometimes drops the 'is' after 's' or 'x'",
  },
];

/**
 * Try syncope transformations on a word. Returns the first successful
 * syncope result: an expanded form whose last reading in Word's order is a
 * perfect-system verb (for s => vis, any expanded form that reads). `read`
 * gives a form's readings, by default from the dictionary; in Ada's fixes
 * pass, Word gives them by the entries its last search found.
 */
export function trySyncope(
  word: string,
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
  read: (form: string) => readonly ParseResult[] = (form) =>
    analyzeWord(form, inflIndex, dictIndex),
): SyncopeResult | null {
  for (const rule of SYNCOPE_RULES) {
    const result = tryRule(word, rule, read, options);
    if (result) return result;
  }
  return null;
}

/**
 * Each rule's expanded forms of the word, in the order Ada's Syncope reads
 * them with Word (tricks.adb:56-251): rule by rule, right to left. A rule
 * stops at the first form that reads.
 */
export function syncopeForms(word: string): string[][] {
  return SYNCOPE_RULES.map((rule) => expansions(word, rule));
}

/** The rule's expanded forms of the word, right to left. */
function expansions(word: string, rule: SyncopeRule): string[] {
  const size = rule.fragments[0]?.length ?? 0;
  const forms: string[] = [];
  for (let i = word.length - 1 - rule.after; i >= rule.from; i--) {
    if (rule.fragments.includes(word.substring(i, i + size))) {
      forms.push(word.slice(0, i + 1) + rule.insert + word.slice(i + 1));
    }
  }
  return forms;
}

function tryRule(
  word: string,
  rule: SyncopeRule,
  read: (form: string) => readonly ParseResult[],
  options: SweepOptions,
): SyncopeResult | null {
  // Ada scans right to left and stops at the first expanded form that reads
  // at all. It keeps every reading when its last one, in Word's order, is a
  // perfect (amore: amovere, the present infinitive with the perfect), and
  // otherwise tries the next rule: "trii" is not trivi, whose last reading is
  // trivium's.
  const isPerfect = (r: ParseResult | undefined) => r?.ir.qual.pofs === "V" && r.ir.key === 3;
  for (const expanded of expansions(word, rule)) {
    const results = read(expanded);
    if (results.length === 0) continue;
    const explained = isPerfect(lastReading(results));
    if (!explained && !rule.keepsAny) return null;
    return {
      label: rule.label,
      explanation: explained ? rule.explanation : "",
      results: listSweep([...results], options),
    };
  }

  return null;
}
