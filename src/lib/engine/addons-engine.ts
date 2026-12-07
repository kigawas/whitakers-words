import type { UniqueEntry } from "../parsers/uniques.js";
import type { PrefixItem, SuffixItem, TackonItem } from "../types/addons.js";
import type { PartEntry } from "../types/dictionary.js";
import type { QualityRecord } from "../types/inflections.js";
import { matchesDecn } from "../types/matching.js";
import type { DictionaryIndex } from "./dictionary-index.js";
import { lookupStems } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { listSweep, type SweepOptions } from "./list-sweep.js";
import type { ParseResult, StemEndingPair } from "./word-analysis.js";
import { analyzeWord, matchAndResolve, runInflections } from "./word-analysis.js";

// ---------------------------------------------------------------------------
// Addon stripping — try removing tackons, prefixes, suffixes from a word
// that didn't parse directly, then re-analyze the remainder.
// ---------------------------------------------------------------------------

/** A tackon or packon reading: the addon, then the readings of its base. */
export interface TackonResult {
  readonly type: "tackon";
  readonly addon: TackonItem;
  readonly baseResults: readonly ParseResult[];
  /** Unique readings of the base: "cetteque" = cette + -que. */
  readonly baseUniques?: readonly UniqueEntry[];
  /**
   * Tickon, packon and tackon readings of the base: "quocumque" = quo + cum +
   * -que, "huiusmodique" = huius + modi + -que.
   */
  readonly baseAddons?: readonly WordAddon[];
  /**
   * Under an enclitic, the whole word's uniques and packons, which Ada's
   * Enclitic reads again after the base: "quocumque" prints its cumque packon
   * again after quo + cum + -que.
   */
  readonly reread?: Rereading;
}

/** A word read with only fixes: its uniques and packons, or its tackon readings. */
export type Rereading = Pick<WordReading, "uniques" | "addons">;

/** A prefix reading: the prefix, then the readings of the word without it. */
export interface PrefixResult {
  readonly type: "prefix";
  readonly addon: PrefixItem;
  readonly baseResults: readonly ParseResult[];
  /** A tickon's packon readings: "siquidam" = si + qui + -dam. */
  readonly baseAddons?: readonly TackonResult[];
}

/** A suffix reading: the suffix, then the readings of the stem without it. */
export interface SuffixResult {
  readonly type: "suffix";
  readonly addon: SuffixItem;
  /**
   * The prefix off the stem the suffix leaves, when that stem is not in the
   * dictionary: "asentem" = a- + sen + -t-. Ada prints its line first.
   */
  readonly prefix?: PrefixItem;
  readonly baseResults: readonly ParseResult[];
}

export type AddonResult = TackonResult | PrefixResult | SuffixResult;

/**
 * An addon that Ada's Word reads as part of the word: a tickon (a PREFIX of
 * root PACK, before a qu- pronoun), a packon or a tackon.
 */
export type WordAddon = TackonResult | PrefixResult;

/**
 * The word without the tackon at its end, or undefined if it does not end in
 * it. Ada's Subtract_Tackon compares the end with the Equ in addons_package
 * (addons_package.adb:27-49, 258), with u and v alike but not i and j:
 * "quiuis" ends in "vis", "quispjam" not in "piam".
 */
export function subtractTackon(word: string, tack: string): string | undefined {
  if (word.length <= tack.length) return undefined;
  const base = word.slice(0, word.length - tack.length);
  return uvFold(word.slice(base.length)) === uvFold(tack) ? base : undefined;
}

/**
 * Packon readings of a word: Ada reads a qu-/cu- word as a qu- pronoun plus
 * packon ("quidam" = qui + dam) whenever it is not a plain qu- pronoun,
 * alongside any other readings ("quiddam" is also an indeclinable noun).
 */
export function quPackons(
  word: string,
  results: readonly ParseResult[],
  packons: readonly TackonItem[],
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): TackonResult[] {
  const isQuPronoun = (r: ParseResult) =>
    r.de.part.pofs === "PRON" && r.de.part.pron.decl.which === 1;
  if (!/^(qu|cu)/.test(word) || results.some(isQuPronoun)) return [];
  return tryPackons(word, packons, inflIndex, dictIndex, options);
}

