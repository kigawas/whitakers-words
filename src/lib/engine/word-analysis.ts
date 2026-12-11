import { equStr } from "../support/latin-string.js";
import type { DictionaryEntry, PartEntry } from "../types/dictionary.js";
import type { Comparison, StemKey } from "../types/enums.js";
import type { InflectionRecord, QualityRecord } from "../types/inflections.js";
import { comparisonsCompatible, decnsCompatible, matchesGender } from "../types/matching.js";
import type { DictionaryIndex, DictionaryStem } from "./dictionary-index.js";
import { lookupStems } from "./dictionary-index.js";
import type { InflectionIndex } from "./inflection-index.js";
import { lookupInflections } from "./inflection-index.js";

// ---------------------------------------------------------------------------
// Run_Inflections — generate all possible stem/ending splits for a word
// ---------------------------------------------------------------------------

export interface StemEndingPair {
  readonly stem: string;
  readonly ir: InflectionRecord;
}

/**
 * For a given word, try all possible splits into stem + ending.
 * Returns pairs of (stem, inflection_record) where the ending matches.
 *
 * This mirrors Ada's Run_Inflections procedure.
 */
export function runInflections(word: string, inflectionIndex: InflectionIndex): StemEndingPair[] {
  const results: StemEndingPair[] = [];
  const wordLen = word.length;

  // 1. Try blank endings (the whole word is the stem)
  if (wordLen <= 18) {
    // MAX_STEM_SIZE = 18
    for (const ir of inflectionIndex.blank) {
      results.push({ stem: word, ir });
    }
  }

  // 2. Try endings of size 1 to min(MAX_ENDING_SIZE, wordLen)
  // endingSize can equal wordLen (stem = "") for blank-stem entries like sum/esse
  const maxEnding = Math.min(7, wordLen); // MAX_ENDING_SIZE = 7
  for (let endingSize = maxEnding; endingSize >= 1; endingSize--) {
    const stemLen = wordLen - endingSize;
    if (stemLen > 18) continue; // MAX_STEM_SIZE = 18

    const lastChar = word.charAt(wordLen - 1);
    const candidates = lookupInflections(inflectionIndex, endingSize, lastChar);
    if (candidates.length === 0) continue;

    const wordEnding = word.slice(stemLen);
    const stem = word.slice(0, stemLen);

    for (const ir of candidates) {
      // Verify the full ending matches (not just size and last char), with
      // i/j and u/v alike as in Ada's Equ: "cuius" ends in the PRON "jus".
      if (equStr(ir.ending.suf, wordEnding)) {
        results.push({ stem, ir });
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Search_Dictionaries — look up stems in the dictionary
// ---------------------------------------------------------------------------

export interface ParseResult {
  readonly stem: string;
  readonly ir: InflectionRecord;
  readonly de: DictionaryEntry;
  readonly entryIndex: number;
}

/**
 * For each stem/ending pair from runInflections, look up the stem in the
 * dictionary and verify the match is grammatically valid.
 *
 * This mirrors Ada's Dictionary_Search / Search_Dictionaries procedure.
 */
export function searchDictionaries(
  pairs: readonly StemEndingPair[],
  dictIndex: DictionaryIndex,
): ParseResult[] {
  const results: ParseResult[] = [];

  for (const pair of pairs) {
    let dictStems: readonly DictionaryStem[];

    // Empty stems (ending = entire word) use the blankStems index.
    // This handles sum/esse where stem2="" and the entire word is the ending.
    // Most entries use "zzz" for unused stems, so blankStems is very small.
    dictStems = pair.stem.length === 0 ? dictIndex.blankStems : lookupStems(dictIndex, pair.stem);
    if (dictStems.length === 0) continue;

    for (const ds of dictStems) {
      const entry = dictIndex.entries[ds.entryIndex];
      if (!entry) continue;

      // Verify compatibility and resolve wildcards in one pass
      const resolvedIr = matchAndResolve(pair.ir, entry.part, ds.stemKey);
      if (!resolvedIr) continue;

      results.push({
        stem: pair.stem,
        ir: resolvedIr,
        de: entry,
        entryIndex: ds.entryIndex,
      });
    }
  }

  return results;
}

/**
 * The readings of the word's stem/ending pairs by dictionary stems found for
 * another word, as Ada's Reduce_Stem_List gives them: it matches a pair to a
 * dictionary stem by length alone (word_package.adb:867-873), which within one
 * word's own search is the same as matching its text. abses reads absis's
 * stem, found for its syncope's absises: "abses N 3 1 NOM S F".
 */
export function reduceStemList(
  pairs: readonly StemEndingPair[],
  found: readonly DictionaryStem[],
  dictIndex: DictionaryIndex,
): ParseResult[] {
  return found.flatMap((ds) => {
    const entry = dictIndex.entries[ds.entryIndex];
    if (!entry) return [];
    return pairs.flatMap(({ stem, ir }) => {
      if (stem.length !== ds.stem.length) return [];
      const resolved = matchAndResolve(ir, entry.part, ds.stemKey);
      return resolved ? [{ stem, ir: resolved, de: entry, entryIndex: ds.entryIndex }] : [];
    });
  });
}

/**
 * Check whether an inflection (a stem/ending split) fits a part-entry, and
 * resolve its wildcards in one pass. Returns the resolved InflectionRecord if
 * compatible, null if not. Combines Ada's POS check, declension check, and
 * Reduce_Stem_List wildcard resolution.
 *
 * The part-entry is the dictionary entry's `part` for a direct lookup, or a
 * suffix's synthesized `target` when deriving a word from an addon — both flow
 * through this one matcher, so the same compatibility rules and wildcard
 * resolution apply everywhere. `stemKey` is the matched dictionary stem's key
 * (or a suffix's target key), used as a wildcard-aware constraint and to derive
 * comparison level when the inflection leaves it unspecified.
 */
export function matchAndResolve(
  ir: InflectionRecord,
  part: PartEntry,
  stemKey: StemKey,
): InflectionRecord | null {
  const qual = ir.qual;
  const inflPofs = qual.pofs;
  const dictPofs = part.pofs;

  // POS compatibility
  if (inflPofs !== dictPofs) {
    if (inflPofs === "PACK" && dictPofs === "PRON") {
      /* ok */
    } else if ((inflPofs === "VPAR" || inflPofs === "SUPINE") && dictPofs === "V") {
      /* ok */
    } else if (inflPofs !== "X" && dictPofs !== "X") {
      return null;
    }
  }

  // Stem key compatibility, as in Ada's Reduce_Stem_List
  // (word_package.adb:882-886): the inflection's key is the stem's, or 0. A
  // stem of key 0, which only a suffix's target has, also takes keys 1 and 2
  // when it is an N, ADJ or V, and no others: the -ius adverb (ADV COMP, key
  // 0) takes none of the adverb's blank endings, whose keys are 1 to 3.
  const keyFits =
    ir.key === stemKey ||
    ir.key === 0 ||
    (stemKey === 0 &&
      (ir.key === 1 || ir.key === 2) &&
      (dictPofs === "N" || dictPofs === "ADJ" || dictPofs === "V"));
  if (!keyFits) return null;

  // Declension/comparison compatibility + wildcard resolution
  const resolved = matchAndResolveQuality(qual, part, stemKey);
  if (!resolved) return null;

  return resolved === qual ? ir : { ...ir, qual: resolved };
}

/** Match declension/comparison and resolve wildcards. Returns null if incompatible. */
function matchAndResolveQuality(
  qual: QualityRecord,
  part: DictionaryEntry["part"],
  stemKey: StemKey,
): QualityRecord | null {
  switch (qual.pofs) {
    case "N":
      if (part.pofs !== "N") return null;
      if (!decnsCompatible(qual.noun.decl, part.n.decl)) return null;
      // Ada: Pdl_Part.N.Gender <= Sl(I).IR.Qual.Noun.Gender
      // Dictionary gender must be contained in inflection gender
      if (!matchesGender(part.n.gender, qual.noun.gender)) return null;
      // Ada always outputs the dictionary gender (Pdl_Part.N.Gender)
      return {
        pofs: "N",
        noun: {
          decl: part.n.decl,
          cs: qual.noun.cs,
          number: qual.noun.number,
          gender: part.n.gender,
        },
      };
    case "PRON":
      if (part.pofs !== "PRON") return null;
      // qu- pronouns (PRON 1 x): Ada's Process_Qu_Pronouns pairs an inflection
      // only with entries of the same variant, so the 1 1 "qui" (NOM S M) is
      // not read as the 1 0 interrogative, whose NOM S M is "quis".
      if (part.pron.decl.which === 1) {
        if (qual.pron.decl.which !== 1 || qual.pron.decl.var !== part.pron.decl.var) return null;
      } else if (!decnsCompatible(qual.pron.decl, part.pron.decl)) {
        return null;
      }
      return {
        pofs: "PRON",
        pron: {
          decl: part.pron.decl,
          cs: qual.pron.cs,
          number: qual.pron.number,
          gender: qual.pron.gender,
        },
      };
    case "PACK":
      if (part.pofs !== "PRON") return null;
      return {
        pofs: "PACK",
        pack: {
          decl: part.pron.decl,
          cs: qual.pack.cs,
          number: qual.pack.number,
          gender: qual.pack.gender,
        },
      };
    case "ADJ": {
      if (part.pofs !== "ADJ") return null;
      if (!decnsCompatible(qual.adj.decl, part.adj.decl)) return null;
      const ic = qual.adj.comparison;
      const dc = part.adj.co;
      if (!comparisonsCompatible(ic, dc)) return null;
      return {
        pofs: "ADJ",
        adj: {
          decl: part.adj.decl,
          cs: qual.adj.cs,
          number: qual.adj.number,
          gender: qual.adj.gender,
          comparison: ic === "X" ? adjCompFromKey(stemKey) : ic,
        },
      };
    }
    case "NUM":
      if (part.pofs !== "NUM") return null;
      if (!decnsCompatible(qual.num.decl, part.num.decl)) return null;
      return {
        pofs: "NUM",
        num: {
          decl: part.num.decl,
          cs: qual.num.cs,
          number: qual.num.number,
          gender: qual.num.gender,
          sort: qual.num.sort,
        },
      };
    case "ADV": {
      if (part.pofs !== "ADV") return null;
      // Ada derives comparison from stem key when dict entry has co=X.
      // This ensures "amare" (stem1, key=1) only matches POS, not COMP/SUPER.
      const co = part.adv.co !== "X" ? part.adv.co : advCompFromKey(stemKey);
      if (co !== qual.adv.comparison && qual.adv.comparison !== "X") return null;
      return { pofs: "ADV", adv: { comparison: co } };
    }
    case "V":
      if (part.pofs !== "V") return null;
      if (!decnsCompatible(qual.verb.con, part.v.con)) return null;
      return {
        pofs: "V",
        verb: {
          con: part.v.con,
          tenseVoiceMood: qual.verb.tenseVoiceMood,
          person: qual.verb.person,
          number: qual.verb.number,
        },
      };
    case "VPAR":
      if (part.pofs !== "V") return null;
      if (!decnsCompatible(qual.vpar.con, part.v.con)) return null;
      return {
        pofs: "VPAR",
        vpar: {
          con: part.v.con,
          cs: qual.vpar.cs,
          number: qual.vpar.number,
          gender: qual.vpar.gender,
          tenseVoiceMood: qual.vpar.tenseVoiceMood,
        },
      };
    case "SUPINE":
      if (part.pofs !== "V") return null;
      if (!decnsCompatible(qual.supine.con, part.v.con)) return null;
      return {
        pofs: "SUPINE",
        supine: {
          con: part.v.con,
          cs: qual.supine.cs,
          number: qual.supine.number,
          gender: qual.supine.gender,
        },
      };
    case "PREP":
      return part.pofs === "PREP" ? qual : null;
    case "CONJ":
      return part.pofs === "CONJ" ? qual : null;
    case "INTERJ":
      return part.pofs === "INTERJ" ? qual : null;
    default:
      /* v8 ignore next */
      return qual;
  }
}

// ---------------------------------------------------------------------------
// Wildcard resolution — Ada's Reduce_Stem_List
//
// When an inflection record has wildcard values (gender C/X, declension 0),
// resolve them from the dictionary entry. This produces output like
// "N 1 1 NOM S F" (with dictionary gender F) instead of "N 1 1 NOM S C".
// ---------------------------------------------------------------------------

/** Ada's Adj_Comp_From_Key: stem key → adjective comparison level. */
const ADJ_COMP_FROM_KEY: Record<number, Comparison> = {
  0: "POS",
  1: "POS",
  2: "POS",
  3: "COMP",
  4: "SUPER",
};
function adjCompFromKey(key: StemKey): Comparison {
  return ADJ_COMP_FROM_KEY[key] ?? "X";
}

/** Ada's Adv_Comp_From_Key: stem key → adverb comparison level. */
const ADV_COMP_FROM_KEY: Record<number, Comparison> = { 1: "POS", 2: "COMP", 3: "SUPER" };
function advCompFromKey(key: StemKey): Comparison {
  return ADV_COMP_FROM_KEY[key] ?? "X";
}

// ---------------------------------------------------------------------------
// Main word analysis entry point
// ---------------------------------------------------------------------------

/**
 * Analyze a single Latin word: find all possible dictionary entries and
 * their inflections. Expects lowercase input.
 */
export function analyzeWord(
  word: string,
  inflectionIndex: InflectionIndex,
  dictIndex: DictionaryIndex,
): ParseResult[] {
  const pairs = runInflections(word, inflectionIndex);
  return searchDictionaries(pairs, dictIndex);
}
