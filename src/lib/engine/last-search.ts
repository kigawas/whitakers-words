// ---------------------------------------------------------------------------
// The last dictionary search, which Ada's fixes pass goes by
//
// Ada's Pass reads a word without fixes, then its slur, syncope and
// enclitic, and only for a word none of those reads, again with only fixes
// (parse.adb:650-695). That pass skips the dictionary search (Do_Only_Fixes,
// word_package.adb:1326), so Prune_Stems decides whether to try a prefix or
// the suffixes first (word_package.adb:1332-1374) by what the last search
// found, in its one global list, whichever word that search was for: the
// word's own, or a word tried on it since. The port replays those searches.
//
// It leaves out the searches of Word's Qu pass (Process_Qu_Pronouns and
// Process_Packons, word_package.adb:1755-1845), which a qu- or cu- word runs
// last, in the fixes pass itself.
// ---------------------------------------------------------------------------

import type { TackonItem } from "../types/addons.js";
import type { InflectionRecord } from "../types/inflections.js";
import { isRegular, subtractTackon, type WordReading } from "./addons-engine.js";
import { type DictionaryIndex, lookupStems } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { slurForms } from "./slury.js";
import { syncopeForms } from "./syncope.js";
import { runInflections } from "./word-analysis.js";

/** What the replay needs of the engine: its indexes, its tackons, and Word. */
export interface AdaWord {
  readonly inflIndex: InflectionIndex;
  readonly dictIndex: DictionaryIndex;
  /** The tackons Word tries (Try_Tackons), in ADDONS order. */
  readonly tackons: readonly TackonItem[];
  /** -que, -ne, -ve and -est, which Enclitic tries, in ADDONS order. */
  readonly enclitics: readonly TackonItem[];
  /** A word as Ada's Word reads it. */
  readWord(word: string): WordReading;
}

/**
 * Whether Ada's last dictionary search before its fixes pass found an entry
 * (Pdl_Index /= 0), for a word nothing reads: no slur, syncope or enclitic
 * of it. anores is last searched as its syncope's anoveres, which finds
 * nothing, though an is in the dictionary.
 */
export function lastSearchFinds(word: string, ada: AdaWord): boolean {
  const pass = new Pass(ada);
  pass.word(word);
  pass.slury(word);
  pass.syncope(word);
  pass.enclitic(word);
  return pass.found;
}

/** Ada's searches on a word, in its order, and what the last one found. */
class Pass {
  /** Pdl_Index /= 0: the last search found an entry. */
  found = false;
  readonly #ada: AdaWord;
  readonly #readings = new Map<string, WordReading>();

  constructor(ada: AdaWord) {
    this.#ada = ada;
  }

  /**
   * Word (word_package.adb:1748-1864): Prune_Stems' search, then for a word
   * nothing else reads, Try_Tackons, which reads each tackon's base with
   * Word, up to the first that reads.
   */
  word(word: string): void {
    this.#search(word);
    const { results, uniques, addons } = this.#read(word);
    const hits = addons.flatMap((a) =>
      a.type === "tackon" && this.#ada.tackons.includes(a.addon) ? [a.addon] : [],
    );
    if (results.length > 0 || uniques.length > 0 || addons.length > hits.length) return;
    for (const tackon of this.#ada.tackons) {
      const base = subtractTackon(word, tackon.word.toLowerCase());
      if (base === undefined) continue;
      this.word(base);
      if (hits.includes(tackon)) return;
    }
  }

  /** Try_Slury (tricks.adb:813-1061): Tword reads each changed word with Word, then its syncope. */
  slury(word: string): void {
    for (const form of slurForms(word)) {
      this.word(form);
      this.syncope(form);
    }
  }

  /** Syncope (tricks.adb:56-251): each rule's forms, read with Word up to the first that reads. */
  syncope(word: string): void {
    for (const forms of syncopeForms(word)) {
      for (const form of forms) {
        this.word(form);
        if (reads(this.#read(form))) break;
      }
    }
  }

  /**
   * Enclitic (parse.adb:524-602), for the first enclitic the word ends in:
   * Word on the rest, and its slur when that reads nothing, then the word's
   * syncope again. It then reads the word with only fixes, which searches
   * nothing but the Qu pass.
   */
  enclitic(word: string): void {
    for (const enclitic of this.#ada.enclitics) {
      const less = subtractTackon(word, enclitic.word.toLowerCase());
      if (less === undefined) continue;
      this.word(less);
      if (!reads(this.#read(less))) this.slury(less);
      this.syncope(word);
      return;
    }
  }

  /**
   * Prune_Stems' search (word_package.adb:1313-1330) of every stem
   * Run_Inflections leaves. Its inflection sections leave out the qu-
   * endings, PRON 1 and 2, which only the Qu pass reads (makeinfl.adb:146-150).
   * With no stem at all, Prune_Stems returns before it searches.
   */
  #search(word: string): void {
    const pairs = runInflections(word, this.#ada.inflIndex).filter(({ ir }) => !isQuEnding(ir));
    if (pairs.length === 0) return;
    this.found = pairs.some(({ stem }) => this.#finds(stem));
  }

  /**
   * Whether Search_Dictionaries finds the stem (word_package.adb:506-574):
   * the blank stem always, a one-letter stem among the one-letter stems of
   * all entries, and a longer one among the entries of its Regular search.
   */
  #finds(stem: string): boolean {
    const { dictIndex } = this.#ada;
    if (stem === "") return dictIndex.blankStems.length > 0;
    const found = lookupStems(dictIndex, stem);
    if (stem.length === 1) return found.length > 0;
    return found.some((ds) => {
      const entry = dictIndex.entries[ds.entryIndex];
      return entry !== undefined && isRegular(entry.part);
    });
  }

  #read(word: string): WordReading {
    let reading = this.#readings.get(word);
    if (reading === undefined) {
      reading = this.#ada.readWord(word);
      this.#readings.set(word, reading);
    }
    return reading;
  }
}

function reads({ results, uniques, addons }: WordReading): boolean {
  return results.length > 0 || uniques.length > 0 || addons.length > 0;
}

function isQuEnding({ qual }: InflectionRecord): boolean {
  return qual.pofs === "PRON" && (qual.pron.decl.which === 1 || qual.pron.decl.which === 2);
}