/**
 * Try packons on a qu-/cu- word, as Ada's Process_Packons does: strip the
 * packon, split what is left into a qu-/cu- stem and a PRON ending, and attach
 * it to the PACK entry whose meaning names that packon ("(w/-dam) certain").
 * E.g., "quendam" → strip "dam", n back to m → "quem" → qu.em under qu PACK.
 */
export function tryPackons(
  word: string,
  packons: readonly TackonItem[],
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): TackonResult[] {
  const results: TackonResult[] = [];
  for (const packon of packons) {
    const tack = packon.word.toLowerCase();
    let base = subtractTackon(word, tack);
    if (base === undefined) continue;
    // Ada: "Takes care of the m -> n shift with dam" (quendam, quorundam).
    if (tack.startsWith("dam") && base.endsWith("n")) base = `${base.slice(0, -1)}m`;

    const baseResults: ParseResult[] = [];
    for (const pair of runInflections(base, inflIndex)) {
      const qual = pair.ir.qual;
      if (qual.pofs !== "PRON" || packon.base.pofs !== "PACK") continue;
      if (!matchesDecn(qual.pron.decl, packon.base.pack.decl)) continue;
      for (const ds of lookupStems(dictIndex, pair.stem)) {
        const entry = dictIndex.entries[ds.entryIndex];
        if (entry?.part.pofs !== "PACK" || !entry.mean.startsWith(`(w/-${tack}`)) continue;
        // Same variant only, as for the qu- pronouns. Unlike Ada, also keep the
        // stem key: "cu" takes only the cu- endings, so cui is DAT S, not NOM P.
        const decl = entry.part.pack.decl;
        if (decl.which !== qual.pron.decl.which || decl.var !== qual.pron.decl.var) continue;
        if (pair.ir.key !== 0 && pair.ir.key !== ds.stemKey) continue;
        baseResults.push({ stem: pair.stem, ir: pair.ir, de: entry, entryIndex: ds.entryIndex });
      }
    }
    if (baseResults.length > 0) {
      results.push({
        type: "tackon",
        addon: packon,
        baseResults: listSweep(baseResults, options),
      });
    }
  }
  return results;
}

/**
 * A word as Ada's Word reads it (words_engine-word_package.adb), which is how
 * a tackon's base is read too: its dictionary readings, uniques and its
 * tickon or packons, or when none of those parse, its tackon readings.
 * Results are unswept.
 */
export interface WordReading {
  readonly results: readonly ParseResult[];
  readonly uniques: readonly UniqueEntry[];
  readonly addons: readonly WordAddon[];
}

/**
 * The four tackons Ada tries in its Enclitic, after Word, on any base reading;
 * Word itself tries the others, in Try_Tackons.
 */
export function isEnclitic(tackon: TackonItem): boolean {
  return ["que", "ne", "ve", "est"].includes(tackon.word);
}

/**
 * Whether a base reading fits the tackon, as Ada's Try_Tackons sweeps them
 * (words_engine-word_package.adb:1645): a base of X takes anything, N and PRON
 * must match the declension too, and ADJ (-cumque) only the part of speech.
 */
function fitsTackonBase(qual: QualityRecord, tackon: TackonItem): boolean {
  const base = tackon.base;
  if (base.pofs === "X" || isEnclitic(tackon)) return true;
  if (qual.pofs === "N" && base.pofs === "N") return matchesDecn(qual.noun.decl, base.n.decl);
  if (qual.pofs === "PRON" && base.pofs === "PRON") {
    return matchesDecn(qual.pron.decl, base.pron.decl);
  }
  return qual.pofs === "ADJ" && base.pofs === "ADJ";
}

/**
 * A word's readings with its addons' readings spliced in and the addons gone,
 * as Ada's Try_Tackons sweeps a base: an inner tackon's own line never has the
 * part of speech the tackon wants, but the readings under it may.
 */
function sweep(reading: WordReading): WordReading {
  const results = [...reading.results];
  const uniques = [...reading.uniques];
  for (const addon of reading.addons) {
    const inner = sweep({
      results: addon.baseResults,
      uniques: addon.type === "tackon" ? (addon.baseUniques ?? []) : [],
      addons: addon.baseAddons ?? [],
    });
    results.push(...inner.results);
    uniques.push(...inner.uniques);
  }
  return { results, uniques, addons: [] };
}

