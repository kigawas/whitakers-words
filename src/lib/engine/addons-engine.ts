import type { UniqueEntry } from "../parsers/uniques.js";
import { equStr } from "../support/latin-string.js";
import type { PrefixItem, SuffixItem, TackonItem } from "../types/addons.js";
import type { QualityRecord } from "../types/inflections.js";
import { matchesDecn } from "../types/matching.js";
import type { DictionaryIndex } from "./dictionary-index.js";
import { lookupStems } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { listSweep, type SweepOptions } from "./list-sweep.js";
import type { SuffixTrieNode } from "./suffix-trie.js";
import { findMatchingSuffixes } from "./suffix-trie.js";
import type { ParseResult } from "./word-analysis.js";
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
 * it. Like Ada's Subtract_Tackon, u/v and i/j are alike: "quiuis" ends in "vis".
 */
function subtractTackon(word: string, tack: string): string | undefined {
  if (word.length <= tack.length) return undefined;
  const base = word.slice(0, word.length - tack.length);
  return equStr(word.slice(base.length), tack) ? base : undefined;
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
  if (r.stem === "") return false;
  const { root } = prefix.entr;
  const part = r.de.part;
  if (part.pofs === "INTERJ" || part.pofs === "CONJ") return false;
  if (part.pofs === "N" && part.n.decl.which === 9 && part.n.decl.var === 8) return false;
  if (part.pofs === "ADJ" && part.adj.decl.which === 9 && part.adj.decl.var === 8) return false;
  return root === "X" || part.pofs === root;
}

/**
 * Try stripping suffixes from inflection-derived stems and re-analyzing.
 *
 * Unlike tackons/prefixes (which attach to the whole word), suffixes attach to
 * the STEM portion of a word. So we first split the word into stem+ending pairs
 * via runInflections, then try stripping each suffix from each stem.
 *
 * Uses a reversed-character trie for O(max_suffix_length) matching per stem
 * instead of O(suffixes) per stem.
 *
 * E.g., "ludica" → runInflections produces stem "ludic" + ending "a"
 *        → trie finds suffix "ic" at end of "ludic" → stripped stem "lud"
 *        → lookupStems("lud") finds "ludus" (N 2nd)
 */
export function trySuffixes(
  word: string,
  suffixTrie: SuffixTrieNode,
  inflIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
  options: SweepOptions = {},
): AddonResult[] {
  const results: AddonResult[] = [];

  // Get all stem+ending pairs from inflection splitting.
  // Group pairs by stem so we can try each unique stem against suffixes,
  // then emit one ParseResult per inflection pair per dictionary match.
  const pairs = runInflections(word, inflIndex);
  const pairsByStem = new Map<string, typeof pairs>();
  for (const p of pairs) {
    let bucket = pairsByStem.get(p.stem);
    if (!bucket) {
      bucket = [];
      pairsByStem.set(p.stem, bucket);
    }
    bucket.push(p);
  }

  for (const [stem, stemPairs] of pairsByStem) {
    // Use trie to find all matching suffixes in O(max_suffix_length)
    const matches = findMatchingSuffixes(suffixTrie, stem);

    for (const { suffix, strippedStem } of matches) {
      // Check connect character
      if (suffix.connect && suffix.connect !== " " && suffix.connect.length > 0) {
        if (strippedStem.charAt(strippedStem.length - 1) !== suffix.connect.toLowerCase()) {
          continue;
        }
      }

      // The derived word inflects as the suffix's target, so the target acts
      // as a synthesized part-entry: run each inflection pair through the same
      // matcher the dictionary search uses. This enforces the target's POS,
      // stem key, and declension (e.g. the "ic" suffix forms an ADJ 1 1, so a
      // stray ADJ 3 6 "a" ending can't slip through as an accusative singular)
      // and resolves the inflection's wildcards against the target.
      const target = suffix.entr.target;
      const targetKey = suffix.entr.targetKey;

      // Look up the stripped stem directly in the dictionary.
      const dictStems = lookupStems(dictIndex, strippedStem);
      const baseResults: ParseResult[] = [];
      for (const ds of dictStems) {
        const entry = dictIndex.entries[ds.entryIndex];
        if (!entry) continue;
        // Filter by root POS
        if (suffix.entr.root !== "X" && entry.part.pofs !== suffix.entr.root) continue;
        // Filter by root key (0 = match any)
        if (suffix.entr.rootKey !== 0 && suffix.entr.rootKey !== ds.stemKey) continue;
        // Emit one result per inflection pair compatible with the target.
        for (const pair of stemPairs) {
          const resolvedIr = matchAndResolve(pair.ir, target, targetKey);
          if (!resolvedIr) continue;
          baseResults.push({
            stem: pair.stem,
            ir: resolvedIr,
            de: entry,
            entryIndex: ds.entryIndex,
          });
        }
      }
      if (baseResults.length > 0) {
        results.push({
          type: "suffix",
          addon: suffix,
          baseResults: listSweep(baseResults, options),
        });
      }
    }
  }

  return results;
}
