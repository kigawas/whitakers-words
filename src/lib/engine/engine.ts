import { formatWordAnalysis } from "../formatter/text-output.js";
import { parseAddonsFile } from "../parsers/addons.js";
import { parseDictFile } from "../parsers/dictline.js";
import { parseInflectsFile } from "../parsers/inflects.js";
import type { UniqueEntry } from "../parsers/uniques.js";
import { parseUniquesFile } from "../parsers/uniques.js";
import type { AddonsData } from "../types/addons.js";
import type { DictionaryEntry } from "../types/dictionary.js";
import type { InflectionRecord } from "../types/inflections.js";
import {
  type AddonResult,
  isEnclitic,
  quPackons,
  tryFixes,
  tryTackons,
  tryTickons,
  type WordAddon,
  type WordReading,
} from "./addons-engine.js";
import { type CompoundResult, tryCompound } from "./compounds.js";
import { buildDictionaryIndex, type DictionaryIndex } from "./dictionary-index.js";
import {
  buildEnglishIndex,
  type EnglishIndex,
  type EnglishSearchResult,
  searchEnglish,
} from "./english-search.js";
import { fixAdverb } from "./fix-adverb.js";
import { buildInflectionIndex, type InflectionIndex } from "./inflection-index.js";
import { type AdaWord, lastSearch } from "./last-search.js";
import { type EntryOrder, listSweep, type SweepOptions } from "./list-sweep.js";
import { parseRomanNumeral } from "./roman-numerals.js";
import { type SluryResult, trySlury } from "./slury.js";
import { type SyncopeResult, trySyncope } from "./syncope.js";
import { applyTricks, trickAnnotation } from "./tricks.js";
import { type TwoWordResult, tryTwoWords } from "./two-words.js";
import { analyzeWord, type ParseResult } from "./word-analysis.js";

// ---------------------------------------------------------------------------
// WordsEngine — top-level API
// ---------------------------------------------------------------------------

export interface WordsEngineData {
  readonly dictline: string;
  readonly inflects: string;
  readonly addons: string;
  readonly uniques: string;
}

export interface RomanNumeralResult {
  readonly value: number;
}

export interface WordAnalysis {
  readonly word: string;
  readonly results: readonly ParseResult[];
  readonly uniqueResults: readonly UniqueEntry[];
  /**
   * Prefix, suffix, tackon and packon readings, then the adverbs Ada reads
   * from adjectives (fixAdverb). Adverbs that share Ada's one caption carry
   * it on the first only; the others' `mean` is "" (improse).
   */
  readonly addonResults: readonly AddonResult[];
  readonly trickAnnotations: readonly string[];
  readonly trickResults: readonly ParseResult[];
  /** The trick's word's syncope ("elissae": elisse as elisisse) */
  readonly trickSyncope: SyncopeResult | null;
  /**
   * The slur's reading. Its syncope's explanation is the one Ada prints
   * there, the word's own syncope's, which is "" when that reads nothing
   * (serasti).
   */
  readonly sluryResult: SluryResult | null;
  /** The word's syncope. s => vis keeps a non-perfect, explained "" (grassimus). */
  readonly syncopeResult: SyncopeResult | null;
  readonly twoWordResult: TwoWordResult | null;
  readonly romanNumeralResult: RomanNumeralResult | null;
  readonly compoundResults: readonly CompoundResult[];
  /** The engine's entryOrder, which the formatter keeps when it sorts readings together. */
  readonly entryOrder: EntryOrder;
}

export type { CompoundResult } from "./compounds.js";

export class WordsEngine {
  readonly #dictEntries: readonly DictionaryEntry[];
  readonly #inflRecords: readonly InflectionRecord[];
  readonly #dictIndex: DictionaryIndex;
  readonly #inflIndex: InflectionIndex;
  readonly #addons: AddonsData;
  readonly #uniques: readonly UniqueEntry[];
  readonly #uniquesByFirstChar: ReadonlyMap<string, readonly UniqueEntry[]>;
  readonly #englishIndex: EnglishIndex;
  // Pre-computed combined addon arrays (avoid re-spreading on every parseWord call)
  readonly #enclitics: AddonsData["tackons"];
  readonly #que: AddonsData["tackons"];
  readonly #wordTackons: AddonsData["tackons"];
  readonly #allPackons: AddonsData["packons"];
  readonly #allPrefixes: AddonsData["prefixes"];
  readonly #tickons: AddonsData["tickons"];
  readonly #suffixes: AddonsData["suffixes"];
  /** What the replay of Ada's searches needs (lastSearch). */
  readonly #adaWord: AdaWord;