/**
 * Try stripping tackons from the end of a word: "aquamque" → aquam + -que.
 * As in Ada, readWord reads the base as a whole word, so it may be a packon or
 * a tackon reading itself, and under an enclitic a unique: "quocumque" → quo +
 * cum + -que, "huiusmodique" → huius + modi + -que, "cetteque" → cette + -que.
 *
 * `reread` is the whole word read again after a base, as Ada's Enclitic does
 * (words_engine-parse.adb:583). What it reads follows the base, and keeps the
 * tackon even when the base reads nothing: "unicuique" is a unique, then -que
 * on "unicui", then the unique again.
 */
export function tryTackons(
  word: string,
  tackons: readonly TackonItem[],
  readWord: (word: string) => WordReading,
  options: SweepOptions = {},
  reread?: () => Rereading,
): TackonResult[] {
  const results: TackonResult[] = [];
  // Tackons with the same word (-pte, -modi) share a base
  const bases = new Map<string, WordReading>();

  for (const tackon of tackons) {
    const base = subtractTackon(word, tackon.word.toLowerCase());
    if (base === undefined) continue;
    let reading = bases.get(base);
    if (reading === undefined) {
      reading = readWord(base);
      bases.set(base, reading);
    }
    // Ada's Enclitic keeps the base as Word reads it; Try_Tackons sweeps it
    // ("huiuscemodi" = huius + modi, without -ce's line)
    const swept = isEnclitic(tackon) ? reading : sweep(reading);
    const fits = (qual: QualityRecord) => fitsTackonBase(qual, tackon);
    const baseResults = swept.results.filter((r) => fits(r.ir.qual));
    // Try_Tackons reads each fitting reading's entry back from its dictionary
    // file, which never opens for a unique. This accident of Ada's is kept for
    // parity: "cetteque" (cette + -que), but not "eundempte" (eundem + -pte)
    const baseUniques = isEnclitic(tackon) ? swept.uniques.filter((u) => fits(u.qual)) : [];
    const baseAddons = swept.addons;
    const again = reread?.();
    const hasAgain = again !== undefined && again.uniques.length + again.addons.length > 0;
    if (baseResults.length > 0 || baseUniques.length > 0 || baseAddons.length > 0 || hasAgain) {
      results.push({
        type: "tackon",
        addon: tackon,
        baseResults: listSweep(baseResults, options),
        baseUniques,
        baseAddons,
        ...(hasAgain && { reread: again }),
      });
    }
  }
  return results;
}

/**
 * Try stripping prefixes from the beginning of a word.
 * E.g., "antecedo" → strip "ante" → analyze "cedo"
 * Handles connect characters: "accedo" → prefix "ad" with connect "c" → strip "ac" → analyze "cedo"
 *
 * Like Ada's Apply_Prefix (word_package.adb:1199), it accepts only the first
 * prefix, in ADDONS order, that reads the word: ambibat is amb + ibat, not
 * also am + bibat. The PACK prefixes are Ada's tickons, which Word reads
 * (tryTickons), not these.
 */
export function tryPrefixes(
  word: string,
  prefixes: readonly PrefixItem[],
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): AddonResult[] {
  const results: AddonResult[] = [];
  for (const prefix of prefixes) {
    if (results.length > 0) break;
    const fix = prefix.fix;
    if (word.length <= fix.length) continue;

    if (matchesPrefix(word, fix)) {
      const rest = word.slice(fix.length);
      // Check connect character
      if (prefix.connect && prefix.connect !== " " && prefix.connect.length > 0) {
        if (rest.length > 0 && rest.charAt(0) === prefix.connect.toLowerCase()) {
          const baseResults = analyzeWord(rest, inflIndex, dictIndex).filter((r) =>
            prefixTakes(prefix, r),
          );
          if (baseResults.length > 0) {
            results.push({
              type: "prefix",
              addon: prefix,
              baseResults: listSweep(baseResults, options),
            });
          }
        }
      } else {
        const baseResults = analyzeWord(rest, inflIndex, dictIndex).filter((r) =>
          prefixTakes(prefix, r),
        );
        if (baseResults.length > 0) {
          results.push({
            type: "prefix",
            addon: prefix,
            baseResults: listSweep(baseResults, options),
          });
        }
      }
    }
  }
  return results;
}

