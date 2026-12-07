// ---------------------------------------------------------------------------
// The last dictionary search, which Ada's fixes pass goes by
//
// Ada's Pass reads a word without fixes, then its slur, syncope and
// enclitic, and only for a word none of those reads, again with only fixes
// (parse.adb:650-695). That pass skips the dictionary search (Do_Only_Fixes,
// word_package.adb:1326), so Prune_Stems goes by what the last search found,
// in its one global list (Pdl), whichever word that search was for: the
// word's own, or a word tried on it since (word_package.adb:1332-1374). The
// port replays those searches.
//
// Word's Qu pass (Process_Qu_Pronouns and Process_Packons,
// word_package.adb:1755-1845) searches too, before Prune_Stems, for a word
// starting qu- or cu-, after a tickon or not, or aliqu- or alicu-. In the
// fixes pass, that search is the last, and its entries read nothing there:
// qu- pronouns and packons, and what Search_Dictionaries takes on any search
// (518-552), sum's blank stem and the entries of a one-letter stem, C or Q.
// Whether it found any is left out: found is still the replayed search's.
// ---------------------------------------------------------------------------

import type { PrefixItem, TackonItem } from "../types/addons.js";
import type { InflectionRecord } from "../types/inflections.js";
import { isRegular, runsQuSearch, subtractTackon, type WordReading } from "./addons-engine.js";
import { type DictionaryIndex, type DictionaryStem, lookupStems } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { slurForms } from "./slury.js";
import { syncopeForms } from "./syncope.js";
import {
  type ParseResult,
  reduceStemList,
  runInflections,
  type StemEndingPair,
} from "./word-analysis.js";

/** What the replay needs of the engine: its indexes, its tackons, and Word. */
export interface AdaWord {
  readonly inflIndex: InflectionIndex;
  readonly dictIndex: DictionaryIndex;
  /** The tackons Word tries (Try_Tackons), in ADDONS order. */
  readonly tackons: readonly TackonItem[];
  /** -que, -ne, -ve and -est, which Enclitic tries, in ADDONS order. */
  readonly enclitics: readonly TackonItem[];
  /** The tickons, before which Word's Qu pass reads a qu- pronoun. */
  readonly tickons: readonly PrefixItem[];
  /** A word as Ada's Word reads it. */
  readWord(word: string): WordReading;
}

/** What Ada's last dictionary search before its fixes pass leaves them. */
export interface LastSearch {
  /**
   * Pdl_Index /= 0: the search found an entry. anores is last searched as its
   * syncope's anoveres, which finds nothing, though an is in the dictionary.
   */
  readonly found: boolean;
  /**
   * The word's readings by the entries the search found, which Prune_Stems
   * tries before any prefix or suffix when it found one (Reduce_Stem_List,
   * word_package.adb:1361). It matches the word's stems to them by length
   * alone, so another word's entries can read it: abses is read by absis,
   * found for its syncope's absises. A word the Qu pass searches for has
   * none: quadriiium is not read by quadriui's entries, as its fixes pass
   * searches last for qu- pronouns.
   */
  readonly readings: readonly ParseResult[];
  /**
   * A form's readings by the same entries. When they read the word, the fixes
   * pass searches nothing more, and reads the word's syncope with only fixes
   * too (parse.adb:688), so by these entries alone: destat's devistat.
   */
  readonly read: (form: string) => readonly ParseResult[];
}

/**
 * Ada's last dictionary search before its fixes pass, for a word nothing
 * reads: no slur, syncope or enclitic of it.
 */
export function lastSearch(word: string, ada: AdaWord): LastSearch {
  const pass = new Pass(ada);
  pass.word(word);
  pass.slury(word);
  pass.syncope(word);
  pass.enclitic(word);
  // The fixes pass's own Qu search finds qu- pronouns and packons (Load_Pdl,
  // word_package.adb:372-395), which match no Regular inflection
  // (Reduce_Stem_List's "<=" on a declension, inflections_package.adb:266-278).
  // It can also find sum's blank stem, which would need a Regular ending that
  // is the whole word, and none starts with q, c, a tickon or ali-; and C or
  // Q, whose N 9 8 takes only a blank ending (INFLECTS.LAT:518), so they
  // read only a one-letter word
  const read = (form: string) =>
    reduceStemList(regularPairs(form, ada.inflIndex), pass.pdl, ada.dictIndex);
  const readings = runsQuSearch(word, ada.tickons) ? [] : read(word);
  return { found: pass.pdl.length > 0, readings, read };
}

/** Ada's searches on a word, in its order, and what the last one found. */
class Pass {
  /** Ada's Pdl: the dictionary stems the last search found. */
  pdl: readonly DictionaryStem[] = [];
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
   * Prune_Stems' search (word_package.adb:1313-1330) of every stem the
   * Regular inflections leave. With no stem at all, Prune_Stems returns
   * before it searches, and the Pdl stays as it was.
   */
  #search(word: string): void {
    const pairs = regularPairs(word, this.#ada.inflIndex);
    if (pairs.length === 0) return;
    this.pdl = [...new Set(pairs.map(({ stem }) => stem))].flatMap((stem) => this.#find(stem));
  }

  /**
   * What Search_Dictionaries finds for the stem (word_package.adb:506-574):
   * the blank stem's entry, the one-letter stems of all entries, and a longer
   * stem's entries in its Regular search.
   */
  #find(stem: string): readonly DictionaryStem[] {
    const { dictIndex } = this.#ada;
    if (stem === "") return dictIndex.blankStems;
    const found = lookupStems(dictIndex, stem);
    if (stem.length === 1) return found;
    return found.filter((ds) => {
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

/**
 * The word's stem/ending pairs as Ada's Regular inflection sections give them,
 * which leave out the qu- endings, PRON 1 and 2, that only the Qu pass reads
 * (makeinfl.adb:146-150).
 */
function regularPairs(word: string, inflIndex: InflectionIndex): StemEndingPair[] {
  return runInflections(word, inflIndex).filter(({ ir }) => !isQuEnding(ir));
}

function reads({ results, uniques, addons }: WordReading): boolean {
  return results.length > 0 || uniques.length > 0 || addons.length > 0;
}

function isQuEnding({ qual }: InflectionRecord): boolean {
  return qual.pofs === "PRON" && (qual.pron.decl.which === 1 || qual.pron.decl.which === 2);
}