  /**
   * Ada's Trim_Output: drop archaic and uncommon inflections when the same set
   * of readings also has a common one. On by default, as in Ada.
   */
  trimOutput = true;

  /**
   * The order of a word's entries: "dictionary", Ada's, by dictionary line
   * (the default), or "frequency", the most common entry first. In
   * "frequency" order, a word's prefix, suffix and tackon blocks also go most
   * common first; Ada prints them in the order it finds them.
   */
  entryOrder: EntryOrder = "dictionary";

  /** The options every list sweep of a word takes. */
  #sweepOptions(): SweepOptions {
    return { trim: this.trimOutput, order: this.entryOrder };
  }

  private constructor(
    dictEntries: readonly DictionaryEntry[],
    inflRecords: readonly InflectionRecord[],
    dictIndex: DictionaryIndex,
    inflIndex: InflectionIndex,
    addons: AddonsData,
    uniques: readonly UniqueEntry[],
    englishIndex: EnglishIndex,
  ) {
    this.#dictEntries = dictEntries;
    this.#inflRecords = inflRecords;
    this.#dictIndex = dictIndex;
    this.#inflIndex = inflIndex;
    this.#addons = addons;
    this.#uniques = uniques;
    this.#uniquesByFirstChar = buildUniquesIndex(uniques);
    this.#englishIndex = englishIndex;
    this.#enclitics = addons.tackons.filter(isEnclitic);
    this.#que = addons.tackons.filter((t) => t.word === "que");
    this.#wordTackons = addons.tackons.filter((t) => !isEnclitic(t));
    this.#allPackons = addons.packons;
    this.#allPrefixes = addons.prefixes;
    this.#tickons = addons.tickons;
    this.#suffixes = addons.suffixes;
    this.#adaWord = {
      inflIndex,
      dictIndex,
      tackons: this.#wordTackons,
      enclitics: this.#enclitics,
      tickons: this.#tickons,
      readWord: (word) => this.#readWord(word),
    };
  }

  /**
   * Create a new WordsEngine from raw data file contents.
   * The consumer provides the file contents (loaded via fs, fetch, etc.).
   */
  static create(data: WordsEngineData): WordsEngine {
    const dictEntries = parseDictFile(data.dictline);
    const inflRecords = parseInflectsFile(data.inflects);
    const addons = parseAddonsFile(data.addons);
    const uniques = parseUniquesFile(data.uniques);

    // Synthesize a base "sum/esse" entry if not already present.
    // DICTLINE.GEN has compound V 5 1 entries (absum, adsum, possum) but no
    // standalone "sum". Ada generates this at compile time via its STEMFILE.
    addSumEntry(dictEntries);

    const dictIndex = buildDictionaryIndex(dictEntries);
    const inflIndex = buildInflectionIndex(inflRecords);
    const englishIndex = buildEnglishIndex(dictEntries);

    return new WordsEngine(
      dictEntries,
      inflRecords,
      dictIndex,
      inflIndex,
      addons,
      uniques,
      englishIndex,
    );
  }

  /** Analyze a single Latin word, returning all possible parses.
   *  If nextWord is provided, also checks for compound verb forms (PPL + sum/esse).
   */
  parseWord(word: string, nextWord = ""): WordAnalysis {
    const lowerWord = word.toLowerCase();

    // 1. The word as Ada's Word reads it: uniques, dictionary readings, its
    // tickon ("siquis" = si + quis) or packons ("quidam" = qui + dam), and
    // only if none of those parse, the tackons other than the enclitics
    // ("huiusmodi" = huius + modi).
    const reading = this.#readWord(lowerWord);
    const uniqueResults = reading.uniques;

    // 2. Filter, trim, deduplicate and rank.
    const sweep = this.#sweepOptions();
    let results = listSweep([...reading.results], sweep);

    // 3. Roman numerals, which Ada reads alongside Word.
    let romanNumeralResult: RomanNumeralResult | null = null;
    const romanValue = parseRomanNumeral(word.toUpperCase());
    if (romanValue !== null) {
      romanNumeralResult = { value: romanValue };
    }

    // 4. Slury (prefix assimilation), as Ada's Pass tries it: only for a word
    // nothing above reads ("inpure" as impure, but not "admoverunt" as
    // ammoverunt). Then syncope, unless a form of sum reads the word ("esse"
    // is not evisse).
    const readParsed =
      reading.results.length > 0 ||
      reading.uniques.length > 0 ||
      reading.addons.length > 0 ||
      romanNumeralResult !== null;
    const slur = readParsed ? null : trySlury(lowerWord, this.#inflIndex, this.#dictIndex, sweep);
    const isSum = ({ ir: { qual } }: ParseResult) =>
      qual.pofs === "V" && qual.verb.con.which === 5 && qual.verb.con.var === 1;
    const sumReads = [...reading.results, ...(slur?.results ?? [])].some(isSum);
    let syncopeResult = sumReads
      ? null
      : trySyncope(lowerWord, this.#inflIndex, this.#dictIndex, sweep);
    // Syncope resets the one explanation (Xp.Yyy_Meaning, tricks.adb:78), and
    // Pass runs the word's own after the slur's (parse.adb:658-672), so a
    // slur's syncope shows the word's own explanation, blank when that reads
    // nothing (serasti).
    const sluryResult =
      slur?.syncope && !sumReads
        ? { ...slur, syncope: { ...slur.syncope, explanation: syncopeResult?.explanation ?? "" } }
        : slur;

    // 5. The enclitics, as Ada's Enclitic tries them after Word: a word that
    // already parses still gets -que, but not -ne, -ve or -est. "atque" is
    // also at + -que, "quibusque" both "each" (packon) and "and" (tackon).
    // Ada tries tackons BEFORE tricks, and a slur's reading stops both, as
    // well as the prefixes and suffixes ("inpure" is not in + pure). So does
    // the word's syncope, which Pass reads before them (parse.adb:672-684):
    // "noris" is noveris, not nor- + -is. And so does a Roman numeral, which
    // Pass reads first (parse.adb:655): "vii" is 7, not bii by v/b.
    // Ada counts readings before List_Sweep drops any (Pa_Last = 0): "respic"
    // reads respicio's imperative, which the sweep drops, so it is not
    // re- + spic, and "sequae"'s trick reads seque, so it isn't Two words.
    const addonResults: AddonResult[] = [...reading.addons];
    // The readings Ada's fixes pass gives by its last search's entries (6.)
    let lastSearchReadings: readonly ParseResult[] = [];
    const noResults = (trickRead = trickAnnotations.length > 0) =>
      !trickRead &&
      reading.results.length === 0 &&
      lastSearchReadings.length === 0 &&
      uniqueResults.length === 0 &&
      addonResults.length === 0 &&
      sluryResult === null &&
      syncopeResult === null &&
      romanNumeralResult === null;

    const parsed = readParsed || sluryResult !== null;
    addonResults.push(
      ...tryTackons(
        lowerWord,
        parsed ? this.#que : this.#enclitics,
        (w) => this.#readWord(w),
        sweep,
        () => this.#readWord(lowerWord, true),
      ),
    );

    let trickAnnotations: string[] = [];
    let trickResults: ParseResult[] = [];
    let trickSyncope: SyncopeResult | null = null;
    // Ada's Try_Tricks returns after any trick that reads but a doubled
    // consonant, which returns only from Double_Consonants, so Two words
    // still runs after it (tricks.adb:757-768): promiset, atuis.
    let trickStopsTwoWords = false;

    // 6. The prefixes and suffixes, as Ada's Prune_Stems tries them, by what
    // Ada's last dictionary search found. That search is the word's own
    // (auria), or a word tried on it since (anores' syncope, anoveres). If it
    // found nothing, a prefix first. If it found an entry, the word is first
    // read by that search's entries, which can be another word's: abses is
    // read by absis, found for its syncope's absises. Those readings count
    // before the sweep, so conecta, whose readings it drops, is UNKNOWN. Pass
    // then reads the word's syncope by the same entries (parse.adb:688):
    // destat's devistat. Only if they read nothing, the suffixes come, and
    // then the prefixes.
    if (noResults()) {
      const last = lastSearch(lowerWord, this.#adaWord);
      if (last.readings.length > 0) {
        lastSearchReadings = last.readings;
        results = listSweep([...last.readings], sweep);
        syncopeResult = trySyncope(lowerWord, this.#inflIndex, this.#dictIndex, sweep, last.read);
      } else {
        addonResults.push(
          ...tryFixes(
            lowerWord,
            this.#allPrefixes,
            this.#suffixes,
            this.#inflIndex,
            this.#dictIndex,
            last.found,
            sweep,
          ),
        );
      }
    }

    // 7. If no results, try tricks (spelling variations). Ada tries them
    // after Pass, whose fixes read the prefixes and suffixes (parse.adb:684,
    // 896): "lethalis" is lethum + -al, not letalis by h/. Ada's Tword
    // (tricks.adb:268) reads each changed word and then its syncope, and the
    // first trick that reads either way wins.
    if (noResults()) {
      const trickWords = applyTricks(lowerWord);
      for (const tw of trickWords) {
        const trickParses = analyzeWord(tw.word, this.#inflIndex, this.#dictIndex);
        const syncope = trySyncope(tw.word, this.#inflIndex, this.#dictIndex, sweep);
        if (trickParses.length > 0 || syncope) {
          trickAnnotations = trickAnnotation(tw.trick);
          trickResults = listSweep(trickParses, sweep);
          trickSyncope = syncope;
          trickStopsTwoWords = tw.trick.op !== "double_consonant";
          break; // take first successful trick
        }
      }
    }

    // Ada prints the addon blocks in the order it finds them: the suffixes in
    // ADDONS order (simulutos: -ut-, then sim- + -t-). In "frequency" order
    // the block whose first reading is most common comes first.
    if (this.entryOrder === "frequency" && addonResults.length > 1) {
      const freqOf = (r: AddonResult) => {
        const first = r.baseResults[0];
        return first ? (FREQ_ORDER[first.de.tran.freq] ?? 10) : 99;
      };
      addonResults.sort((a, b) => freqOf(a) - freqOf(b));
    }

    // 8. Two-word splitting — last resort fallback.
    let twoWordResult: TwoWordResult | null = null;
    if (noResults(trickStopsTwoWords)) {
      twoWordResult = tryTwoWords(lowerWord, (w) => this.#readWord(w), sweep);
    }

    // 9. Compound verbs — PPL + sum/esse/fuisse. Only the participles that
    // go with the next word stay (Ada's Do_Clear_Pas_Nom_Ppl, Do_Clear_Pas_Ppl).
    const compound = tryCompound(results, nextWord);
    if (compound) results = [...compound.results];
    const compoundResults = compound ? [compound.compound] : [];

    // 10. Adjectives read as adverbs (Ada's Fix_Adverb), after all else.
    addonResults.push(
      ...fixAdverb({
        results,
        trickResults,
        addonResults,
        twoWordResult,
        sluryResult,
        syncopeResult,
        trickSyncope,
      }),
    );

    return {
      word,
      results,
      uniqueResults,
      addonResults,
      trickAnnotations,
      trickResults,
      trickSyncope,
      sluryResult,
      syncopeResult,
      twoWordResult,
      romanNumeralResult,
      compoundResults,
      entryOrder: this.entryOrder,
    };
  }

  /**
   * Parse a line of Latin text, handling compound verb detection (PPL + sum/esse).
   * Returns an analysis per word. When a compound is detected, the next word
   * (the sum/esse form) is consumed and not returned as a separate analysis.
   */
  parseLine(line: string): WordAnalysis[] {
    const cleaned = line.replace(/[^a-zA-Z]/g, " ");
    const words = cleaned.split(/\s+/).filter((w) => w.length > 0);
    const analyses: WordAnalysis[] = [];

    let skipNext = false;
    for (let i = 0; i < words.length; i++) {
      if (skipNext) {
        skipNext = false;
        continue;
      }

      const word = words[i] ?? "";
      if (word.length === 0) continue;
      const nextWord = words[i + 1] ?? "";
      const analysis = this.parseWord(word, nextWord);

      if (analysis.compoundResults.length > 0) {
        skipNext = true;
      }
      analyses.push(analysis);
    }
    return analyses;
  }

  /** Format a line of Latin text with compound verb detection. */
  formatLine(line: string): string {
    const analyses = this.parseLine(line);
    const parts: string[] = [];
    for (const a of analyses) {
      const output = formatWordAnalysis(a);
      if (output.length > 0) parts.push(output);
    }
    return parts.join("\n");
  }

  /** Search English-to-Latin. */
  searchEnglish(word: string, maxResults = 6): EnglishSearchResult[] {
    return searchEnglish(this.#englishIndex, word, maxResults);
  }

  /** Format a word analysis as human-readable text. */
  formatWord(word: string): string {
    const analysis = this.parseWord(word);
    return formatWordAnalysis(analysis);
  }

  /** Get the addons data. */
  get addons(): AddonsData {
    return this.#addons;
  }

  /** Get the number of dictionary entries. */
  get dictionarySize(): number {
    return this.#dictEntries.length;
  }

  /** Get the number of inflection records. */
  get inflectionCount(): number {
    return this.#inflRecords.length;
  }

  /** Get the number of unique entries. */
  get uniqueCount(): number {
    return this.#uniques.length;
  }

  /**
   * A word as Ada's Word reads it (words_engine-word_package.adb), for the
   * whole word and for every tackon's base: uniques, dictionary readings and
   * its tickon or packons (Qu, which reads a tickon first), then only if none
   * of those parse, Try_Tackons with the tackons other than the enclitics,
   * each base read the same way. A base is always shorter than its word, so
   * the recursion ends.
   *
   * With `onlyFixes`, as Ada's Enclitic reads the whole word again
   * (Do_Only_Fixes): the dictionary search is skipped, so no dictionary
   * readings, and the tackons are tried when no unique, tickon or packon
   * reads it.
   */
  #readWord(word: string, onlyFixes = false): WordReading {
    const uniques = this.#lookupUniques(word);
    const dictionary = analyzeWord(word, this.#inflIndex, this.#dictIndex);
    const sweep = this.#sweepOptions();
    const tickon = tryTickons(
      word,
      this.#tickons,
      this.#allPackons,
      this.#inflIndex,
      this.#dictIndex,
      sweep,
    );
    const addons: WordAddon[] = tickon
      ? [tickon]
      : quPackons(word, dictionary, this.#allPackons, this.#inflIndex, this.#dictIndex, sweep);
    const results = onlyFixes ? [] : dictionary;
    if (uniques.length === 0 && results.length === 0 && addons.length === 0) {
      addons.push(
        ...tryTackons(word, this.#wordTackons, (w) => this.#readWord(w, onlyFixes), sweep),
      );
    }
    return { results, uniques, addons };
  }

  #lookupUniques(word: string): UniqueEntry[] {
    let firstChar = word.charAt(0);
    if (firstChar === "v") firstChar = "u";
    if (firstChar === "j") firstChar = "i";

    const bucket = this.#uniquesByFirstChar.get(firstChar);
    if (!bucket) return [];

    const results: UniqueEntry[] = [];
    for (const entry of bucket) {
      if (equLatin(entry.word.toLowerCase(), word)) {
        results.push(entry);
      }
    }
    return results;
  }
}

function equLatin(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const ca = normalizeLatinChar(a.charAt(i));
    const cb = normalizeLatinChar(b.charAt(i));
    if (ca !== cb) return false;
  }
  return true;
}

const FREQ_ORDER: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
  I: 6,
  M: 7,
  N: 8,
  X: 9,
};

function normalizeLatinChar(c: string): string {
  if (c === "v") return "u";
  if (c === "j") return "i";
  return c;
}

function buildUniquesIndex(uniques: readonly UniqueEntry[]): Map<string, UniqueEntry[]> {
  const index = new Map<string, UniqueEntry[]>();
  for (const entry of uniques) {
    let firstChar = entry.word.charAt(0).toLowerCase();
    if (firstChar === "v") firstChar = "u";
    if (firstChar === "j") firstChar = "i";

    let bucket = index.get(firstChar);
    if (!bucket) {
      bucket = [];
      index.set(firstChar, bucket);
    }
    bucket.push(entry);
  }
  return index;
}

/**
 * Synthesize a standalone "sum/esse/fui/futurus" entry if not present in DICTLINE.
 * Ada generates this at compile time in its STEMFILE. DICTLINE.GEN only has compound
 * V 5 1 entries (absum, adsum, possum) but the base "sum" verb needs its own entry
 * so that forms like "est", "esse", "erat" can be found via blank-stem lookup.
 */
function addSumEntry(entries: DictionaryEntry[]): void {
  // Check if a standalone sum entry already exists
  const hasSum = entries.some(
    (e) =>
      e.part.pofs === "V" && e.part.v.con.which === 5 && e.stems[0] === "s" && e.stems[1] === "",
  );
  if (hasSum) return;

  // Stems: s (present 1sg "sum"), blank (key=2 endings like "est"/"esse" are full forms),
  // fu (perfect "fui"), fut (future participle "futurus")
  const sumEntry: DictionaryEntry = {
    stems: ["s", "", "fu", "fut"],
    part: { pofs: "V", v: { con: { which: 5, var: 1 }, kind: "TO_BE" } },
    tran: { age: "X", area: "X", geo: "X", freq: "A", source: "X" },
    mean: "be; exist; (also used to form verb perfect passive tenses) with NOM PERF PPL",
  };
  entries.push(sumEntry);
}