/**
 * A word's tickon reading, as Ada's Qu pass reads it, in Word, after the
 * uniques and before the dictionary (word_package.adb:1755-1840). A tickon is
 * a PREFIX of root PACK: ec, ne, nescio, neu, seu, si. It counts only before a
 * qu- or cu- word of three letters or more, and the rest is read only as a
 * qu- pronoun (Process_Qu_Pronouns, which searches Qu_Pron_Only) or, failing
 * that, as a packon: siquis is si + quis, but not si + queo's quis, and
 * siquidam si + qui + -dam. The first tickon that reads is the word's.
 */
export function tryTickons(
  word: string,
  tickons: readonly PrefixItem[],
  packons: readonly TackonItem[],
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): PrefixResult | undefined {
  const isQuPronoun = (r: ParseResult) =>
    r.de.part.pofs === "PRON" && r.de.part.pron.decl.which === 1;
  for (const tickon of tickons) {
    if (word.length <= tickon.fix.length || !matchesPrefix(word, tickon.fix)) continue;
    const rest = word.slice(tickon.fix.length);
    if (rest.length < 3 || !/^(qu|cu)/.test(rest)) continue;
    const pronouns = analyzeWord(rest, inflIndex, dictIndex).filter(isQuPronoun);
    if (pronouns.length > 0) {
      return { type: "prefix", addon: tickon, baseResults: listSweep(pronouns, options) };
    }
    const baseAddons = tryPackons(rest, packons, inflIndex, dictIndex, options);
    if (baseAddons.length > 0) {
      return { type: "prefix", addon: tickon, baseResults: [], baseAddons };
    }
  }
  return undefined;
}

/**
 * Whether Ada's Word searches the dictionary for the word in its Qu pass
 * (word_package.adb:1755-1845): for a word of 3 letters or more starting qu-
 * or cu-, as it is or after a tickon, it searches for qu- pronouns and then
 * packons; for one of 6 or more starting aliqu- or alicu-, for qu- pronouns.
 */
export function runsQuSearch(word: string, tickons: readonly PrefixItem[]): boolean {
  const quWord = (w: string) => w.length >= 3 && /^(qu|cu)/.test(w);
  if (quWord(word) || (word.length >= 6 && /^ali(qu|cu)/.test(word))) return true;
  return tickons.some(
    (tickon) =>
      word.length > tickon.fix.length &&
      matchesPrefix(word, tickon.fix) &&
      quWord(word.slice(tickon.fix.length)),
  );
}

/**
 * Whether the word starts with the prefix as Ada matches it. Word compares
 * the first letter as written (word_package.adb:1165), against the
 * lowercased word, so the numeral prefixes II, V and X never match.
 * Subtract_Prefix compares the rest with Equ (addons_package.adb:27-49),
 * where u and v are the same letter: svperamo is super + amo.
 */
function matchesPrefix(word: string, fix: string): boolean {
  if (word[0] !== fix[0]) return false;
  for (let i = 1; i < fix.length; i++) {
    const c = word[i];
    const d = fix[i];
    if (c === d) continue;
    if ((d === "u" || d === "v") && (c === "u" || c === "v")) continue;
    return false;
  }
  return true;
}

/**
 * Whether a prefix can attach to a reading, as in Ada's Reduce_Stem_List
 * (word_package.adb:844-863): never to an abbreviation, INTERJ or CONJ, and
 * only to an entry of the prefix's root, unless the root is X. So e (V) takes
 * no noun (echus is not e + chus), and per (ADJ) no verb. Ada takes the
 * prefix off a stem, and only off one longer than it (Subtract_Prefix,
 * addons_package.adb:276), so a reading with no stem left is never a
 * prefix's: aerat is not a- + .erat.
 */
function prefixTakes(prefix: PrefixItem, r: ParseResult): boolean {
  return r.stem !== "" && prefixTakesPart(prefix, r.de.part);
}

/** Whether a prefix can attach to an entry of this part: an entry's own, or a suffix's target. */
function prefixTakesPart(prefix: PrefixItem, part: PartEntry): boolean {
  const { root } = prefix.entr;
  if (part.pofs === "INTERJ" || part.pofs === "CONJ" || isAbbreviation(part)) return false;
  return root === "X" || part.pofs === root;
}

/**
 * The word's suffix readings, as Ada's Apply_Suffix reads them
 * (word_package.adb:1207-1296): each suffix in ADDONS order, off every stem
 * the inflections leave that ends in it, with one suffix line for all of
 * them. E.g., "ludica" is ludic + a, and ludic is lud + -ic, so it reads as
 * ludus (N 2nd) made an ADJ 1 1. When none of the stems a suffix leaves is in
 * the dictionary, Ada tries the prefixes on them, and the first that reads is
 * the suffix's (Apply_Prefix): asentem is a- + sen + -t-, seneo made an
 * intensive verb.
 */
export function trySuffixes(
  word: string,
  suffixes: readonly SuffixItem[],
  prefixes: readonly PrefixItem[],
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): SuffixReadings {
  const pairs = runInflections(word, inflIndex);
  const stems = [...new Set(pairs.map((p) => p.stem))];
  const results: SuffixResult[] = [];
  let lastRead = false;
  for (const suffix of suffixes) {
    const cuts = stems.flatMap((stem) => {
      const base = subtractSuffix(stem, suffix);
      return base === undefined ? [] : [{ stem, base }];
    });
    if (cuts.length === 0) continue;
    const read = (prefix?: PrefixItem): SuffixResult | undefined => {
      const readings = cuts.flatMap(({ stem, base }) => {
        const core = prefix ? subtractPrefix(base, prefix) : base;
        return core === undefined
          ? []
          : suffixReadings(pairs, stem, core, suffix, dictIndex, prefix);
      });
      if (readings.length === 0) return undefined;
      const baseResults = listSweep(readings, options);
      return prefix
        ? { type: "suffix", addon: suffix, prefix, baseResults }
        : { type: "suffix", addon: suffix, baseResults };
    };
    let result: SuffixResult | undefined;
    if (cuts.some(({ base }) => inDictionary(base, dictIndex))) {
      result = read();
    } else {
      for (const prefix of prefixes) {
        result = read(prefix);
        if (result) break;
      }
    }
    lastRead = result !== undefined;
    if (result) results.push(result);
  }
  return { results, lastRead };
}

/** A word's suffix readings, and whether the last suffix that fits one of its stems reads it. */
export interface SuffixReadings {
  readonly results: readonly SuffixResult[];
  /** Ada's Sxx after Apply_Suffix, which decides whether Prune_Stems tries the prefixes next. */
  readonly lastRead: boolean;
}

/**
 * The word's prefix and suffix readings, as Ada's Prune_Stems tries them for
 * a word nothing else reads (word_package.adb:1332-1374). When Ada's last
 * dictionary search found nothing (lastSearch), the first prefix that reads
 * the word, or failing that the suffixes. When it found an entry, and its
 * entries don't read the word, the suffixes, then the prefixes too unless the
 * last suffix that fits a stem reads: auria's search finds aurum's stem aur,
 * so auria is auri.a by two -i- suffixes, then auri- + a.
 */
export function tryFixes(
  word: string,
  prefixes: readonly PrefixItem[],
  suffixes: readonly SuffixItem[],
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  lastSearchFound: boolean,
  options: SweepOptions = {},
): AddonResult[] {
  const readPrefix = () => tryPrefixes(word, prefixes, inflIndex, dictIndex, options);
  const readSuffixes = () => trySuffixes(word, suffixes, prefixes, inflIndex, dictIndex, options);
  if (!lastSearchFound) {
    const prefixed = readPrefix();
    return prefixed.length > 0 ? prefixed : [...readSuffixes().results];
  }
  const { results, lastRead } = readSuffixes();
  return lastRead ? [...results] : [...results, ...readPrefix()];
}

/**
 * Whether a stem is in the dictionary, as Ada's Search_Dictionaries finds it
 * (Pdl_Index /= 0): as a stem of any entry its Regular search finds.
 */
function inDictionary(stem: string, dictIndex: DictionaryIndex): boolean {
  return lookupStems(dictIndex, stem).some((ds) => {
    const entry = dictIndex.entries[ds.entryIndex];
    return entry !== undefined && isRegular(entry.part);
  });
}

/**
 * The stem without the prefix at its start, or undefined if it does not
 * start with it, with the prefix's connect letter after it, or is no longer
 * than it (Ada's Subtract_Prefix, addons_package.adb:268).
 */
function subtractPrefix(stem: string, prefix: PrefixItem): string | undefined {
  if (stem.length <= prefix.fix.length || !matchesPrefix(stem, prefix.fix)) return undefined;
  const rest = stem.slice(prefix.fix.length);
  const connect = prefix.connect.trim().toLowerCase();
  if (connect !== "" && !rest.startsWith(connect)) return undefined;
  return rest;
}

/**
 * The stem without the suffix at its end, or undefined if it does not end in
 * it, with the suffix's connect letter before it, or is no longer than it
 * (Ada's Subtract_Suffix, addons_package.adb:288). It compares the end as
 * Ada's Equ there does (addons_package.adb:27-49), with u and v alike but not
 * i and j: diu ends in -iv.
 */
function subtractSuffix(stem: string, suffix: SuffixItem): string | undefined {
  const fix = suffix.fix.toLowerCase();
  if (stem.length <= fix.length) return undefined;
  const base = stem.slice(0, -fix.length);
  if (uvFold(stem.slice(base.length)) !== uvFold(fix)) return undefined;
  const connect = suffix.connect.trim().toLowerCase();
  if (connect !== "" && !base.endsWith(connect)) return undefined;
  return base;
}

/** The text as the Equ in addons_package compares it: v as u (addons_package.adb:27-34). */
function uvFold(text: string): string {
  return text.replaceAll("v", "u");
}

/**
 * The readings of the word's `stem` as `base` + the suffix, or as the prefix
 * + `base` + the suffix, as Ada's Reduce_Stem_List matches them
 * (word_package.adb:805-863): an entry with `base` as a stem of the suffix's
 * root and root key, read as the suffix's target, which the prefix must take.
 * The target acts as the part-entry each inflection of the stem must fit, so
 * the "ic" suffix's ADJ 1 1 takes no stray ADJ 3 6 "a" ending. No suffix goes
 * on an abbreviation, nor on a packon or a qu- pronoun, which Ada's dictionary
 * search leaves to the Qu pass: cuare is not cu + -ar-. Ada shows the stem
 * without the prefix: asentem's is sent.
 */
function suffixReadings(
  pairs: readonly StemEndingPair[],
  stem: string,
  base: string,
  suffix: SuffixItem,
  dictIndex: DictionaryIndex,
  prefix?: PrefixItem,
): ParseResult[] {
  const { root, rootKey, target, targetKey } = suffix.entr;
  if (prefix && !prefixTakesPart(prefix, target)) return [];
  const shown = prefix ? stem.slice(prefix.fix.length) : stem;
  const readings: ParseResult[] = [];
  for (const ds of lookupStems(dictIndex, base)) {
    const entry = dictIndex.entries[ds.entryIndex];
    if (!entry || !isRegular(entry.part) || isAbbreviation(entry.part)) continue;
    if (root !== "X" && entry.part.pofs !== root) continue;
    if (rootKey !== 0 && rootKey !== ds.stemKey) continue;
    for (const pair of pairs) {
      if (pair.stem !== stem) continue;
      const ir = matchAndResolve(pair.ir, target, targetKey);
      if (ir) readings.push({ stem: shown, ir, de: entry, entryIndex: ds.entryIndex });
    }
  }
  return readings;
}

/**
 * Whether Ada's Regular dictionary search finds an entry: any but a packon
 * or a qu- pronoun, which it leaves to the Qu pass (word_package.adb:374-381).
 */
export function isRegular(part: PartEntry): boolean {
  return part.pofs !== "PACK" && !(part.pofs === "PRON" && part.pron.decl.which === 1);
}

/** Whether an entry is an abbreviation (N or ADJ 9 8), which takes no prefix or suffix. */
function isAbbreviation(part: PartEntry): boolean {
  if (part.pofs === "N") return part.n.decl.which === 9 && part.n.decl.var === 8;
  if (part.pofs === "ADJ") return part.adj.decl.which === 9 && part.adj.decl.var === 8;
  return false;
}
