import { describe, expect, it } from "vitest";
import { createEngine } from "../../src/node";

/**
 * Ada compatibility tests — comparing our output line-by-line against the
 * original Ada Whitaker's Words expected output.
 *
 * Each test asserts exact inflection lines, dictionary forms, and meanings
 * as produced by the Ada reference implementation.
 */

const engine = createEngine();

/** Helper: split formatWord output into non-empty trimmed lines. */
function outputLines(word: string): string[] {
  return engine
    .formatWord(word)
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);
}

/** The word's output lines, blank lines kept. */
function rawLines(word: string): string[] {
  return engine
    .formatWord(word)
    .split("\n")
    .map((l) => l.trimEnd());
}

/** The run of `count` lines starting at the first line that starts with `first`. */
function block(word: string, first: string, count: number): string[] {
  const lines = outputLines(word);
  const start = lines.findIndex((l) => l.startsWith(first));
  expect(start).toBeGreaterThanOrEqual(0);
  return lines.slice(start, start + count);
}

// ---------------------------------------------------------------------------
// Aeneid Book IV, line 1: "at regina gravi iamdudum saucia cura"
// Ada expected from test/01_aeneid/expected.txt
// ---------------------------------------------------------------------------

describe("ada-compat: at", () => {
  it("matches Ada output exactly", () => {
    const lines = outputLines("at");
    expect(lines).toContainEqual("at                   CONJ");
    expect(lines).toContainEqual("at  CONJ   [XXXAO]");
    expect(lines).toContainEqual(expect.stringContaining("but, but on the other hand"));
  });
});

describe("ada-compat: regina", () => {
  // Ada: regin.a N 1 1 NOM/VOC/ABL S F, regina/reginae N (1st) F [XXXAX], queen;
  it("matches Ada inflection lines", () => {
    const lines = outputLines("regina");
    expect(lines).toContainEqual("regin.a              N      1 1 NOM S F");
    expect(lines).toContainEqual("regin.a              N      1 1 VOC S F");
    expect(lines).toContainEqual("regin.a              N      1 1 ABL S F");
  });

  it("matches Ada dictionary form and meaning", () => {
    const lines = outputLines("regina");
    expect(lines).toContainEqual("regina, reginae  N (1st) F   [XXXAX]");
    expect(lines).toContainEqual(expect.stringContaining("queen"));
  });
});

describe("ada-compat: gravi", () => {
  // Ada: grav.i ADJ 3 2 DAT/ABL S X POS, gravis/grave/gravior/gravissimus ADJ [XXXAX]
  it("matches Ada inflection lines", () => {
    const lines = outputLines("gravi");
    expect(lines).toContainEqual("grav.i               ADJ    3 2 DAT S X POS");
    expect(lines).toContainEqual("grav.i               ADJ    3 2 ABL S X POS");
  });

  it("matches Ada dictionary form with comparative/superlative", () => {
    const lines = outputLines("gravi");
    expect(lines).toContainEqual(
      "gravis, grave, gravior -or -us, gravissimus -a -um  ADJ   [XXXAX]",
    );
    expect(lines).toContainEqual(expect.stringContaining("heavy; painful; important; serious"));
  });
});

describe("ada-compat: iamdudum", () => {
  // Ada: iamdudum ADV POS, jamdudum ADV [XXXBL]
  it("matches Ada output exactly", () => {
    const lines = outputLines("iamdudum");
    expect(lines).toContainEqual("iamdudum             ADV    POS");
    expect(lines).toContainEqual("jamdudum  ADV   [XXXBL]");
    expect(lines).toContainEqual(expect.stringContaining("long ago/before/since"));
    // Should NOT have extra ADV variants
    expect(lines).not.toContainEqual(expect.stringContaining("ADV    X"));
    expect(lines).not.toContainEqual(expect.stringContaining("ADV    COMP"));
    expect(lines).not.toContainEqual(expect.stringContaining("ADV    SUPER"));
  });
});

describe("ada-compat: saucia", () => {
  // Ada: sauci.a ADJ 1 1 NOM/VOC/ABL S F POS + NOM/VOC/ACC P N POS,
  //      saucius/saucia/saucium ADJ [XXXBX], wounded;
  //      sauci.a V 1 1 PRES ACTIVE IMP 2 S, saucio/sauciare V (1st) [XXXDX]
  it("matches Ada ADJ inflection lines", () => {
    const lines = outputLines("saucia");
    expect(lines).toContainEqual("sauci.a              ADJ    1 1 NOM S F POS");
    expect(lines).toContainEqual("sauci.a              ADJ    1 1 VOC S F POS");
    expect(lines).toContainEqual("sauci.a              ADJ    1 1 ABL S F POS");
    expect(lines).toContainEqual("sauci.a              ADJ    1 1 NOM P N POS");
    expect(lines).toContainEqual("sauci.a              ADJ    1 1 VOC P N POS");
    expect(lines).toContainEqual("sauci.a              ADJ    1 1 ACC P N POS");
  });

  it("matches Ada ADJ dictionary form", () => {
    const lines = outputLines("saucia");
    expect(lines).toContainEqual("saucius, saucia, saucium  ADJ   [XXXBX]");
    expect(lines).toContainEqual(expect.stringContaining("wounded; ill, sick"));
  });

  it("matches Ada V inflection", () => {
    const lines = outputLines("saucia");
    expect(lines).toContainEqual("sauci.a              V      1 1 PRES ACTIVE  IMP 2 S");
    expect(lines).toContainEqual(
      "saucio, sauciare, sauciavi, sauciatus  V (1st)   [XXXDX]    lesser",
    );
    expect(lines).toContainEqual(expect.stringContaining("wound, hurt; gash, stab"));
  });
});

describe("ada-compat: cura", () => {
  // Ada: cur.a N 1 1 NOM/VOC/ABL S F, cura/curae N (1st) F [XXXAO]
  //      cur.a V 1 1 PRES ACTIVE IMP 2 S, curo/curare V (1st) [XXXAO]
  it("matches Ada N inflection lines", () => {
    const lines = outputLines("cura");
    expect(lines).toContainEqual("cur.a                N      1 1 NOM S F");
    expect(lines).toContainEqual("cur.a                N      1 1 VOC S F");
    expect(lines).toContainEqual("cur.a                N      1 1 ABL S F");
  });

  it("matches Ada N dictionary form", () => {
    const lines = outputLines("cura");
    expect(lines).toContainEqual("cura, curae  N (1st) F   [XXXAO]");
    expect(lines).toContainEqual(expect.stringContaining("concern, worry, anxiety"));
  });

  it("matches Ada V inflection", () => {
    const lines = outputLines("cura");
    expect(lines).toContainEqual("cur.a                V      1 1 PRES ACTIVE  IMP 2 S");
    expect(lines).toContainEqual("curo, curare, curavi, curatus  V (1st)   [XXXAO]");
  });
});

// ---------------------------------------------------------------------------
// "rem acu tetigisti" — the original smoke test (test/expected.txt)
// ---------------------------------------------------------------------------

describe("ada-compat: rem", () => {
  it("matches Ada output", () => {
    const lines = outputLines("rem");
    expect(lines).toContainEqual("r.em                 N      5 1 ACC S F");
    expect(lines).toContainEqual("res, rei  N (5th) F   [XXXAX]");
    expect(lines).toContainEqual(expect.stringContaining("thing; event/affair/business"));
  });
});

describe("ada-compat: tetigisti", () => {
  it("matches Ada output", () => {
    const lines = outputLines("tetigisti");
    expect(lines).toContainEqual("tetig.isti           V      3 1 PERF ACTIVE  IND 2 S");
    expect(lines).toContainEqual("tango, tangere, tetigi, tactus  V (3rd)   [XXXAX]");
    expect(lines).toContainEqual(
      expect.stringContaining("touch, strike; border on, influence; mention"),
    );
  });
});

// ---------------------------------------------------------------------------
// "nullius" — test/02_ius/expected.txt
// ---------------------------------------------------------------------------

describe("ada-compat: nullius", () => {
  it("matches Ada inflection", () => {
    const lines = outputLines("nullius");
    expect(lines).toContainEqual("null.ius             ADJ    1 3 GEN S X POS");
  });

  it("matches Ada meaning", () => {
    const lines = outputLines("nullius");
    expect(lines).toContainEqual(expect.stringContaining("no; none, not any"));
  });
});

// ---------------------------------------------------------------------------
// "luce" — verb with zzz stem (no supine)
// Ada: luco, lucere, luxi, -  V (2nd)
// ---------------------------------------------------------------------------

describe("ada-compat: luce", () => {
  it("matches Ada N 2 result (lucus)", () => {
    const lines = outputLines("luce");
    expect(lines).toContainEqual("luc.e                N      2 1 VOC S M");
    expect(lines).toContainEqual("lucus, luci  N (2nd) M   [XXXAX]");
    expect(lines).toContainEqual(expect.stringContaining("grove; sacred grove"));
  });

  it("matches Ada V result with - for missing stem (luceo)", () => {
    const lines = outputLines("luce");
    expect(lines).toContainEqual("luc.e                V      2 1 PRES ACTIVE  IMP 2 S");
    // Ada shows "luceo" (2nd conj -eo), "luxi, -" for missing supine stem
    expect(lines).toContainEqual(expect.stringContaining("luceo, lucere, luxi, -  V (2nd)"));
    expect(lines).not.toContainEqual(expect.stringContaining("zzz"));
  });

  it("matches Ada N 3 result (lux)", () => {
    const lines = outputLines("luce");
    expect(lines).toContainEqual("luc.e                N      3 1 ABL S F");
    expect(lines).toContainEqual("lux, lucis  N (3rd) F   [XXXAX]");
    expect(lines).toContainEqual(expect.stringContaining("light, daylight"));
  });
});

// ---------------------------------------------------------------------------
// "multus" — adj with zzz comparative stem, noun with zzz stem1
// Ada: multus, multa -um, -, plurimus -a -um  ADJ
//      -, multae  N (1st) F
// ---------------------------------------------------------------------------

describe("ada-compat: multus", () => {
  it("ADJ dictionary form shows - for missing comparative stem", () => {
    const lines = outputLines("multus");
    // zzz comp stem → "-"
    expect(lines).toContainEqual(expect.stringContaining("-, plurimus -a -um  ADJ"));
    expect(lines).not.toContainEqual(expect.stringContaining("zzz"));
  });

  it("multa: the ABL S of -, multae, as Ada has no plural-only filter (expected:129)", () => {
    const lines = outputLines("multa");
    const form = lines.indexOf("-, multae  N (1st) F   [XXXDX]    lesser");
    expect(form).toBeGreaterThan(0);
    expect(lines.slice(form - 1, form + 2)).toEqual([
      "mult.a               N      1 1 ABL S F",
      "-, multae  N (1st) F   [XXXDX]    lesser",
      "many women (pl.);",
    ]);
  });

  // DICTLINE.GEN's many things has stem 1 "mult", as in Ada: its "much" is
  // singular, so multum is also NOM and VOC S
  it("multa: under multum, multi, as in Ada (expected:107-130)", () => {
    expect(outputLines("multa")).toEqual([
      "mult.a               N      1 1 NOM S F",
      "mult.a               N      1 1 VOC S F",
      "mult.a               N      1 1 ABL S F",
      "multa, multae  N (1st) F   [XLXCO]",
      "fine; penalty; penalty involving property (livestock, later money);",
      "mult.a               N      2 2 NOM P N",
      "mult.a               N      2 2 VOC P N",
      "mult.a               N      2 2 ACC P N",
      "multum, multi  N (2nd) N   [XXXDX]    lesser",
      "many things (pl.); much; many;",
      "mult.a               V      1 1 PRES ACTIVE  IMP 2 S",
      "multo, multare, multavi, multatus  V (1st) TRANS   [XLXCO]",
      "punish, fine; extract as forfeit; sentence to pay;",
      "mult.a               ADJ    1 1 NOM S F POS",
      "mult.a               ADJ    1 1 VOC S F POS",
      "mult.a               ADJ    1 1 ABL S F POS",
      "mult.a               ADJ    1 1 NOM P N POS",
      "mult.a               ADJ    1 1 VOC P N POS",
      "mult.a               ADJ    1 1 ACC P N POS",
      "multus, multa -um, -, plurimus -a -um  ADJ   [XXXAX]",
      "much, many, great, many a; large, intense, assiduous; tedious;",
      "mult.a               N      1 1 ABL S F",
      "-, multae  N (1st) F   [XXXDX]    lesser",
      "many women (pl.);",
    ]);
  });

  it("multum: NOM, VOC and ACC S of multum, multi (latin-words.com)", () => {
    expect(block("multum", "mult.um              N      2 2", 5)).toEqual([
      "mult.um              N      2 2 NOM S N",
      "mult.um              N      2 2 VOC S N",
      "mult.um              N      2 2 ACC S N",
      "multum, multi  N (2nd) N   [XXXDX]    lesser",
      "many things (pl.); much; many;",
    ]);
  });

  it("equus: no neuter ACC S for masculine noun", () => {
    const lines = outputLines("equus");
    expect(lines).toContainEqual(expect.stringContaining("NOM S M"));
    // ACC S N should be filtered — equus is masculine, not neuter
    expect(lines.some((l) => l.includes("ACC S N"))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// zzz placeholder handling across all POS types
// ---------------------------------------------------------------------------

describe("ada-compat: zzz stem placeholder", () => {
  it("never appears in formatted output", () => {
    // Words known to have zzz stems
    const words = ["luce", "multus", "bonus", "possum"];
    for (const word of words) {
      const output = engine.formatWord(word);
      expect(output, `"${word}" should not contain zzz`).not.toContain("zzz");
    }
  });
});

// ---------------------------------------------------------------------------
// Wildcard resolution correctness
// ---------------------------------------------------------------------------

describe("ada-compat: wildcard resolution", () => {
  it("resolves gender C→F from dictionary (regina)", () => {
    const output = engine.formatWord("regina");
    expect(output).toContain("NOM S F");
    expect(output).not.toContain("NOM S C");
  });

  it("resolves declension variant 0→2 from dictionary (gravi)", () => {
    const output = engine.formatWord("gravi");
    expect(output).toContain("ADJ    3 2");
    expect(output).not.toContain("ADJ    3 0");
  });

  it("resolves verb conjugation 0 0→3 1 from dictionary (tetigisti)", () => {
    const output = engine.formatWord("tetigisti");
    expect(output).toContain("V      3 1 PERF");
  });

  it("resolves VPAR conjugation from dictionary (amatum)", () => {
    const output = engine.formatWord("amatum");
    expect(output).toContain("VPAR   1 1");
  });

  it("resolves ADV comparison from stem key (iamdudum)", () => {
    const output = engine.formatWord("iamdudum");
    expect(output).toContain("ADV    POS");
    expect(output).not.toContain("ADV    X");
  });
});

// ---------------------------------------------------------------------------
// Syncope — syncopated perfect verb forms
// ---------------------------------------------------------------------------

describe("ada-compat: syncope", () => {
  it("sociare: shows syncope r => v.r for syncopated perfect", () => {
    const lines = outputLines("sociare");
    // Standard present results
    expect(lines).toContainEqual("soci.are             V      1 1 PRES ACTIVE  INF 0 X");
    // Syncope annotation
    expect(lines).toContainEqual("Syncope   r => v.r");
    expect(lines).toContainEqual("Syncopated perfect often drops the 'v' and contracts vowel");
    // Expanded perfect form
    expect(lines).toContainEqual("sociav.ere           V      1 1 PERF ACTIVE  IND 3 P");
  });

  it("audisti: shows syncope s => vis for 4th conjugation", () => {
    const lines = outputLines("audisti");
    expect(lines).toContainEqual("Syncope   s => vis");
    expect(lines).toContainEqual("audiv.isti           V      4 1 PERF ACTIVE  IND 2 S");
    expect(lines).toContainEqual(expect.stringContaining("audio, audire, audivi, auditus"));
  });

  it("noris: the syncope reads it, so no suffix is tried (expected:1746)", () => {
    expect(outputLines("noris")).toEqual([
      "Syncope   r => v.r",
      "Syncopated perfect often drops the 'v' and contracts vowel",
      "nov.eris             V      3 1 PERF ACTIVE  SUB 2 S",
      "nov.eris             V      3 1 FUTP ACTIVE  IND 2 S",
      "nosco, noscere, novi, notus  V (3rd) TRANS   [XXXAO]",
      "get to know; learn, find out; become cognizant of/acquainted/familiar with;",
      "examine, study, inspect; try (case); recognize, accept as valid/true; recall;",
      "nov.eris             V      1 1 PRES PASSIVE SUB 2 S",
      "novo, novare, novavi, novatus  V (1st)   [XXXDX]    lesser",
      "make new, renovate; renew, refresh, change;",
      "nov.eris             V      3 1 PERF ACTIVE  SUB 2 S",
      "nov.eris             V      3 1 FUTP ACTIVE  IND 2 S",
      "novi, novisse, notus  V (3rd) PERFDEF   [XXXDX]    lesser",
      "know, know of; know how, be able (to); experience;  (PERF form, PRES force);",
      "know; be familiar/acquainted/conversant with/aware of; accept, recognize;",
    ]);
  });

  it("petisti: shows syncope s => vis for peto", () => {
    const lines = outputLines("petisti");
    expect(lines).toContainEqual("Syncope   s => vis");
    expect(lines).toContainEqual("petiv.isti           V      3 1 PERF ACTIVE  IND 2 S");
    expect(lines).toContainEqual(expect.stringContaining("peto, petere, petivi, petitus"));
  });

  it("trii: a syncope whose last reading isn't a perfect fails, so tri- reads it (latin-words.com)", () => {
    // trivi's last reading, by dictionary line, is trivium's N; Ada's Syncope
    // checks only that one, so it tries the prefixes
    expect(outputLines("trii")).toEqual([
      "tri                  PREFIX",
      "three; (also used to represent many times, persistant, extreme, gross);",
      "i                    V      6 1 PRES ACTIVE  IMP 2 S",
      "eo, ire, ivi(ii), itus  V   [XXXAX]",
      "go, walk; march, advance; pass; flow; pass (time); ride; sail;",
      "i                    PRON   4 2 NOM S M",
      "i                    PRON   4 2 NOM S N",
      "i                    PRON   4 2 ACC S N",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
  });

  it("cihi: so does a trick's, civi ending in civis: Ada has it UNKNOWN (latin-words.com)", () => {
    expect(outputLines("cihi")).toEqual([]);
  });

  it("curare: shows syncope for syncopated curavere", () => {
    const lines = outputLines("curare");
    expect(lines).toContainEqual("Syncope   r => v.r");
    expect(lines).toContainEqual("curav.ere            V      1 1 PERF ACTIVE  IND 3 P");
  });

  it("only accepts perfect-system verbs (key=3)", () => {
    const a = engine.parseWord("sociare");
    expect(a.syncopeResult).not.toBeNull();
    if (a.syncopeResult) {
      for (const r of a.syncopeResult.results) {
        expect(r.ir.qual.pofs).toBe("V");
        expect(r.ir.key).toBe(3);
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Two-word splitting — final fallback
// ---------------------------------------------------------------------------

describe("ada-compat: two-word splitting", () => {
  it("iarbas: found as proper name (DICTLINE.SUP)", () => {
    const lines = outputLines("iarbas");
    expect(lines).toContainEqual(expect.stringContaining("Iarbas"));
  });

  it("annam: two words an + nam, as a prefix takes no CONJ (latin-words.com)", () => {
    expect(outputLines("annam")).toEqual([
      "Two words",
      "May be 2 words combined (an+nam) If not obvious, probably incorrect",
      "an                   CONJ",
      "an  CONJ   [XXXCO]",
      "can it be that (introduces question expecting negative answer/further question)",
      "whether; (utrum ... an = whether ... or); or; either;",
      "nam                  CONJ",
      "nam  CONJ   [XXXAX]",
      "for, on the other hand; for instance;",
    ]);
  });

  it("hecate: found as proper name (DICTLINE.SUP)", () => {
    const lines = outputLines("hecate");
    expect(lines).toContainEqual(expect.stringContaining("Hecate"));
  });

  it("does not split words with valid standard results", () => {
    const a = engine.parseWord("regina");
    expect(a.twoWordResult).toBeNull();
  });
});

describe("ada-compat: a prefix takes only words of its root", () => {
  it("echois: no e + chois, as e takes only verbs (latin-words.com: UNKNOWN)", () => {
    expect(outputLines("echois")).toEqual([]);
  });

  it("persensit: only the verb's per, not the adjective's (aeneid-expected.txt)", () => {
    expect(outputLines("persensit")).toEqual([
      "per                  PREFIX",
      "- through, thoroughly, completely, very; adds to the force of the verb;",
      "sens.it              V      4 1 PERF ACTIVE  IND 3 S",
      "sentio, sentire, sensi, sensus  V (4th)   [XXXAX]",
      "perceive, feel, experience; think, realize, see, understand;",
    ]);
  });

  it("combe: no com + be, as a prefix takes no INTERJ (latin-words.com: UNKNOWN)", () => {
    expect(outputLines("combe")).toEqual([]);
  });

  it("abscn: no abs + Cn., as a prefix takes no abbreviation (latin-words.com: UNKNOWN)", () => {
    expect(outputLines("abscn")).toEqual([]);
  });

  it("ambibat: only amb, the first prefix that reads (latin-words.com)", () => {
    expect(outputLines("ambibat")).toEqual([
      "amb                  PREFIX",
      "around, round about; having two;",
      "i.bat                V      6 1 IMPF ACTIVE  IND 3 S",
      "eo, ire, ivi(ii), itus  V   [XXXAX]",
      "go, walk; march, advance; pass; flow; pass (time); ride; sail;",
    ]);
  });

  it("peralbo: only per (ADJ), listed before per (V), with albus alone (latin-words.com)", () => {
    expect(outputLines("peralbo")).toEqual([
      "per                  PREFIX",
      "very -, - completely, - thoroughly;",
      "alb.o                ADJ    1 1 DAT S M POS",
      "alb.o                ADJ    1 1 DAT S N POS",
      "alb.o                ADJ    1 1 ABL S M POS",
      "alb.o                ADJ    1 1 ABL S N POS",
      "albus, alba -um, albior -or -us, albissimus -a -um  ADJ   [XXXAO]",
      "white, pale, fair, hoary, gray; bright, clear; favorable, auspicious, fortunate",
    ]);
  });

  it("siquis: si, a PACK prefix, still takes the qu- pronouns (latin-words.com)", () => {
    const lines = outputLines("siquis");
    expect(lines[0]).toBe("si                   PREFIX");
    expect(lines).toContainEqual("qu.is                PRON   1 0 DAT P X");
  });

  it("sicui: so do the cu- pronouns, as short as three letters (latin-words.com)", () => {
    // Ada prints the pronoun's meanings without the port's headwords (#41)
    const lines = outputLines("sicui");
    expect(lines.slice(0, 3)).toEqual([
      "si                   PREFIX",
      "if, when, in so much, even if (assumed fact/wish/unfinished, w/qui);",
      "cu.i                 PRON   1 0 DAT S X",
    ]);
  });

  it("svperamo, circvmamo: a prefix's u matches a v after its first letter (latin-words.com)", () => {
    const amo = [
      "am.o                 V      1 1 PRES ACTIVE  IND 1 S",
      "amo, amare, amavi, amatus  V (1st)   [XXXAO]",
      "love, like; fall in love with; be fond of; have a tendency to;",
    ];
    expect(outputLines("svperamo")).toEqual([
      "super                PREFIX",
      "super-, over, above, upon; from above; over and above;",
      ...amo,
    ]);
    expect(outputLines("circvmamo")).toEqual([
      "circum               PREFIX",
      "- around, about, near;",
      ...amo,
    ]);
  });
});

describe("ada-compat: the entries a suffix takes", () => {
  it("cuare: no cu + -ar-, as a suffix takes no qu- pronoun or packon (latin-words.com: UNKNOWN)", () => {
    expect(outputLines("cuare")).toEqual([]);
  });

  it("augum, rrimus: no Aug. + -um, R. + -ri-, as a suffix takes no abbreviation (latin-words.com: UNKNOWN)", () => {
    expect(outputLines("augum")).toEqual([]);
    expect(outputLines("rrimus")).toEqual([]);
  });

  it("nostrius: the -ius comparative takes ADJ endings of keys 1 and 2, the -ius adverb no blank ending (latin-words.com)", () => {
    expect(outputLines("nostrius")).toEqual([
      "i                    SUFFIX",
      "-er, makes adjective comparative;",
      "nostri.us            ADJ    0 0 NOM S N COMP",
      "nostri.us            ADJ    0 0 VOC S N COMP",
      "nostri.us            ADJ    0 0 ACC S N COMP",
      "noster, nostra, nostrum  ADJ   [XXXAX]",
      "our;",
    ]);
  });

  it("labentius: no labent + -ius adverb, so Two words (latin-words.com)", () => {
    expect(outputLines("labentius")).toEqual([
      "Two words",
      "May be 2 words combined (labent+ius) If not obvious, probably incorrect",
      "ius                  N      3 2 NOM S N",
      "ius                  N      3 2 VOC S N",
      "ius                  N      3 2 ACC S N",
      "jus, juris  N (3rd) N   [XXXDO]    lesser",
      "gravy; broth; soup; sauce;",
      "law; legal system; code; right; duty; justice; court; binding decision; oath;",
      "lab.ent              V      1 1 PRES ACTIVE  SUB 3 P",
      "labo, labare, labavi, labatus  V (1st)   [XXXAX]",
      "totter, be ready to fall; begin to sink; give way; waver, decline, sink; err;",
    ]);
  });

  it("vvtum: vvt ends in -ut-, as a suffix is cut with u and v alike (latin-words.com)", () => {
    const vvtum = [
      "vvt.um               ADJ    1 1 NOM S N POS",
      "vvt.um               ADJ    1 1 VOC S N POS",
      "vvt.um               ADJ    1 1 ACC S M POS",
      "vvt.um               ADJ    1 1 ACC S N POS",
    ];
    expect(outputLines("vvtum")).toEqual([
      "ut                   SUFFIX",
      "-ed, having, having a, provided with; -able;",
      ...vvtum,
      "vis, vis  N (3rd) F   [XXXAX]",
      "strength (sg. only), force, power, might, violence;",
      "t                    SUFFIX",
      "-ed, having, having a, provided with; -able;",
      ...vvtum,
      "uva, uvae  N (1st) F   [XXXBX]",
      "grape;",
    ]);
  });
});

// ---------------------------------------------------------------------------
// Comprehensive word output checks — tricks, syncope, slury, tackons
// ---------------------------------------------------------------------------
describe("word output checks", () => {
  it("hamavit: flip trick ham→am, finds amo", () => {
    const lines = outputLines("hamavit");
    expect(lines).toContainEqual("Word mod ham/am");
    expect(lines).toContainEqual(expect.stringContaining("amo, amare"));
    expect(lines).toContainEqual(expect.stringContaining("love"));
  });

  it("audistis: syncope, finds audio PERF", () => {
    const lines = outputLines("audistis");
    expect(lines).toContainEqual(expect.stringContaining("Syncope"));
    expect(lines).toContainEqual(expect.stringContaining("audio, audire"));
    expect(lines).toContainEqual(expect.stringContaining("PERF ACTIVE"));
  });

  it("esse: no syncope, as a form of sum reads it (latin-words.com)", () => {
    const lines = outputLines("esse");
    expect(lines).toContainEqual(".esse                V      5 1 PRES ACTIVE  INF 0 X");
    expect(lines).not.toContainEqual(expect.stringContaining("Syncope"));
    expect(lines).not.toContainEqual(expect.stringContaining("ev.isse"));
  });

  it("predam: flip_flop slur pre→prae, finds praeda", () => {
    const lines = outputLines("predam");
    expect(lines).toContainEqual(expect.stringContaining("Slur"));
    expect(lines).toContainEqual(expect.stringContaining("praeda"));
    expect(lines).toContainEqual(expect.stringContaining("booty"));
  });

  it("dixti: syncope s/x, finds dico PERF", () => {
    const lines = outputLines("dixti");
    expect(lines).toContainEqual(expect.stringContaining("Syncope"));
    expect(lines).toContainEqual(expect.stringContaining("dico, dicere"));
    expect(lines).toContainEqual(expect.stringContaining("PERF ACTIVE"));
  });

  it("ammoverunt: no slur, as the word itself reads (latin-words.com)", () => {
    expect(outputLines("ammoverunt")).toEqual([
      "ammov.erunt          V      2 1 PERF ACTIVE  IND 3 P",
      "ammoveo, ammovere, ammovi, ammotus  V (2nd) TRANS   [XXXAO]",
      "move up, bring up/near; lean on, conduct; draw near, approach; apply, add;",
    ]);
  });

  it("admorunt: the slur tries syncope too, and Ada explains syncope once (latin-words.com)", () => {
    expect(outputLines("admorunt")).toEqual([
      "Slur ad/a~",
      "An initial 'ad' may be rendered by a~",
      "Syncope   r => v.r",
      "Syncopated perfect often drops the 'v' and contracts vowel",
      "ammov.erunt          V      2 1 PERF ACTIVE  IND 3 P",
      "ammoveo, ammovere, ammovi, ammotus  V (2nd) TRANS   [XXXAO]",
      "move up, bring up/near; lean on, conduct; draw near, approach; apply, add;",
      "Syncope   r => v.r",
      "admov.erunt          V      2 1 PERF ACTIVE  IND 3 P",
      "admoveo, admovere, admovi, admotus  V (2nd) TRANS   [XXXAO]",
      "move up, bring up/near; lean on, conduct; draw near, approach; apply, add;",
    ]);
  });

  it("ossequor: no slur o~ → ob, which Ada's Slur never takes, so Two words (latin-words.com)", () => {
    expect(outputLines("ossequor")).toEqual([
      "Two words",
      "May be 2 words combined (os+sequor) If not obvious, probably incorrect",
      "os                   N      3 2 NOM S N",
      "os                   N      3 2 VOC S N",
      "os                   N      3 2 ACC S N",
      "os, oris  N (3rd) N   [XXXAX]",
      "mouth, speech, expression; face; pronunciation;",
      "os, ossis  N (3rd) N   [XXXBX]",
      "bone; (implement, gnawed, dead); kernel (nut); heartwood (tree); stone (fruit);",
      "os, ossuis  N (3rd) N   [XXXDX]    lesser",
      "bones (pl.); (dead people);",
      "sequ.or              V      3 1 PRES         IND 1 S",
      "sequor, sequi, secutus sum  V (3rd) DEP   [XXXAO]",
      "follow; escort/attend/accompany; aim at/reach after/strive for/make for/seek;",
      "support/back/side with; obey, observe; pursue/chase; range/spread over; attain;",
    ]);
  });

  it("serasti, corasse: a slur's syncope shows the word's own syncope's explanation, blank as it reads nothing (latin-words.com)", () => {
    // Syncope resets the one explanation (Xp.Yyy_Meaning, tricks.adb:78),
    // and Pass runs the word's own syncope after the slur (parse.adb:658-672)
    expect(rawLines("serasti")).toEqual([
      "Word mod se/ce",
      "An initial 'se' may be rendered by 'ce'",
      "Syncope   s => vis",
      "",
      "cerav.isti           V      1 1 PERF ACTIVE  IND 2 S",
      "cero, cerare, ceravi, ceratus  V (1st) TRANS   [XXXFO]    veryrare",
      "smear/coat with wax;",
    ]);
    expect(rawLines("corasse")).toEqual([
      "Word mod co/con",
      "An initial 'co' may be rendered by 'con'",
      "Syncope s/x => +is",
      "",
      "conras.isse          V      3 1 PERF ACTIVE  INF 0 X",
      "conrado, conradere, conrasi, conrasus  V (3rd) TRANS   [XXXCO]",
      "rake/sweep/draw together; amass with difficulty, scrape together; scrape off;",
    ]);
  });

  it("inpure: no prefixes, as the slur reads the word (latin-words.com)", () => {
    expect(outputLines("inpure")).toEqual([
      "Word mod inp/imp",
      "An initial 'inp' may be rendered by 'imp'",
      "impur.e              ADJ    1 1 VOC S M POS",
      "impurus, impura, impurum  ADJ   [XXXDX]    lesser",
      "unclean, filthy, foul; impure; morally foul;",
      "impure               ADV    POS",
      "impure, impurius, impurissime  ADV   [XXXDX]    lesser",
      "basely, shamefully, vilely, infamously; impurely;",
    ]);
  });

  it("comiugis, collere: the slur's flop keeps the flip's explanation (latin-words.com)", () => {
    // Try_Slury's Flip_Flop explains X2 => X1 as "X1 may be rendered by X2"
    // too (tricks.adb:917-921), where Try_Tricks' says "X2 ... by X1".
    expect(outputLines("comiugis").slice(0, 2)).toEqual([
      "Word mod com/con",
      "An initial 'con' may be rendered by 'com'",
    ]);
    expect(outputLines("collere").slice(0, 2)).toEqual([
      "Word mod coll/conl",
      "An initial 'conl' may be rendered by 'coll'",
    ]);
  });

  it("ludica: suffix stripping ic, finds ludus", () => {
    const lines = outputLines("ludica");
    expect(lines).toContainEqual(expect.stringContaining("SUFFIX"));
    expect(lines).toContainEqual(expect.stringContaining("ludus, ludi"));
    expect(lines).toContainEqual(expect.stringContaining("game"));
  });

  it("ludica: only the six correct ADJ 1 1 forms (no spurious accusative singular)", () => {
    // The "ic" suffix forms a 1st/2nd-declension adjective, so the suffix's
    // target (ADJ 1 1) acts as the part-entry the inflections are matched and
    // resolved against — exactly as the dictionary search does. Endings from
    // other declensions (ADJ 2 3 VOC/ABL S, ADJ 3 6 ACC S C) must not leak
    // through, and the surviving endings resolve to the target's "1 1": there
    // is no accusative-singular "ludica" (that would be "ludicam"); the only
    // legitimate "-a" accusative is the neuter plural.
    const lines = outputLines("ludica");
    const adjForms = lines.filter((l) => l.startsWith("ludic.a") && l.includes("ADJ"));
    const unique = [...new Set(adjForms)].sort();
    expect(unique).toEqual([
      "ludic.a              ADJ    1 1 ABL S F POS",
      "ludic.a              ADJ    1 1 ACC P N POS",
      "ludic.a              ADJ    1 1 NOM P N POS",
      "ludic.a              ADJ    1 1 NOM S F POS",
      "ludic.a              ADJ    1 1 VOC P N POS",
      "ludic.a              ADJ    1 1 VOC S F POS",
    ]);
    // Defensive: no accusative singular survives under any declension.
    for (const form of adjForms) {
      expect(form).not.toContain("ACC S");
    }
  });

  it("pelagum: shows 'uncommon' inflection frequency tag", () => {
    const output = engine.formatWord("pelagum");
    expect(output).toContain("uncommon");
    expect(output).toContain("GEN P");
  });

  it("quidam: PACKON dam + qui (certain)", () => {
    const a = engine.parseWord("quidam");
    expect(a.addonResults.length).toBeGreaterThan(0);
    const packon = a.addonResults.find((ar) => ar.type === "tackon" && ar.addon.word === "dam");
    expect(packon).toBeDefined();
    expect(packon!.addon.mean).toContain("certain");
    // Base results should be PRON/PACK "qui"
    expect(packon!.baseResults.some((r) => r.ir.qual.pofs === "PRON")).toBe(true);
  });

  it("amare ADV: only POS, not COMP/SUPER (stem1 = key 1)", () => {
    const a = engine.parseWord("amare");
    const advResults = a.results.filter((r) => r.ir.qual.pofs === "ADV");
    expect(advResults.length).toBe(1);
    expect(advResults[0]!.ir.qual.adv.comparison).toBe("POS");
  });

  it("amarius ADV: only COMP (stem2 = key 2)", () => {
    const a = engine.parseWord("amarius");
    const advResults = a.results.filter((r) => r.ir.qual.pofs === "ADV");
    expect(advResults.length).toBe(1);
    expect(advResults[0]!.ir.qual.adv.comparison).toBe("COMP");
  });

  it("amarissime ADV: only SUPER (stem3 = key 3)", () => {
    const a = engine.parseWord("amarissime");
    const advResults = a.results.filter((r) => r.ir.qual.pofs === "ADV");
    expect(advResults.length).toBe(1);
    expect(advResults[0]!.ir.qual.adv.comparison).toBe("SUPER");
  });

  it("bene ADV: POS only (stem1 of bene/melius/optime)", () => {
    const a = engine.parseWord("bene");
    const advResults = a.results.filter(
      (r) => r.ir.qual.pofs === "ADV" && r.de.mean.includes("well"),
    );
    expect(advResults.length).toBeGreaterThan(0);
    expect(advResults.every((r) => r.ir.qual.adv.comparison === "POS")).toBe(true);
  });

  it("melius ADV: COMP only", () => {
    const a = engine.parseWord("melius");
    const advResults = a.results.filter(
      (r) => r.ir.qual.pofs === "ADV" && r.de.mean.includes("well"),
    );
    expect(advResults.length).toBeGreaterThan(0);
    expect(advResults.every((r) => r.ir.qual.adv.comparison === "COMP")).toBe(true);
  });

  it("optime ADV: SUPER only", () => {
    const a = engine.parseWord("optime");
    const advResults = a.results.filter(
      (r) => r.ir.qual.pofs === "ADV" && r.de.mean.includes("well"),
    );
    expect(advResults.length).toBeGreaterThan(0);
    expect(advResults.every((r) => r.ir.qual.adv.comparison === "SUPER")).toBe(true);
  });

  it("idem: tackon dem + PRON, no ADJ imus", () => {
    const lines = outputLines("idem");
    expect(lines).toContainEqual(expect.stringContaining("TACKON"));
    expect(lines).toContainEqual(expect.stringContaining("idem, eadem, idem"));
    // Should NOT contain ADJ "imus" results
    expect(lines.some((l) => l.includes("imus"))).toBe(false);
  });

  it("inritata: slur in/i~, finds irrito VPAR", () => {
    const lines = outputLines("inritata");
    expect(lines).toContainEqual(expect.stringContaining("Slur in/i~"));
    expect(lines).toContainEqual(expect.stringContaining("irrito, irritare"));
    expect(lines).toContainEqual(expect.stringContaining("VPAR"));
  });

  it("iritata: medieval double consonant r→rr, finds irrito VPAR", () => {
    const lines = outputLines("iritata");
    expect(lines).toContainEqual("Word mod r -> rr");
    expect(lines).toContainEqual(expect.stringContaining("irrito, irritare"));
    expect(lines).toContainEqual(expect.stringContaining("VPAR"));
  });

  it("lethalis: a suffix comes before the tricks, lethum + -al, not h/ (latin-words.com)", () => {
    expect(outputLines("lethalis")).toEqual([
      "al                   SUFFIX",
      "-al; of a ~, pertaining to a ~, in a condition of ~, in a state of ~;",
      "lethal.is            ADJ    3 2 NOM S C POS",
      "lethal.is            ADJ    3 2 VOC S C POS",
      "lethal.is            ADJ    3 2 GEN S X POS",
      "lethal.is            ADJ    3 2 ACC P C POS",
      "lethum, lethi  N (2nd) N   [XXXES]    uncommon",
      "death; (usu. violent); Death (personified); manner of dying; P:destruction;",
    ]);
  });

  it("adhero: so does a prefix, ad- + herus, not h/ (latin-words.com)", () => {
    expect(outputLines("adhero")).toEqual([
      "ad                   PREFIX",
      "- to, towards, near, for, together (adeo => go to);",
      "her.o                N      2 1 DAT S M",
      "her.o                N      2 1 ABL S M",
      "herus, heri  N (2nd) M   [FXXEE]    Medieval  uncommon",
      "master, lord; owner, proprietor;",
    ]);
  });

  it("aerat: a prefix needs a stem left after it, so not a- + .erat; ae/e reads it (latin-words.com)", () => {
    expect(outputLines("aerat")).toEqual([
      "Word mod ae/e",
      "An initial 'ae' may have replaced usual 'e'",
      ".erat                V      5 1 IMPF ACTIVE  IND 3 S",
      "sum, esse, fui, futurus  V   [XXXAX]",
      "be; exist; (also used to form verb perfect passive tenses) with NOM PERF PPL",
    ]);
  });

  it("aesse: so a- takes edo's readings, not sum's .esse (latin-words.com)", () => {
    expect(outputLines("aesse")).toEqual([
      "a                    PREFIX",
      "- away, off; - aside;",
      "ess.e                VPAR   3 1 VOC S M PERF PASSIVE PPL",
      "edo, edere, edi, essus  V (3rd) TRANS   [XXXCO]",
      "es.se                V      7 3 PRES ACTIVE  INF 0 X      Early",
      "edo, esse, -, -  V TRANS   [XXXCO]",
      "eat/consume/devour; eat away (fire/water/disease); destroy; spend money on food",
    ]);
  });

  it("sivae: a PACK prefix (Ada's tickon) only comes before qu-/cu-, so ae/e reads it (latin-words.com)", () => {
    expect(outputLines("sivae")).toEqual([
      "Word mod ae/e",
      "An internal 'ae' might be rendered by 'e'",
      "sive                 CONJ",
      "sive  CONJ   [XXXAX]",
      "or if; or; [sive ... sive => whether ... or];",
    ]);
  });

  it("eccoe: so ec- doesn't take co.e, and oe/e reads it (latin-words.com)", () => {
    expect(outputLines("eccoe")).toEqual([
      "Word mod oe/e",
      "An internal 'oe' might be rendered by 'e'",
      "ecce                 INTERJ",
      "ecce  INTERJ   [XXXAX]",
      "behold! see! look! there! here! [ecce eum => here he is];",
    ]);
  });

  it("necessae: so ne- doesn't take cess.ae, and ae/e reads it (latin-words.com)", () => {
    expect(outputLines("necessae")).toEqual([
      "Word mod ae/e",
      "An internal 'ae' might be rendered by 'e'",
      "necesse              ADJ    9 9 X   X X POS",
      "necesse, undeclined  ADJ   [XXXBO]",
      "necessary, essential; unavoidable, compulsory, inevitable; a natural law; true;",
    ]);
  });

  it("vaero: Ada's uppercase V PREFIX never matches, so ae/e reads it (latin-words.com)", () => {
    expect(outputLines("vaero")).toEqual([
      "Word mod ae/e",
      "An internal 'ae' might be rendered by 'e'",
      "ver.o                N      2 1 DAT S M",
      "ver.o                N      2 1 ABL S M",
      "Verus, Veri  N (2nd) M   [DLIDZ]    Late  lesser",
      "Verus; (Emperor Lucius Verus 161-169);",
      "ver.o                N      2 2 DAT S N",
      "ver.o                N      2 2 ABL S N",
      "verum, veri  N (2nd) N   [XXXDX]    lesser",
      "truth, reality, fact;",
      "ver.o                ADJ    1 1 DAT S M POS",
      "ver.o                ADJ    1 1 DAT S N POS",
      "ver.o                ADJ    1 1 ABL S M POS",
      "ver.o                ADJ    1 1 ABL S N POS",
      "verus, vera -um, verior -or -us, verissimus -a -um  ADJ   [XXXAX]",
      "true, real, genuine, actual; properly named; well founded; right, fair, proper;",
      "vero                 ADV    POS",
      "vero  ADV   [XXXAX]",
      "yes; in truth; certainly; truly, to be sure; however;",
    ]);
  });

  it("capud: the medieval tricks, after the others: d/t, caput (latin-words.com)", () => {
    expect(outputLines("capud")).toEqual([
      "Word mod d/t",
      "An internal 'd' might be rendered by 't'",
      "caput                N      3 2 NOM S N",
      "caput                N      3 2 VOC S N",
      "caput                N      3 2 ACC S N",
      "caput, capitis  N (3rd) N   [XXXAO]",
      "head; person; life; leader; top; source/mouth (river); capital (punishment);",
      "heading; chapter, principal division; [~ super pedibus => head over heels];",
    ]);
  });

  it("tolo: a medieval trick comes before doubled consonants, tholus by t/th, not tollo (latin-words.com)", () => {
    expect(outputLines("tolo")).toEqual([
      "Word mod t/th",
      "An internal 't' might be rendered by 'th'",
      "thol.o               N      2 1 DAT S M",
      "thol.o               N      2 1 ABL S M",
      "tholus, tholi  N (2nd) M   [XXXDX]    lesser",
      "circular building with a domed roof, rotunda;",
    ]);
  });

  it("inquid: a medieval trick comes before Two words (latin-words.com)", () => {
    expect(outputLines("inquid")).toEqual([
      "Word mod d/t",
      "An internal 'd' might be rendered by 't'",
      "inqu.it              V      7 2 PRES ACTIVE  IND 3 S",
      "inqu.it              V      7 2 PERF ACTIVE  IND 3 S",
      "inquiam, -, -  V   [XXXAX]",
      "say (defective); (postpositive - for direct quote); [inquiens => saying];",
      "inquit, -, -  V IMPERS   [XXXDX]    lesser",
      "it is said, one says;",
    ]);
  });

  it("doris: a suffix still comes before the medieval o/u, do + -or, not duris (latin-words.com)", () => {
    expect(outputLines("doris")).toEqual([
      "or                   SUFFIX",
      "the thing of the verb; result of; (abstract noun) amor = love, timor = fear;",
      "dor.is               N      3 1 GEN S M",
      "do, dare, dedi, datus  V (1st) TRANS   [XXXAO]",
      "give; dedicate; sell; pay; grant/bestow/impart/offer/lend; devote; allow; make;",
      "surrender/give over; send to die; ascribe/attribute; give birth/produce; utter;",
      "desum, desse, defui, defuturus  V   [BPXDO]    Early  lesser",
      "be wanting/lacking; fail/miss; abandon/desert, neglect; be away/absent/missing;",
    ]);
  });

  it("elissae: a trick's word is read with its syncope, elisse as elisisse (expected:17162)", () => {
    expect(outputLines("elissae")).toEqual([
      "Word mod ae/e",
      "An internal 'ae' might be rendered by 'e'",
      "Syncope s/x => +is",
      "Syncopated perfect sometimes drops the 'is' after 's' or 'x'",
      "elis.isse            V      3 1 PERF ACTIVE  INF 0 X",
      "elido, elidere, elisi, elisus  V (3rd)   [XXXDX]    lesser",
      "strike or dash out; expel; shatter; crush out; strangle; destroy;",
    ]);
  });

  it("parhant: a trick's readings, then its syncope's (latin-words.com)", () => {
    expect(outputLines("parhant")).toEqual([
      "Word mod h/",
      "An internal 'h' might be rendered by ''",
      "par.ant              V      1 1 PRES ACTIVE  IND 3 P",
      "paro, parare, paravi, paratus  V (1st) TRANS   [XXXAO]",
      "prepare; furnish/supply/provide; produce; obtain/get; buy; raise; put up; plan;",
      "Syncope   r => v.r",
      "Syncopated perfect often drops the 'v' and contracts vowel",
      "pav.erant            V      3 1 PLUP ACTIVE  IND 3 P",
      "pasco, pascere, pavi, pastus  V (3rd)   [XXXDX]    lesser",
      "feed, feed on; graze;",
      "pav.erant            V      2 1 PLUP ACTIVE  IND 3 P",
      "paveo, pavere, pavi, -  V (2nd)   [XXXBX]",
      "be frightened or terrified at;",
    ]);
  });

  it("norhis: a trick read through its syncope ends the word, no Two words (latin-words.com)", () => {
    expect(outputLines("norhis")).toEqual([
      "Word mod h/",
      "An internal 'h' might be rendered by ''",
      "Syncope   r => v.r",
      "Syncopated perfect often drops the 'v' and contracts vowel",
      "nov.eris             V      3 1 PERF ACTIVE  SUB 2 S",
      "nov.eris             V      3 1 FUTP ACTIVE  IND 2 S",
      "nosco, noscere, novi, notus  V (3rd) TRANS   [XXXAO]",
      "get to know; learn, find out; become cognizant of/acquainted/familiar with;",
      "examine, study, inspect; try (case); recognize, accept as valid/true; recall;",
      "nov.eris             V      1 1 PRES PASSIVE SUB 2 S",
      "novo, novare, novavi, novatus  V (1st)   [XXXDX]    lesser",
      "make new, renovate; renew, refresh, change;",
      "nov.eris             V      3 1 PERF ACTIVE  SUB 2 S",
      "nov.eris             V      3 1 FUTP ACTIVE  IND 2 S",
      "novi, novisse, notus  V (3rd) PERFDEF   [XXXDX]    lesser",
      "know, know of; know how, be able (to); experience;  (PERF form, PRES force);",
      "know; be familiar/acquainted/conversant with/aware of; accept, recognize;",
    ]);
  });

  it("equus: NOM S M only, no neuter ACC", () => {
    const lines = outputLines("equus");
    expect(lines).toContainEqual(expect.stringContaining("NOM S M"));
    expect(lines).toContainEqual(expect.stringContaining("horse"));
    expect(lines.some((l) => l.includes("ACC S N"))).toBe(false);
  });

  it("multus: ADJ NOM S M POS only, no COMP forms", () => {
    const lines = outputLines("multus");
    expect(lines).toContainEqual(expect.stringContaining("NOM S M POS"));
    expect(lines).toContainEqual(expect.stringContaining("much, many"));
    expect(lines.some((l) => l.includes("COMP"))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Nouns of kind P (a person: homo, soror, rex) keep their plurals, as in Ada,
// including capitalized ones: classes of people (Amazon, Siren) and names
// (Moses). Ada expected from latin-words.com.
// ---------------------------------------------------------------------------

describe("ada-compat: person nouns (kind P) have plurals", () => {
  it("latrones: latron.es NOM P M, not the -es SUFFIX reading", () => {
    const lines = outputLines("latrones");
    expect(lines).toContainEqual("latron.es            N      3 1 NOM P M");
    expect(lines).not.toContainEqual(expect.stringContaining("SUFFIX"));
  });

  it("latronum: latron.um GEN P M, not two words", () => {
    const lines = outputLines("latronum");
    expect(lines).toContainEqual("latron.um            N      3 1 GEN P M");
    expect(lines).not.toContainEqual(expect.stringContaining("Two words"));
  });

  it("hominum: homin.um GEN P M of homo, not omen through h-dropping", () => {
    const lines = outputLines("hominum");
    expect(lines).toContainEqual("homin.um             N      3 1 GEN P M");
    expect(lines).toContainEqual("homo, hominis  N (3rd) M   [XXXAX]");
    expect(lines).not.toContainEqual(expect.stringContaining("omen, ominis"));
  });

  it("sororibus: soror.ibus DAT P F, not two words", () => {
    const lines = outputLines("sororibus");
    expect(lines).toContainEqual("soror.ibus           N      3 1 DAT P F");
    expect(lines).not.toContainEqual(expect.stringContaining("Two words"));
  });

  it("deabus: de.abus DAT P F, not two words", () => {
    const lines = outputLines("deabus");
    expect(lines).toContainEqual(
      expect.stringContaining("de.abus              N      1 1 DAT P F"),
    );
    expect(lines).not.toContainEqual(expect.stringContaining("Two words"));
  });

  it("viri: vir.i NOM P M alongside the GEN S readings", () => {
    const lines = outputLines("viri");
    expect(lines).toContainEqual("vir.i                N      2 3 NOM P M");
    expect(lines).toContainEqual("vir.i                N      2 3 GEN S M");
  });

  it("regum: reg.um GEN P M", () => {
    expect(outputLines("regum")).toContainEqual("reg.um               N      3 1 GEN P M");
  });

  it("comites: comit.es NOM P C", () => {
    expect(outputLines("comites")).toContainEqual("comit.es             N      3 1 NOM P C");
  });

  it("amazones: amazon.es NOM, VOC and ACC P F, not the -es SUFFIX reading", () => {
    const lines = outputLines("amazones");
    expect(lines).toEqual(
      expect.arrayContaining([
        "amazon.es            N      3 1 NOM P F",
        "amazon.es            N      3 1 VOC P F",
        "amazon.es            N      3 1 ACC P F",
      ]),
    );
    expect(lines).not.toContainEqual(expect.stringContaining("SUFFIX"));
  });

  it("naiades: naiad.es NOM and VOC P F of Naias", () => {
    expect(outputLines("naiades")).toEqual([
      "naiad.es             N      3 7 NOM P F",
      "naiad.es             N      3 7 VOC P F",
      "Naias, Naiados/is  N F   [XXXDX]    lesser",
      "Naiad; water nymph; nymph;",
    ]);
  });

  it("sirenes: siren.es NOM and VOC P F, not si PREFIX + ren", () => {
    expect(outputLines("sirenes")).toEqual([
      "siren.es             N      3 9 NOM P F",
      "siren.es             N      3 9 VOC P F",
      "Siren, Sirenos/is  N F   [XYXCO]",
      "Siren; (lured sailors with song); type of drone/solitary bee/wasp);",
    ]);
  });

  it("luperci: luperc.i LOC S, NOM P and VOC P besides GEN S", () => {
    expect(outputLines("luperci")).toEqual([
      "luperc.i             N      2 1 GEN S M",
      "luperc.i             N      2 1 LOC S M",
      "luperc.i             N      2 1 NOM P M",
      "luperc.i             N      2 1 VOC P M",
      "Lupercus, Luperci  N (2nd) M   [XXXDX]    lesser",
      "protector against wolves (Pan); priest in Lycean fertility festival (15 Feb);",
    ]);
  });

  it("moses: mos.es NOM and VOC P M besides the singulars", () => {
    expect(outputLines("moses")).toEqual([
      "moses                N      3 8 NOM S M",
      "moses                N      3 8 VOC S M",
      "mos.es               N      3 8 ACC S M",
      "mos.es               N      3 8 NOM P M",
      "mos.es               N      3 8 VOC P M",
      "Moses, Mosis  N M   [EEQEE]    Later  uncommon",
      "Moses;",
    ]);
  });
});

// ---------------------------------------------------------------------------
// Proper names (kind N) keep their plural and locative readings, as in Ada:
// Deus (De De N 2 1 M N, "God; god; ..."), Carus, Iuppiter, Diana. The
// port's own names in DICTLINE.SUP, which Ada lacks, follow the same rule.
// ---------------------------------------------------------------------------

describe("ada-compat: proper names have plurals and locatives", () => {
  it("deorum: de.orum GEN P M under Deus, Dei", () => {
    const lines = outputLines("deorum");
    expect(lines).toContainEqual("de.orum              N      2 1 GEN P M");
    expect(lines).toContainEqual("Deus, Dei  N (2nd) M   [XEXAO]");
  });

  it("deos: de.os ACC P M", () => {
    expect(outputLines("deos")).toContainEqual("de.os                N      2 1 ACC P M");
  });

  it("dei: de.i NOM P M alongside GEN S", () => {
    const lines = outputLines("dei");
    expect(lines).toContainEqual("de.i                 N      2 1 NOM P M");
    expect(lines).toContainEqual("de.i                 N      2 1 GEN S M");
  });

  it("cari: car.i LOC S, NOM P and VOC P of Carus (expected:18061)", () => {
    expect(outputLines("cari")).toEqual(
      expect.arrayContaining([
        "car.i                N      2 1 GEN S M",
        "car.i                N      2 1 LOC S M",
        "car.i                N      2 1 NOM P M",
        "car.i                N      2 1 VOC P M",
        "Carus, Cari  N (2nd) M   [DLIEO]    Late  uncommon",
      ]),
    );
  });

  it("iovis: iov.is ACC P M (expected:4674)", () => {
    expect(outputLines("iovis")).toContainEqual(
      "iov.is               N      3 3 ACC P M                   Early",
    );
  });

  it("dianae: dian.ae LOC S, NOM P and VOC P (expected:26093)", () => {
    expect(outputLines("dianae")).toEqual(
      expect.arrayContaining([
        "dian.ae              N      1 1 LOC S F",
        "dian.ae              N      1 1 NOM P F",
        "dian.ae              N      1 1 VOC P F",
      ]),
    );
  });

  it("tacitis: Tacitus DAT, ABL and LOC P (expected:18490)", () => {
    expect(outputLines("tacitis")).toEqual(
      expect.arrayContaining([
        "tacit.is             N      2 1 LOC P M",
        "tacit.is             N      2 1 DAT P M",
        "tacit.is             N      2 1 ABL P M",
        "Tacitus, Taciti  N (2nd) M   [DLIDZ]    Late  lesser",
      ]),
    );
  });

  it("mercurium: the uncommon GEN P of Mercuria and Mercurius (expected:11295)", () => {
    const lines = outputLines("mercurium");
    expect(lines.filter((l) => l.startsWith("mercuri.um") && l.includes("GEN P"))).toEqual([
      "mercuri.um           N      1 1 GEN P M                   uncommon",
      "mercuri.um           N      2 1 GEN P M                   uncommon",
    ]);
  });

  it("zephyros: zephyr.os ACC P, which trims the archaic NOM S (expected:11370)", () => {
    expect(outputLines("zephyros").filter((l) => l.startsWith("zephyr.os"))).toEqual([
      "zephyr.os            N      2 1 ACC P M",
    ]);
  });

  it("aeneas: the port's own names get plurals too (aene.as ACC P)", () => {
    expect(outputLines("aeneas")).toContainEqual("aene.as              N      1 8 ACC P M");
  });
});

// ---------------------------------------------------------------------------
// Adjectives entered only as COMP or SUPER (pri ADJ 0 0 COMP, pessi ADJ 0 0
// SUPER) list one stem but inflect it as stem 3 or 4, as Ada's makedict does.
// ---------------------------------------------------------------------------

describe("ada-compat: comparison-only adjectives", () => {
  it("pessimam: pessi.mam ACC S F SUPER, not two words", () => {
    const lines = outputLines("pessimam");
    expect(lines).toContainEqual("pessi.mam            ADJ    0 0 ACC S F SUPER");
    expect(lines).not.toContainEqual(expect.stringContaining("Two words"));
  });

  it("summus: sum.mus NOM S M SUPER, not two words", () => {
    const lines = outputLines("summus");
    expect(lines).toContainEqual("sum.mus              ADJ    0 0 NOM S M SUPER");
    expect(lines).not.toContainEqual(expect.stringContaining("Two words"));
  });

  it("proximam: proxi.mam ACC S F SUPER", () => {
    expect(outputLines("proximam")).toContainEqual("proxi.mam            ADJ    0 0 ACC S F SUPER");
  });

  it("prior: pri.or NOM S C COMP besides the noun prior, prioris", () => {
    const lines = outputLines("prior");
    expect(lines).toContainEqual("pri.or               ADJ    0 0 NOM S C COMP");
    expect(lines).toContainEqual("prior, prior, prius  ADJ   [XXXAX]");
  });

  it("propior: propi.or NOM S C COMP", () => {
    expect(outputLines("propior")).toContainEqual("propi.or             ADJ    0 0 NOM S C COMP");
  });

  it("intima: inti.ma NOM S F SUPER besides the verb intimo", () => {
    expect(outputLines("intima")).toContainEqual("inti.ma              ADJ    0 0 NOM S F SUPER");
  });

  it("sume, compluria: the lone stem no longer matches as stem 1", () => {
    expect(outputLines("sume")).not.toContainEqual(expect.stringContaining("summus"));
    expect(outputLines("compluria")).not.toContainEqual(expect.stringContaining("complurimus"));
  });
});

// ---------------------------------------------------------------------------
// qu- pronouns (issue #29). Ada matches a PRON 1 x inflection only to entries
// of the same declension variant, and prints a dictionary line only when it
// differs from the one before. The meanings under each inflection are Ada's
// (aeneid-expected.txt). Where Ada prints no form, the port prints headwords
// and groups the meanings under them.
// ---------------------------------------------------------------------------

describe("ada-compat: qu- pronouns (issue #29)", () => {
  const REL = "who; that; which, what; of which kind/degree; person/thing/time/point that;";
  const INTERR = "who/what/which?, what/which one/man/person/thing? what kind/type of?;";
  const INDEF = "who/whatever, everyone who, all that, anything that;";
  const INDEF_ANY = "anyone/anybody/anything; whoever you pick; something (or other); any (NOM S);";
  const ADJECT = "any; anyone/anything, any such; unspecified some; (after si/sin/sive/ne);";
  const ADJECT_Q = "who?, which?, what?; what kind of?;";
  const QUI = "qui, quae, quod  PRON   [XXXAO]";
  const QUIS = "quis, quid  PRON   [XXXAO]";
  const QUA = "qui, qua, quod  PRON   [XXXAO]";
  const QUIS_QUA = "quis, qua, quid  PRON   [XXXAO]";

  it("qui: NOM P M with the five 1 0 meanings, then NOM S M with the four 1 1 meanings", () => {
    expect(block("qui", "qu.i", 16)).toEqual([
      "qu.i                 PRON   1 0 NOM P M",
      QUI,
      REL,
      INDEF,
      ADJECT_Q,
      QUIS,
      INTERR,
      QUA,
      ADJECT,
      "qu.i                 PRON   1 0 NOM S M",
      QUI,
      REL,
      INDEF,
      ADJECT_Q,
      QUA,
      ADJECT,
    ]);
  });

  it("quae: NOM P F, NOM S F and NOM/ACC P N, each with its own entries", () => {
    expect(block("quae", "qu.ae", 24)).toEqual([
      "qu.ae                PRON   1 0 NOM P F",
      QUI,
      REL,
      INDEF,
      ADJECT_Q,
      QUIS,
      INTERR,
      QUA,
      ADJECT,
      "qu.ae                PRON   1 0 NOM S F",
      QUI,
      REL,
      INDEF,
      ADJECT_Q,
      "qui, qua, quod  PRON   [XXXBO]",
      ADJECT,
      "quis, qua, quid  PRON   [XXXBO]",
      INDEF_ANY,
      "qu.ae                PRON   1 0 NOM P N",
      "qu.ae                PRON   1 0 ACC P N",
      QUA,
      ADJECT,
      QUIS_QUA,
      INDEF_ANY,
    ]);
  });

  it("quod: NOM/ACC S N with the four 1 7 meanings only", () => {
    expect(block("quod", "qu.od", 8)).toEqual([
      "qu.od                PRON   1 0 NOM S N",
      "qu.od                PRON   1 0 ACC S N",
      QUI,
      REL,
      INDEF,
      ADJECT_Q,
      QUA,
      ADJECT,
    ]);
  });
});

// ---------------------------------------------------------------------------
// -dam packons (quidam). As in Ada's Process_Packons, the stripped qu-/cu-
// form is read as a PRON and attached to the PACK entry whose meaning names
// the packon; m turns back from n before -dam (quendam = quem + dam).
// Ada expected from latin-words.com.
// ---------------------------------------------------------------------------

describe("ada-compat: -dam packon forms", () => {
  const CERTAIN = "(w/-dam) certain; as INDEF a certain thing; somebody, one, something;";

  it("quendam: qu.em ACC S M under qu PACK (w/-dam)", () => {
    const lines = outputLines("quendam");
    expect(lines).toContainEqual("dam                  TACKON");
    expect(lines).toContainEqual("qu.em                PRON   1 0 ACC S M");
    expect(lines).toContainEqual("qu  PACK   [XXXBX]");
    expect(lines).toContainEqual(CERTAIN);
  });

  it("quandam: qu.am ACC S F", () => {
    expect(outputLines("quandam")).toContainEqual("qu.am                PRON   1 0 ACC S F");
  });

  it("quorundam: qu.orum GEN P M and GEN P N", () => {
    const lines = outputLines("quorundam");
    expect(lines).toContainEqual("qu.orum              PRON   1 0 GEN P M");
    expect(lines).toContainEqual("qu.orum              PRON   1 0 GEN P N");
  });

  it("quarundam: qu.arum GEN P F", () => {
    expect(outputLines("quarundam")).toContainEqual("qu.arum              PRON   1 0 GEN P F");
  });

  it("cuiusdam: cu.jus GEN S X", () => {
    expect(outputLines("cuiusdam")).toContainEqual("cu.jus               PRON   1 0 GEN S X");
  });

  it("quiddam: qu.id NOM/ACC S N besides quiddam N 9 9", () => {
    const lines = outputLines("quiddam");
    expect(lines).toContainEqual("qu.id                PRON   1 0 NOM S N");
    expect(lines).toContainEqual("qu.id                PRON   1 0 ACC S N");
    expect(lines).toContainEqual(
      "(w/-dam) a certain (one), a certain thing; somebody, one, something;",
    );
    expect(lines).toContainEqual("quiddam              N      9 9 X   X N");
  });

  it("quidam: the PACK meaning, not the plain qu- pronoun meanings", () => {
    const lines = outputLines("quidam");
    expect(lines).toContainEqual("qu.i                 PRON   1 0 NOM S M");
    expect(lines).toContainEqual("qu.i                 PRON   1 0 NOM P M");
    expect(lines).toContainEqual(CERTAIN);
    expect(lines).not.toContainEqual(expect.stringContaining("who; that; which, what"));
  });
});

// ---------------------------------------------------------------------------
// Found in review: a qu- form with -que has both the packon and the "and"
// reading; packons match i/j and u/v alike; DICTLINE's "|" lines print without
// their bars, next to entries of the same form (Ada's Trim_Bar).
// ---------------------------------------------------------------------------

describe("ada-compat: packon and tackon readings together", () => {
  const AND = "-que = and (enclitic, translated before attached word); completes plerus/uter;";
  const EACH = "(w/-que) each, each one; every, everybody, everything (more than 2); whatever;";

  it("quibusque, cuique: -que each (packon) and -que and (tackon)", () => {
    for (const word of ["quibusque", "cuique"]) {
      const lines = outputLines(word);
      expect(lines).toContainEqual(EACH);
      expect(lines).toContainEqual(AND);
    }
  });

  it("quiuis: the vis packon, though written with u", () => {
    const lines = outputLines("quiuis");
    expect(lines).toContainEqual("vis                  TACKON");
    expect(lines).toContainEqual("qu.i                 PRON   1 0 NOM P M");
    expect(lines).not.toContainEqual(expect.stringContaining("Two words"));
  });

  it("quispjam: not the piam packon, as Subtract_Tackon takes u for v but not j for i, so Two words (latin-words.com)", () => {
    // Ada's lines from here on differ only by #41's pronoun headwords
    expect(outputLines("quispjam").slice(0, 8)).toEqual([
      "Two words",
      "May be 2 words combined (quis+pjam) If not obvious, probably incorrect",
      "pj.am                ADJ    1 1 ACC S F POS",
      "pius, pia -um, -, piissimus -a -um  ADJ   [XXXAO]",
      "conscientious; upright; faithful; patriotic/dutiful, respectful; righteous/good",
      "affectionate, tender, devoted, loyal (to family); pious, devout; holy, godly;",
      "qu.is                PRON   1 0 DAT P X",
      "qu.is                PRON   1 0 ABL P X",
    ]);
  });
});

// ---------------------------------------------------------------------------
// Ada's Enclitic tries -que on a word that already parses, and analyses what
// is left as a whole word, packons included.
// ---------------------------------------------------------------------------

describe("ada-compat: -que on a word that already parses", () => {
  const QUE = "que                  TACKON";
  const AND = "-que = and (enclitic, translated before attached word); completes plerus/uter;";

  it("atque, namque: -que and the conjunction before it (expected:6515, 32515)", () => {
    expect(block("atque", QUE, 5)).toEqual([
      QUE,
      AND,
      "at                   CONJ",
      "at  CONJ   [XXXAO]",
      "but, but on the other hand; on the contrary; while, whereas; but yet; at least;",
    ]);
    expect(block("namque", QUE, 5)).toEqual([
      QUE,
      AND,
      "nam                  CONJ",
      "nam  CONJ   [XXXAX]",
      "for, on the other hand; for instance;",
    ]);
  });

  it("neque: -que and the readings of ne (expected:8499)", () => {
    const afterQue = block("neque", QUE, 13);
    for (const line of [
      "n.e                  V      2 1 PRES ACTIVE  IMP 2 S",
      "neo, nere, nevi, netus  V (2nd)   [XXXDX]    lesser",
      "ne  ADV   [XXXAX]",
      "ne  CONJ   [XXXAX]",
    ]) {
      expect(afterQue).toContainEqual(line);
    }
  });

  it("sine: no -ne, though si parses (expected:28116)", () => {
    expect(outputLines("sine")).not.toContainEqual(expect.stringMatching(/^ne +TACKON/));
  });

  // Ada's Word tries the other tackons only when nothing, packons included,
  // has parsed (words_engine-word_package.adb:1862).
  it("quocum: a packon hit is a parse, so no cum tackon (PRON 5 0) as well", () => {
    expect(outputLines("quocum")).not.toContainEqual(
      expect.stringContaining("TACKON with (enclitic with PRON 5 0)"),
    );
  });

  it("quocumque: -que and the cum packon on quocum (expected:32218)", () => {
    expect(block("quocumque", "que                  TACKON", 9)).toEqual([
      "que                  TACKON",
      "-que = and (enclitic, translated before attached word); completes plerus/uter;",
      "cum                  TACKON",
      "PACKON w/qui pron with ABL => with what, with whom;",
      "qu.o                 PRON   1 0 ABL S M",
      "qu.o                 PRON   1 0 ABL S N",
      "qu  PACK   [XXXAX]",
      "(w/-cumque) who/whatever, no matter who/what, in any time/way, however small;",
      "(w/-cum) only ABL with whom?, with which?;",
    ]);
  });

  // Ada's Enclitic reads the base with Word, which runs the uniques first
  it("cetteque, deusque: the base's uniques, then its other readings", () => {
    // cette is only in UNIQUES.LAT (latin-words.com)
    expect(block("cetteque", QUE, 5)).toEqual([
      QUE,
      AND,
      "cette                V      3 1 PRES ACTIVE  IMP 2 P",
      "cette  X   [XXXBO]",
      "give/bring here!/hand over, come (now/here); tell/show us, out with it! behold!",
    ]);
    expect(block("deusque", QUE, 8)).toEqual([
      QUE,
      AND,
      "deus                 N      2 1 VOC S M",
      "deus  X   [XEXCX]",
      "god; God!: Oh God;",
      "de.us                N      2 1 NOM S M",
      "Deus, Dei  N (2nd) M   [XEXAO]",
      "God (Christian text); god; divine essence/being, supreme being; statue of god;",
    ]);
  });

  // Word tries the tackons after the four enclitics when nothing else parses,
  // so the base of -que can be a tackon reading itself (latin-words.com)
  it("huiusmodique, mecumque: -que on a base that is itself a tackon reading", () => {
    expect(block("huiusmodique", QUE, 7)).toEqual([
      QUE,
      AND,
      "modi                 TACKON",
      "TACKON w/GEN of ~ kind, sort, nature; (w/hic); [huiusmodi => of this sort];",
      "hu.ius               PRON   3 1 GEN S X",
      "hic, haec, hoc  PRON   [XXXAX]",
      "this; these (pl.); (also DEMONST);",
    ]);
    const mecumque = outputLines("mecumque");
    expect(mecumque).not.toContainEqual(expect.stringMatching(/^Two words/));
    expect(block("mecumque", QUE, 8)).toEqual([
      QUE,
      AND,
      "cum                  TACKON",
      "TACKON with (enclitic with PRON 5 0); [w/ABL  mecum => at my house/with me];",
      "m.e                  PRON   5 1 ABL S C",
      "m.e                  PRON   5 1 ACC S C",
      "ego  PRON   [XXXAX]",
      "I, me (PERS); myself (REFLEX);",
    ]);
    // Try_Tackons, unlike Enclitic, sweeps the base: -ce's own line goes, huius stays
    expect(outputLines("huiuscemodi")).toEqual([
      "modi                 TACKON",
      "TACKON w/GEN of ~ kind, sort, nature; (w/hic); [huiusmodi => of this sort];",
      "hu.ius               PRON   3 1 GEN S X",
      "hic, haec, hoc  PRON   [XXXAX]",
      "this; these (pl.); (also DEMONST);",
    ]);
    // idem that came through -dem stays for the outer tackon: -pte's PRON 4 0
    // base takes PRON 4 2, and the sweep drops only -dem's own line
    expect(outputLines("idempte")).toEqual([
      "pte                  TACKON",
      "TACKON ! (emphatic particle w/personal PRON); (usually with ABL, mepte);",
      "i                    PRON   4 2 NOM S M",
      "i                    PRON   4 2 NOM S N",
      "i                    PRON   4 2 ACC S N",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
    // -dem keeps idem, even under -que
    expect(block("idemque", QUE, 8)).toEqual([
      QUE,
      AND,
      "dem                  TACKON",
      "TACKON w/i-ea-id   idem => same;",
      "i                    PRON   4 2 NOM S M",
      "i                    PRON   4 2 NOM S N",
      "i                    PRON   4 2 ACC S N",
      "idem, eadem, idem  PRON   [XXXAX]",
    ]);
  });

  // Unlike the enclitics (cetteque), Word's tackons take no unique base, so the
  // word falls through to Ada's other readings (latin-words.com)
  it("eundempte, eccine: no unique under -pte or -cine", () => {
    const eundempte = engine.parseWord("eundempte");
    expect(eundempte.addonResults).toEqual([]);
    expect(eundempte.twoWordResult?.left).toBe("eun");
    expect(eundempte.twoWordResult?.right).toBe("dempte");
    // Ada: UNKNOWN
    expect(outputLines("eccine")).toEqual([]);
  });

  // is reaches idem (PRON 4 2) only by a frequency-C ending, which Ada's
  // List_Sweep trims
  it("isque: the base has no idem readings (expected:10286)", () => {
    const lines = outputLines("isque");
    expect(lines).toContainEqual("i.s                  PRON   4 1 NOM S M");
    expect(lines).toContainEqual("i.s                  V      6 1 PRES ACTIVE  IND 2 S");
    expect(lines).not.toContainEqual(expect.stringMatching(/PRON +4 2 /));
    expect(lines).not.toContainEqual("idem, eadem, idem  PRON   [XXXAX]");
  });

  // Ada's Try_Tackons keeps only base readings that fit the tackon's base
  // (words_engine-word_package.adb:1645-1720). A qu- packon reading is PRON
  // 1 x, which fits no tackon's base. Ada's lines here are from latin-words.com.
  it("quivispte, quidamcumque: no tackon on a packon reading that does not fit", () => {
    expect(outputLines("quivispte")).not.toContainEqual(expect.stringMatching(/^pte +TACKON/));
    expect(outputLines("quidamcumque")).not.toContainEqual(
      expect.stringMatching(/^cumque +TACKON/),
    );
  });

  it("mepte, huiusmodi: only the tackon whose base declension fits", () => {
    const tackons = (word: string) => outputLines(word).filter((l) => / TACKON$/.test(l));
    // -pte has ADJ 1 0, PRON 4 0 and PRON 5 0 bases; me is PRON 5 1
    expect(tackons("mepte")).toEqual(["pte                  TACKON"]);
    expect(block("mepte", "pte                  TACKON", 3)).toEqual([
      "pte                  TACKON",
      "TACKON ! (emphatic particle w/personal PRON); (usually with ABL, mepte);",
      "m.e                  PRON   5 1 ABL S C",
    ]);
    // -modi has PRON 3 1 (huius) and PRON 4 1 (eius) bases
    expect(tackons("huiusmodi")).toEqual(["modi                 TACKON"]);
    expect(block("huiusmodi", "modi                 TACKON", 3)).toEqual([
      "modi                 TACKON",
      "TACKON w/GEN of ~ kind, sort, nature; (w/hic); [huiusmodi => of this sort];",
      "hu.ius               PRON   3 1 GEN S X",
    ]);
  });

  it("meopte, materfamilias: an ADJ base takes any adjective, an N base its declension", () => {
    expect(block("meopte", "pte                  TACKON", 3)).toEqual([
      "pte                  TACKON",
      "TACKON ! (emphatic particle w/personal ADJ); (usually with ABL, suapte);",
      "me.o                 ADJ    1 1 DAT S M POS",
    ]);
    // -familias has an N 3 0 base; mater is N 3 1
    expect(block("materfamilias", "familias             TACKON", 3)).toEqual([
      "familias             TACKON",
      "TACKON of the family/household; (archaic GEN); [pater~ => head of household];",
      "mater                N      3 1 NOM S F",
    ]);
  });

  // -est has a PRON 4 1 base, but Ada's Enclitic checks no base
  it("idest: -est on every reading of id", () => {
    const afterEst = block("idest", "est                  TACKON", 9);
    expect(afterEst).toContainEqual("i.d                  PRON   4 1 NOM S N");
    expect(afterEst).toContainEqual("id                   N      9 8 X   X M");
  });
});

describe("ada-compat: continuation meanings", () => {
  it("potior: the COMP adjective with its three meanings, apart from the verb", () => {
    expect(block("potior", "poti.or              ADJ", 6)).toEqual([
      "poti.or              ADJ    0 0 NOM S C COMP",
      "poti.or              ADJ    0 0 VOC S C COMP",
      "potior, potior, potius  ADJ   [XXXAO]",
      "better/preferable/superior; more useful/effective; more important;",
      "more important/desirable/precious; stronger, having greater control;",
      "having better claim, more entitled/qualified, carrying greater weight;",
    ]);
  });

  it("potius, delicias: no meaning keeps its leading bars", () => {
    for (const word of ["potius", "delicias"]) {
      expect(outputLines(word).filter((l) => l.startsWith("|"))).toEqual([]);
    }
  });
});

describe("ada-compat: a meaning the next entry repeats prints once", () => {
  /** How often `line` prints, and whether it follows every line of `after`. */
  function placed(word: string, line: string, after: string[]) {
    const lines = outputLines(word);
    const at = lines.lastIndexOf(line);
    return {
      count: lines.filter((l) => l === line).length,
      last: after.every((a) => {
        const i = lines.indexOf(a);
        return i >= 0 && i < at;
      }),
    };
  }

  it("lampade: after lampas, lampadis and lampas, lampados (expected:289-297)", () => {
    expect(
      placed(
        "lampade",
        "lamp/lantern; light/torch/flame/flambeau/link; firebrand; meteor (like torch);",
        ["lampas, lampadis  N (3rd) F   [XXXBO]", "lampas, lampados/is  N F   [XXXDO]    lesser"],
      ),
    ).toEqual({ count: 1, last: true });
  });

  it("mille: also when the port prints the later entry first (expected:35957-35967)", () => {
    expect(
      placed(
        "mille",
        "thousand; thousands (men/things); miles; [~ passuum => thousand paces = 1 mile]",
        ["mille, milis  N (3rd) N   [XXXDS]    lesser", "mille, millis  N (3rd) N   [XXXBO]"],
      ),
    ).toEqual({ count: 1, last: true });
  });

  it("iovis: and when the later entries print as one block (expected:4671-4679)", () => {
    expect(
      placed("iovis", "Jupiter; (Roman chief/sky god); (supreme being); heavens/sky (poetic);", [
        "Jovis, Jovis  N (3rd) M   [XEICO]",
        "Jupiter, Jovis  N (3rd) M   [XEIEO]    uncommon",
        "Juppiter, Jovis  N (3rd) M   [XEIAO]",
      ]),
    ).toEqual({ count: 1, last: true });
  });

  it("miserere: twice, as miseror comes between misereo and misereor in the dictionary (expected:16256-16272)", () => {
    const pity = "pity, feel pity; show/have mercy/compassion/pity for (w/GEN);";
    expect(outputLines("miserere").filter((l) => l === pity)).toHaveLength(2);
  });

  it("sonant: twice, as Ada compares a meaning's continuation line (expected:7479-7486)", () => {
    const lines = outputLines("sonant");
    for (const meaning of [
      "make a noise/sound; speak/utter, emit sound; be spoken of (as); express/denote;",
      "echo/resound; be heard, sound; be spoken of (as); celebrate in speech;",
    ]) {
      expect(lines.filter((l) => l === meaning)).toHaveLength(2);
    }
  });
});

// ---------------------------------------------------------------------------
// Dictionary forms, as Ada's Dictionary_Form builds them. Expected lines are
// from aeneid-expected.txt unless marked latin-words.com.
// ---------------------------------------------------------------------------

describe("ada-compat: uniques print their own form as X", () => {
  it("eodem: eodem  X, not the idem paradigm", () => {
    expect(block("eodem", "eodem                PRON", 3)).toEqual([
      "eodem                PRON   4 2 ABL S X",
      "eodem  X   [XXXBX]",
      "same, the same, the very same; also; (idem, eadem, idem);",
    ]);
  });

  it("deus, vis, mare: the unique's line, whatever its part of speech", () => {
    expect(outputLines("deus")).toContainEqual("deus  X   [XEXCX]");
    expect(outputLines("vis")).toContainEqual("vis  X   [XXXAX]");
    expect(outputLines("mare")).toContainEqual("mare  X   [XXXFO]    veryrare");
  });

  it("eadem: three uniques share one form line and one meaning", () => {
    expect(block("eadem", "eadem                PRON", 5)).toEqual([
      "eadem                PRON   4 2 NOM S F",
      "eadem  X   [XXXBX]",
      "eadem                PRON   4 2 NOM P N",
      "eadem                PRON   4 2 ACC P N",
      "same, the same, the very same; also; (idem, eadem, idem);",
    ]);
  });
});

describe("ada-compat: a part field with an extra space", () => {
  // DICTLINE.GEN has "N       2 2 N T" for diptot and militari; Ada reads the
  // part by tokens, so the extra blank does not shift the fields.
  it("diptotum, militariis: N 2 2, with their dictionary forms", () => {
    const diptotum = outputLines("diptotum");
    expect(diptotum).toContainEqual("diptot.um            N      2 2 NOM S N");
    expect(diptotum).toContainEqual("diptotum, diptoti  N (2nd) N   [DGXES]    Late  uncommon");
    expect(outputLines("militariis")).toContainEqual(
      "militarium, militarii  N (2nd) N   [FWXEM]    Medieval  uncommon",
    );
  });

  // DICTLINE.GEN:38666 has "N      2 2  N T": the extra blank is before the gender
  it("verenda: an extra blank between fields (latin-words.com)", () => {
    expect(block("verenda", "verend.a             N", 5)).toEqual([
      "verend.a             N      2 2 NOM P N",
      "verend.a             N      2 2 VOC P N",
      "verend.a             N      2 2 ACC P N",
      "verendum, verendi  N (2nd) N   [XBXEO]    uncommon",
      "external sexual organs, private parts (pl.); [partes ~ae => private parts];",
    ]);
  });
});

describe("ada-compat: adjective dictionary forms", () => {
  it("ultimas, deterrimus: a zzz stem prints as - (latin-words.com)", () => {
    expect(outputLines("ultimas")).toContainEqual(
      "-, -, ulterior -or -us, ultimus -a -um  ADJ   [XXXDX]    lesser",
    );
    expect(outputLines("deterrimus")).toContainEqual(
      "-, -, deterior -or -us, deterrimus -a -um  ADJ   [XXXBO]",
    );
  });

  it("quot, totidem, necesse: ADJ 9 9 is undeclined", () => {
    expect(outputLines("quot")).toContainEqual("quot, undeclined  ADJ   [XXXAX]");
    expect(outputLines("totidem")).toContainEqual("totidem, undeclined  ADJ   [XXXBO]");
    expect(outputLines("necesse")).toContainEqual("necesse, undeclined  ADJ   [XXXBO]");
  });

  it("nequam, nequissimus: undeclined (latin-words.com)", () => {
    expect(outputLines("nequam")).toContainEqual("nequam, undeclined  ADJ   [XXXBO]");
    expect(outputLines("nequissimus")).toContainEqual("nequissimus, undeclined  ADJ   [XXXCO]");
  });

  it("alius: ADJ 1 5 has neuter -ud", () => {
    expect(outputLines("alius")).toContainEqual("alius, alia, aliud  ADJ   [XXXAQ]");
  });
});

describe("ada-compat: numeral dictionary forms", () => {
  it("semel, duo, tertium: the four parts of a NUM 1 x entry", () => {
    expect(outputLines("semel")).toContainEqual(
      "unus -a -um, primus -a -um, singuli -ae -a, semel  NUM   [XXXAX]",
    );
    expect(outputLines("duo")).toContainEqual(
      "duo -ae o, secundus -a -um, bini -ae -a, bis  NUM   [XXXAX]",
    );
    expect(outputLines("tertium")).toContainEqual(
      "tres -es -ia, tertius -a -um, terni -ae -a, ter  NUM   [XXXAX]",
    );
  });

  it("centum, sex: the four parts of a NUM 2 0 entry", () => {
    expect(outputLines("centum")).toContainEqual(
      "centum, centesimus -a -um, centeni -ae -a, centie (n)s  NUM   [XXXAO]",
    );
    expect(outputLines("sex")).toContainEqual(
      "sex, sextus -a -um, seni -ae -a, sexie (n)s  NUM   [XXXAX]",
    );
  });

  it("ambae: a one-stem entry prints its stem", () => {
    expect(outputLines("ambae")).toContainEqual("amb  NUM   [XXXBO]");
  });
});

describe("ada-compat: verb dictionary forms", () => {
  it("fero, aufero: only var 1 and 3 4 name the conjugation", () => {
    expect(outputLines("fero")).toContainEqual("fero, ferre, tuli, latus  V   [XXXAX]");
    expect(outputLines("aufero")).toContainEqual(
      "aufero, auferre, abstuli, ablatus  V TRANS   [XXXAO]",
    );
  });

  it("sum, absum, possum: no conjugation, and TO_BE/TO_BEING are not shown", () => {
    expect(outputLines("sum")).toContainEqual("sum, esse, fui, futurus  V   [XXXAX]");
    expect(outputLines("absum")).toContainEqual("absum, abesse, afui, afuturus  V   [XXXAO]");
    expect(outputLines("possum")).toContainEqual("possum, posse, potui, -  V   [XXXAX]");
  });

  it("fio: the infinitive fieri", () => {
    expect(outputLines("fio")).toContainEqual("fio, fieri, factus sum  V SEMIDEP   [XXXAO]");
  });

  it("refert, convenit: IMPERS 3 2 and 3 4 end in -t", () => {
    expect(outputLines("refert")).toContainEqual(
      "refert, referre, retulit, relatus est  V IMPERS   [XXXBO]",
    );
    expect(outputLines("convenit")).toContainEqual(
      "convenit, convenire, convenit, conventus est  V (4th) IMPERS   [XXXCO]",
    );
  });

  it("memini: PERFDEF keeps its missing supine as -", () => {
    expect(outputLines("memini")).toContainEqual("memini, meminisse, -  V (2nd) PERFDEF   [XXXAO]");
  });

  it("iussi: V 8 prints additional forms", () => {
    expect(outputLines("iussi")).toContainEqual(
      "jubo, jubere, additional, forms  V TRANS   [XXXCO]",
    );
  });

  it("abfero: a verb with no perfect stems keeps both dashes", () => {
    expect(outputLines("abfero")).toContainEqual("abfero, abferre, -, -  V TRANS   [XXXCO]");
  });

  it("placet: IMPERS with no perfect stem", () => {
    expect(outputLines("placet")).toContainEqual(
      "placet, placere, -, placitus est  V (2nd) IMPERS   [XXXDX]    lesser",
    );
  });
});

describe("ada-compat: a zzz stem prints as - in nouns and adverbs", () => {
  it("epos: N 3 2 with no genitive stem", () => {
    expect(outputLines("epos")).toContainEqual("epos, -  N (3rd) N   [XXXDX]    lesser");
  });

  it("nuper, uberius: ADV with a missing degree", () => {
    expect(outputLines("nuper")).toContainEqual("nuper, -, nuperrime  ADV   [XXXBO]");
    expect(outputLines("uberius")).toContainEqual("-, uberius, uberrime  ADV   [XXXDX]    lesser");
  });
});

// ---------------------------------------------------------------------------
// Ada prints no form for the qu-, aliqu- and personal pronouns (only their
// flags, " [XXXAO]"). The port prints a headword instead.
// ---------------------------------------------------------------------------

describe("pronoun headwords where Ada prints no form", () => {
  it("qui: the relative, interrogative and indefinite qu- pronouns", () => {
    const lines = outputLines("qui");
    expect(lines).toContainEqual("qui, quae, quod  PRON   [XXXAO]");
    expect(lines).toContainEqual("quis, quid  PRON   [XXXAO]");
    expect(lines).toContainEqual("qui, qua, quod  PRON   [XXXAO]");
    expect(lines).not.toContainEqual(expect.stringMatching(/^qu {2}PRON/));
  });

  it("quis: interrogative quis, quid and indefinite quis, qua, quid", () => {
    const lines = outputLines("quis");
    expect(lines).toContainEqual("quis, quid  PRON   [XXXAO]");
    expect(lines).toContainEqual("quis, qua, quid  PRON   [XXXAO]");
  });

  it("aliquis, aliquod: the substantive and the adjective", () => {
    expect(outputLines("aliquis")).toContainEqual("aliquis, aliqua, aliquid  PRON   [XXXAO]");
    expect(outputLines("aliquod")).toContainEqual("aliqui, aliqua, aliquod  PRON   [XXXAO]");
  });

  it("ego, tu, nos, vos, sibi: the personal and reflexive pronouns", () => {
    expect(outputLines("ego")).toContainEqual("ego  PRON   [XXXAX]");
    expect(outputLines("tu")).toContainEqual("tu  PRON   [XXXAX]");
    expect(outputLines("nos")).toContainEqual("nos  PRON   [XXXAX]");
    expect(outputLines("vos")).toContainEqual("vos  PRON   [XXXBO]");
    expect(outputLines("sibi")).toContainEqual("sui  PRON   [XXXAX]");
  });
});

// ---------------------------------------------------------------------------
// Ada's List_Sweep trims archaic and uncommon inflections when the same set of
// readings also has a common one. Ada expected from tests/original.
// ---------------------------------------------------------------------------

describe("ada-compat: List_Sweep trims archaic and uncommon inflections", () => {
  it("coniugis, genitoris: only GEN S of the 3rd declension (expected:1080, 1087)", () => {
    // Once under conjunx, and again under conjux, after the ADJ conjunx
    expect(outputLines("coniugis").filter((l) => l.includes("N      3 1"))).toEqual([
      "coniug.is            N      3 1 GEN S C",
      "coniug.is            N      3 1 GEN S C",
    ]);
    expect(outputLines("genitoris").filter((l) => l.startsWith("genitor.is"))).toEqual([
      "genitor.is           N      3 1 GEN S M",
    ]);
  });

  // NOM P -is is both N 3 0 (Archaic) and N 3 3 (Early, uncommon). Ada trims
  // before it drops duplicates, so the N 3 3 line survives.
  it("manis: the uncommon NOM P outlives the archaic one (expected:1785)", () => {
    expect(outputLines("manis").filter((l) => l.startsWith("man.is"))).toEqual([
      "man.is               N      3 3 GEN S M",
      "man.is               N      3 3 NOM P M                   Early     uncommon",
      "man.is               N      3 3 ACC P M                   Early",
    ]);
  });
});

// Ada's List_Sweep keeps V 3 1 PRES ACTIVE IMP 2 S with no ending only when
// the stem ends in dic, duc, fac or fer (list_sweep.adb:86-107, G&L 130.5).
describe("ada-compat: the shortened imperative", () => {
  it("disc, posc, iac, effic, vivisc: no bare imperative (latin-words.com)", () => {
    for (const word of ["disc", "posc", "iac", "effic", "vivisc"]) {
      expect(outputLines(word), word).toEqual([]);
    }
  });

  it("benedic, educ: compounds of dic and duc keep theirs (latin-words.com)", () => {
    expect(outputLines("benedic")[0]).toBe("benedic              V      3 1 PRES ACTIVE  IMP 2 S");
    expect(outputLines("educ")[0]).toBe("educ                 V      3 1 PRES ACTIVE  IMP 2 S");
  });

  it("visc: s => vis reads vivisc, and the sweep drops it (latin-words.com)", () => {
    expect(rawLines("visc")).toEqual(["Syncope   s => vis", ""]);
  });
});

// Ada tries the fixes, the tricks and Two words only when nothing has read
// so far (Pa_Last = 0, parse.adb:684, 896), before List_Sweep drops anything.
describe("ada-compat: readings the sweep drops still stop the later passes", () => {
  it("respic, eic, adgnosc, ignesc: a dropped imperative stops the prefixes and suffixes (latin-words.com)", () => {
    for (const word of ["respic", "eic", "adgnosc", "ignesc"]) {
      expect(outputLines(word), word).toEqual([]);
    }
  });

  it("sequae: a trick that reads only dropped readings stops Two words (latin-words.com)", () => {
    expect(rawLines("sequae")).toEqual([
      "Word mod ae/e",
      "An internal 'ae' might be rendered by 'e'",
    ]);
  });
});

// ---------------------------------------------------------------------------
// idem (PRON 4 2, "w/-dem ONLY") shares its stems with is, ea, id. Ada prints
// it wherever one of its endings fits and List_Sweep keeps it.
// ---------------------------------------------------------------------------

describe("ada-compat: idem readings of is, ea, id forms", () => {
  it("ea, eo, i (expected:19387, 24500, 19495)", () => {
    expect(block("ea", "e.a                  PRON   4 2", 6)).toEqual([
      "e.a                  PRON   4 2 NOM S F",
      "e.a                  PRON   4 2 ABL S F",
      "e.a                  PRON   4 2 NOM P N",
      "e.a                  PRON   4 2 ACC P N",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
    expect(block("eo", "e.o                  PRON   4 2", 4)).toEqual([
      "e.o                  PRON   4 2 ABL S M",
      "e.o                  PRON   4 2 ABL S N",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
    expect(block("i", "i                    PRON   4 2", 5)).toEqual([
      "i                    PRON   4 2 NOM S M",
      "i                    PRON   4 2 NOM S N",
      "i                    PRON   4 2 ACC S N",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
  });

  it("eius: GEN S (latin-words.com)", () => {
    expect(block("eius", "e.ius                PRON   4 2", 3)).toEqual([
      "e.ius                PRON   4 2 GEN S X",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
  });
});

describe("ada-compat: inflection age and frequency tags", () => {
  it("pads the age to 8 characters before the frequency", () => {
    expect(outputLines("iungere")).toContainEqual(
      "iung.ere             V      3 1 PRES PASSIVE IND 2 S      Early     uncommon",
    );
    expect(outputLines("tonitru")).toContainEqual(
      "tonitr.u             N      4 1 DAT S M                   Late      uncommon",
    );
  });

  it("labels age C as Classic", () => {
    expect(outputLines("bum")).toContainEqual(
      "b.um                 N      4 1 GEN P C                   Classic   uncommon",
    );
  });
});

// ---------------------------------------------------------------------------
// Ada's Fix_Adverb (list_package.adb:687): when no reading is an adverb, an
// ADJ 1 1 VOC S M POS also reads as the adverb in -e, and an ADJ VOC S M
// SUPER as the adverb in -me. Ada expected from aeneid-expected.txt unless
// marked latin-words.com.
// ---------------------------------------------------------------------------

describe("ada-compat: adjectives converted to adverbs", () => {
  it("perfide: the VOC S M POS also reads as perfid.e ADV (expected:15562)", () => {
    expect(outputLines("perfide")).toEqual([
      "perfid.e             ADJ    1 1 VOC S M POS",
      "perfidus, perfida, perfidum  ADJ   [XXXBX]",
      "faithless, treacherous, false, deceitful;",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "perfid.e             ADV    POS",
      "perfidus, perfida, perfidum  ADJ   [XXXBX]",
      "faithless, treacherous, false, deceitful;",
    ]);
  });

  it("die: one adverb, built from the first dius (expected:3998)", () => {
    // Ada builds both blocks from the first dius entry; the second repeats the first
    const lines = outputLines("die");
    expect(lines.slice(lines.indexOf("e                    SUFFIX"))).toEqual([
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "di.e                 ADV    POS",
      "dius, dia, dium  ADJ   [XEXDO]    lesser",
      "divine; w/supernatural radiance; divinely inspired; blessed, saint (Latham);",
    ]);
  });

  it("longe: nothing added beside the adverb longe (latin-words.com)", () => {
    expect(outputLines("longe")).toEqual([
      "long.e               ADJ    1 1 VOC S M POS",
      "longus, longa -um, longior -or -us, longissimus -a -um  ADJ   [XXXAO]",
      "long; tall; tedious, taking long time; boundless; far; of specific length/time;",
      "longe                ADV    POS",
      "longe, longius, longissime  ADV   [XXXAO]",
      "far (off), distant, a long way; by far; for a long while, far (in future/past);",
    ]);
  });

  it("sanctissime: the VOC S M SUPER also reads as sanctissi.me ADV (latin-words.com)", () => {
    expect(outputLines("sanctissime")).toEqual([
      "sanctissi.me         ADJ    1 1 VOC S M SUPER",
      "sanctus, sancta -um, sanctior -or -us, sanctissimus -a -um  ADJ   [XXXAX]",
      "consecrated, sacred, inviolable; venerable, august, divine, holy, pious, just;",
      "e                    SUFFIX",
      "-estly; -estily; most -ly, very -ly  Converting ADJ to ADV",
      "sanctissi.me         ADV    SUPER",
      "sanctus, sancta -um, sanctior -or -us, sanctissimus -a -um  ADJ   [XXXAX]",
      "consecrated, sacred, inviolable; venerable, august, divine, holy, pious, just;",
    ]);
  });

  it("perphide: so does a reading through a spelling trick (latin-words.com)", () => {
    expect(outputLines("perphide")).toEqual([
      "Word mod ph/f",
      "An internal 'ph' might be rendered by 'f'",
      "perfid.e             ADJ    1 1 VOC S M POS",
      "perfidus, perfida, perfidum  ADJ   [XXXBX]",
      "faithless, treacherous, false, deceitful;",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "perfid.e             ADV    POS",
      "perfidus, perfida, perfidum  ADJ   [XXXBX]",
      "faithless, treacherous, false, deceitful;",
    ]);
  });

  it("magnebone: so do both halves of a two-word split, the last first (latin-words.com)", () => {
    // Fix_Adverb walks the parse array from the end, and prints its caption
    // once (Xp.Ppp_Meaning). Ada then repeats magn.e ADV, once per ADJ
    // reading before it drops duplicates; the port prints it once.
    const lines = outputLines("magnebone");
    expect(lines.slice(lines.indexOf("e                    SUFFIX"))).toEqual([
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "bon.e                ADV    POS",
      "bonus, bona -um, melior -or -us, optimus -a -um  ADJ   [XXXAO]",
      "good, honest, brave, noble, kind, pleasant, right, useful; valid; healthy;",
      "e                    SUFFIX",
      "magn.e               ADV    POS",
      "magnus, magna -um, major -or -us, maximus -a -um  ADJ   [XXXAO]",
      "large/great/big/vast/huge; much; powerful; tall/long/broad; extensive/spacious;",
    ]);
  });

  it("inpure: nothing added, as the slur reads the adverb impure (latin-words.com)", () => {
    expect(outputLines("inpure")).toContainEqual("impure               ADV    POS");
    expect(outputLines("inpure")).not.toContainEqual(expect.stringContaining("Converting ADJ"));
  });

  it("improbe: improb.e ADV, and no slur, as the word itself reads (latin-words.com)", () => {
    expect(outputLines("improbe")).toEqual([
      "improb.e             ADJ    1 1 VOC S M POS",
      "improbus, improba, improbum  ADJ   [XXXAO]",
      "wicked/flagrant; morally unsound; greedy/rude; immoderate; disloyal; shameless;",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "improb.e             ADV    POS",
      "improbus, improba, improbum  ADJ   [XXXAO]",
      "wicked/flagrant; morally unsound; greedy/rude; immoderate; disloyal; shameless;",
    ]);
  });

  it("adcomode: so does a slur's adjective, as only the slur reads it (latin-words.com)", () => {
    expect(outputLines("adcomode")).toEqual([
      "Slur ad/a~",
      "An initial 'ad' may be rendered by a~",
      "accomod.e            ADJ    1 1 VOC S M POS",
      "accomodus, accomoda, accomodum  ADJ   [XXXEO]    uncommon",
      "fitting, convenient, suitable to, adapted to;",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "accomod.e            ADV    POS",
      "accomodus, accomoda, accomodum  ADJ   [XXXEO]    uncommon",
      "fitting, convenient, suitable to, adapted to;",
    ]);
  });

  it("perfideque: so does the base of a tackon (latin-words.com)", () => {
    expect(outputLines("perfideque")).toEqual([
      "que                  TACKON",
      "-que = and (enclitic, translated before attached word); completes plerus/uter;",
      "perfid.e             ADJ    1 1 VOC S M POS",
      "perfidus, perfida, perfidum  ADJ   [XXXBX]",
      "faithless, treacherous, false, deceitful;",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "perfid.e             ADV    POS",
      "perfidus, perfida, perfidum  ADJ   [XXXBX]",
      "faithless, treacherous, false, deceitful;",
    ]);
  });

  it("grassime: so does a syncope's (latin-words.com)", () => {
    expect(rawLines("grassime")).toEqual([
      "Syncope   s => vis",
      "",
      "gravissi.me          ADJ    3 2 VOC S M SUPER",
      "gravis, grave, gravior -or -us, gravissimus -a -um  ADJ   [XXXAX]",
      "heavy; painful; important; serious; pregnant; grave, oppressive, burdensome;",
      "e                    SUFFIX",
      "-estly; -estily; most -ly, very -ly  Converting ADJ to ADV",
      "gravissi.me          ADV    SUPER",
      "gravis, grave, gravior -or -us, gravissimus -a -um  ADJ   [XXXAX]",
      "heavy; painful; important; serious; pregnant; grave, oppressive, burdensome;",
    ]);
  });

  it("grasime: so does the syncope a spelling trick reads (latin-words.com)", () => {
    expect(rawLines("grasime")).toEqual([
      "Word mod s -> ss",
      "A doubled consonant may be rendered by just the single  MEDIEVAL",
      "Syncope   s => vis",
      "",
      "gravissi.me          ADJ    3 2 VOC S M SUPER",
      "gravis, grave, gravior -or -us, gravissimus -a -um  ADJ   [XXXAX]",
      "heavy; painful; important; serious; pregnant; grave, oppressive, burdensome;",
      "e                    SUFFIX",
      "-estly; -estily; most -ly, very -ly  Converting ADJ to ADV",
      "gravissi.me          ADV    SUPER",
      "gravis, grave, gravior -or -us, gravissimus -a -um  ADJ   [XXXAX]",
      "heavy; painful; important; serious; pregnant; grave, oppressive, burdensome;",
    ]);
  });

  it("imerobe, plurime: adverbs of two degrees keep Ada's caption (latin-words.com)", () => {
    // Ada's one caption is the degree of the first ADJ of the earliest run,
    // which the port doesn't keep, so each adverb keeps its own: Ada prints
    // the SUPER caption for imerobe and the POS one for plurime.
    expect(outputLines("imerobe")).toContainEqual(
      "-estly; -estily; most -ly, very -ly  Converting ADJ to ADV",
    );
    expect(outputLines("plurime")).toContainEqual("-ly; -ily;  Converting ADJ to ADV");
  });

  it("improse: the word's own syncope's adverb before the slur's (latin-words.com)", () => {
    expect(rawLines("improse")).toEqual([
      "Word mod imp/inp",
      "An initial 'inp' may be rendered by 'imp'",
      "Syncope   s => vis",
      "",
      "inprovis.e           ADJ    1 1 VOC S M POS",
      "inprovisus, inprovisa, inprovisum  ADJ   [XXXCO]",
      "unforeseen/unexpected; [de improviso => unexpectedly/suddenly, without warning]",
      "Syncope   s => vis",
      "improvis.e           ADJ    1 1 VOC S M POS",
      "improvisus, improvisa, improvisum  ADJ   [XXXBO]",
      "unforeseen/unexpected; [de improviso => unexpectedly/suddenly, without warning]",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "improvis.e           ADV    POS",
      "improvisus, improvisa, improvisum  ADJ   [XXXBO]",
      "unforeseen/unexpected; [de improviso => unexpectedly/suddenly, without warning]",
      "e                    SUFFIX",
      "inprovis.e           ADV    POS",
      "inprovisus, inprovisa, inprovisum  ADJ   [XXXCO]",
      "unforeseen/unexpected; [de improviso => unexpectedly/suddenly, without warning]",
    ]);
  });

  it("milice: an adverb from each suffix's block, the last block's first (latin-words.com)", () => {
    // A suffix line ends Ada's run of ADJ readings, so each block makes its
    // own adverb, from the run's first ADJ
    expect(outputLines("milice")).toEqual([
      "ic                   SUFFIX",
      "-ic; of, pertaining/belonging to; connected with; derived/coming from (place);",
      "milic.e              ADJ    1 1 VOC S M POS",
      "mille, milis  N (3rd) N   [XXXDS]    lesser",
      "thousand; thousands (men/things); miles; [~ passuum => thousand paces = 1 mile]",
      "c                    SUFFIX",
      "-ic; of, pertaining/belonging to; connected with; derived/coming from (place);",
      "milic.e              ADJ    1 1 VOC S M POS",
      "milium, milii  N (2nd) N   [XXXDO]    lesser",
      "millet;",
      "milium, mili(i)  N (2nd) N   [XXXDX]    lesser",
      "thousands (pl.);",
      "e                    SUFFIX",
      "-ly; -ily;  Converting ADJ to ADV",
      "milic.e              ADV    POS",
      "milium, milii  N (2nd) N   [XXXDO]    lesser",
      "millet;",
      "e                    SUFFIX",
      "milic.e              ADV    POS",
      "mille, milis  N (3rd) N   [XXXDS]    lesser",
      "thousand; thousands (men/things); miles; [~ passuum => thousand paces = 1 mile]",
    ]);
  });
});

// ---------------------------------------------------------------------------
// Ada's Two_Words (tricks.adb:512) splits a word only where the right half has
// at least 3 letters, and reads each half with Word, so a half can be a
// tackon or packon reading. Ada expected from aeneid-expected.txt unless
// marked latin-words.com.
// ---------------------------------------------------------------------------

describe("ada-compat: two-word splits", () => {
  it("barcaei, garamantide: no split before a 2-letter half (expected:2289, 10076)", () => {
    expect(engine.parseWord("barcaei").twoWordResult).toBeNull();
    expect(engine.parseWord("garamantide").twoWordResult).toBeNull();
  });

  it("idemmet: idem + met, idem read as i + -dem (latin-words.com)", () => {
    // met parses, but only as an imperative the sweep drops, as in Ada
    expect(outputLines("idemmet")).toEqual([
      "Two words",
      "May be 2 words combined (idem+met) If not obvious, probably incorrect",
      "dem                  TACKON",
      "TACKON w/i-ea-id   idem => same;",
      "i                    PRON   4 2 NOM S M",
      "i                    PRON   4 2 NOM S N",
      "i                    PRON   4 2 ACC S N",
      "idem, eadem, idem  PRON   [XXXAX]",
      "(w/-dem ONLY, idem, eadem, idem) same, the same, the very same, also;",
    ]);
  });

  it("quidamcumque: quidam + cumque, quidam read as qui + -dam (latin-words.com)", () => {
    expect(outputLines("quidamcumque")).toEqual(
      expect.arrayContaining([
        "May be 2 words combined (quidam+cumque) If not obvious, probably incorrect",
        "dam                  TACKON",
        "PACKON w/qui => certain; a certain (one); a certain thing;",
        "qu.i                 PRON   1 0 NOM S M",
        "cumque               ADV    POS",
      ]),
    );
  });

  it("registecum: regis + tecum, with two readings under -cum (latin-words.com)", () => {
    expect(engine.parseWord("registecum").twoWordResult?.right).toBe("tecum");
  });

  it("regishuiusmodi: no split, as the right half ends in -modi over one reading (latin-words.com)", () => {
    expect(engine.parseWord("regishuiusmodi").twoWordResult).toBeNull();
  });

  it("siana, perens: no left half that is a common prefix, so both are UNKNOWN (latin-words.com)", () => {
    expect(outputLines("siana")).toEqual([]);
    expect(outputLines("perens")).toEqual([]);
  });

  // Double_Consonants returns only from itself, so Try_Tricks goes on to
  // Two_Words (tricks.adb:757-768). Two_Words overwrites the shared trick
  // explanation, which Ada prints once, at the first trick line
  // (list_package.adb:286-302).
  it("suger, atuis: Two words still runs after a doubled consonant, and explains both (latin-words.com)", () => {
    expect(rawLines("suger")).toEqual([
      "Word mod g -> gg",
      "May be 2 words combined (su+ger) If not obvious, probably incorrect",
      "Two words",
    ]);
    expect(rawLines("atuis")).toEqual([
      "Word mod t -> tt",
      "May be 2 words combined (at+uis) If not obvious, probably incorrect",
      "Two words",
      "vis                  V      6 2 PRES ACTIVE  IND 2 S",
      "vis  X   [XXXAX]",
      "be willing; wish;",
      "at                   CONJ",
      "at  CONJ   [XXXAO]",
      "but, but on the other hand; on the contrary; while, whereas; but yet; at least;",
      "uis                  N      3 3 NOM S F",
      "uis                  N      3 3 VOC S F",
      "u.is                 N      3 3 GEN S F",
      "u.is                 N      3 3 ACC P F                   Early",
      "vis, vis  N (3rd) F   [XXXAX]",
      "strength (sg. only), force, power, might, violence;",
      "uis                  N      3 3 NOM S F",
      "uis                  N      3 3 VOC S F",
      "vis, viris  N (3rd) F   [XXXAX]",
      "strength (bodily) (pl.), force, power, might, violence; resources; large body;",
    ]);
  });

  it("promiset: the doubled consonant's own readings come before Two words (latin-words.com)", () => {
    expect(rawLines("promiset")).toEqual([
      "Word mod s -> ss",
      "May be 2 words combined (promi+set) If not obvious, probably incorrect",
      "Syncope s/x => +is",
      "Syncopated perfect sometimes drops the 'is' after 's' or 'x'",
      "promis.isset         V      3 1 PLUP ACTIVE  SUB 3 S",
      "promitto, promittere, promisi, promissus  V (3rd)   [XXXAX]",
      "promise;",
      "Two words",
      "prom.i               N      2 1 GEN S M",
      "prom.i               N      2 1 LOC S M",
      "prom.i               N      2 1 NOM P M",
      "prom.i               N      2 1 VOC P M",
      "promus, promi  N (2nd) M   [XXXDX]    lesser",
      "butler; steward;",
      "prom.i               V      3 1 PRES PASSIVE INF 0 X",
      "promo, promere, prompsi, promptus  V (3rd)   [XXXBX]",
      "promo, promere, promsi, promptus  V (3rd)   [XXXDX]    lesser",
      "take/bring out/forth; bring into view; bring out/display on the stage;",
      "set                  CONJ",
      "set  CONJ   [XXXBX]",
      "but, but also; yet; however, but in fact/truth; not to mention; yes but;",
    ]);
  });
});

// ---------------------------------------------------------------------------
// Ada's makedict files the one stem of a CARD, ORD, DIST or ADVERB numeral
// under stem key 1, 2, 3 or 4, the key its inflections use
// (makedict_main.adb:226). Ada expected from aeneid-expected.txt.
// ---------------------------------------------------------------------------

describe("ada-compat: single-stem numerals", () => {
  it("totiens: tot.iens ADVERB, not two words (expected:27352)", () => {
    expect(outputLines("totiens")).toEqual([
      "tot.iens             NUM    2 0 X   X X ADVERB            Early",
      "tot  NUM   [XXXAO]",
      "as/so often, so many times, such a great number of times; that number of times;",
    ]);
  });

  it("tot: the CARD reading has only the CARD meaning (expected:9098)", () => {
    expect(outputLines("tot")).toEqual([
      "tot                  NUM    2 0 X   X X CARD",
      "tot  NUM   [XXXDX]    lesser",
      "so many, such a number of; as many, so many; such a great number of;",
    ]);
  });
});

describe("ada-compat: deponent and semideponent voice", () => {
  it("gaudens: a semideponent participle keeps its voice (latin-words.com)", () => {
    expect(outputLines("gaudens")).toEqual([
      "gaud.ens             VPAR   2 1 NOM S X PRES ACTIVE  PPL",
      "gaud.ens             VPAR   2 1 VOC S X PRES ACTIVE  PPL",
      "gaud.ens             VPAR   2 1 ACC S N PRES ACTIVE  PPL",
      "gaudeo, gaudere, gavisus sum  V (2nd) SEMIDEP   [XXXAX]",
      "be glad, rejoice;",
    ]);
  });

  it("audet: so does a semideponent verb (latin-words.com)", () => {
    expect(outputLines("audet")).toEqual([
      "aud.et               V      2 1 PRES ACTIVE  IND 3 S",
      "audeo, audere, ausus sum  V (2nd) SEMIDEP   [XXXAO]",
      "intend, be prepared; dare/have courage (to go/do), act boldly, venture, risk;",
    ]);
  });

  it("comitabor: comito and comitor share one line, with comito's voice (latin-words.com)", () => {
    expect(outputLines("comitabor")).toEqual([
      "comit.abor           V      1 1 FUT  PASSIVE IND 1 S",
      "comito, comitare, comitavi, comitatus  V (1st) TRANS   [XXXCO]",
      "accompany, go along with; attend (funeral); follow (camp); grow alongside;",
      "comitor, comitari, comitatus sum  V (1st) DEP   [XXXAO]",
      "join as an attendant, guard/escort; accompany, follow; attend (funeral);",
      "go/be carried with; be retained/stay/grow/join with; be connected with; occur;",
    ]);
  });

  it("insequitur: insequor comes first, so the line has no voice (latin-words.com)", () => {
    expect(outputLines("insequitur")).toEqual([
      "insequ.itur          V      3 1 PRES         IND 3 S",
      "insequor, insequi, insecutus sum  V (3rd) DEP   [XXXBX]",
      "follow/come after; attack; overtake; pursue (hostile); come after (time);",
      "insequo, insequere, -, -  V (3rd)   [BXXFO]    Early  veryrare",
      "tell; tell of; relate (L+S); declare; pursue the narration; tell me about it;",
    ]);
  });

  it("dignetur: digno and dignor share the line and the meaning (latin-words.com)", () => {
    expect(outputLines("dignetur")).toEqual([
      "dign.etur            V      1 1 PRES PASSIVE SUB 3 S",
      "digno, dignare, dignavi, dignatus  V (1st) TRANS   [XXXAO]",
      "dignor, dignari, dignatus sum  V (1st) DEP   [XXXDO]    lesser",
      "deem/consider/think worthy/becoming/deserving/fit (to); deign, condescend;",
    ]);
  });

  it("adversata: so do the participles of adverso and adversor (latin-words.com)", () => {
    expect(outputLines("adversata")).toEqual([
      "adversat.a           VPAR   1 1 NOM S F PERF PASSIVE PPL",
      "adversat.a           VPAR   1 1 VOC S F PERF PASSIVE PPL",
      "adversat.a           VPAR   1 1 ABL S F PERF PASSIVE PPL",
      "adversat.a           VPAR   1 1 NOM P N PERF PASSIVE PPL",
      "adversat.a           VPAR   1 1 VOC P N PERF PASSIVE PPL",
      "adversat.a           VPAR   1 1 ACC P N PERF PASSIVE PPL",
      "adverso, adversare, adversavi, adversatus  V (1st) TRANS   [XXXFO]    veryrare",
      "apply (the mind), direct (the attention);",
      "adversor, adversari, adversatus sum  V (1st) DEP   [XXXBO]",
      "be against (w/DAT), oppose, withstand;",
    ]);
  });

  it("miserere: miseror keeps its own line, as misereo comes between (expected:16265)", () => {
    const lines = outputLines("miserere");
    expect(lines).toContainEqual("miser.ere            V      1 1 PRES PASSIVE SUB 2 S");
    expect(lines).toContainEqual("miser.ere            V      1 1 PRES         SUB 2 S");
  });

  it("aptum: so does apiscor, as its participles follow apio's supine (expected:24641)", () => {
    expect(outputLines("aptum")).toContainEqual(
      "apt.um               VPAR   3 1 NOM S N PERF         PPL",
    );
  });
});

describe("ada-compat: numeral values", () => {
  it("uni: a CARD's meaning is its value (latin-words.com)", () => {
    expect(block("uni", "un.i                 NUM", 3)).toEqual([
      "un.i                 NUM    1 1 DAT S X CARD",
      "unus -a -um, primus -a -um, singuli -ae -a, semel  NUM   [XXXAX]",
      " 1 - (CARD answers 'how many');",
    ]);
  });

  it("prima: so is an ORD's (latin-words.com)", () => {
    expect(block("prima", "prim.a               NUM    1 1 ACC P N ORD", 3)).toEqual([
      "prim.a               NUM    1 1 ACC P N ORD",
      "unus -a -um, primus -a -um, singuli -ae -a, semel  NUM   [XXXAX]",
      " 1th - (ORD, 'in series'); (a/the) 1th (part) (fract w/pars?);",
    ]);
  });

  it("bini: and a DIST's (latin-words.com)", () => {
    expect(block("bini", "bin.i                NUM", 4)).toEqual([
      "bin.i                NUM    1 2 NOM P M DIST",
      "bin.i                NUM    1 2 VOC P M DIST",
      "duo -ae o, secundus -a -um, bini -ae -a, bis  NUM   [XXXAX]",
      " 2 each/apiece/times/fold/together/at a time - 'how many each'; by  2s;",
    ]);
  });

  it("bis: and an ADVERB's (latin-words.com)", () => {
    expect(outputLines("bis")).toEqual([
      "bis                  NUM    1 2 X   X X ADVERB",
      "duo -ae o, secundus -a -um, bini -ae -a, bis  NUM   [XXXAX]",
      " 2 times, on 2 occasions - (ADVERB answers 'how often');",
    ]);
  });
});

describe("ada-compat: supines of V 3 4", () => {
  it("ventum: the supine keeps 3 4, as Ada fixes only V lines to 4 1 (expected:7578)", () => {
    expect(outputLines("ventum")).toContainEqual("vent.um              SUPINE 3 4 ACC S N");
  });

  it("auditum: so does every 4th conjugation supine (latin-words.com)", () => {
    expect(outputLines("auditum")).toContainEqual("audit.um             SUPINE 3 4 ACC S N");
  });
});

describe("ada-compat: syncope readings", () => {
  it("amore: a syncope that reads a perfect keeps every reading (latin-words.com)", () => {
    expect(block("amore", "Syncope", 8)).toEqual([
      "Syncope   r => v.r",
      "Syncopated perfect often drops the 'v' and contracts vowel",
      "amov.ere             V      2 1 PRES ACTIVE  INF 0 X",
      "amov.ere             V      2 1 PRES PASSIVE IND 2 S",
      "amov.ere             V      2 1 PRES PASSIVE IMP 2 S",
      "amov.ere             V      2 1 PERF ACTIVE  IND 3 P",
      "amoveo, amovere, amovi, amotus  V (2nd) TRANS   [XXXAO]",
      "move/take/put away, remove, steal; banish, cause to go away; withdraw, retire;",
    ]);
  });

  it("disi: s => vis keeps divisi's readings, though the last is divisus N, under a blank explanation (latin-words.com)", () => {
    // Ada keeps this rule's readings whatever the last is, and explains them
    // only when it is a perfect (tricks.adb:131-144).
    expect(rawLines("disi")).toEqual([
      "Syncope   s => vis",
      "",
      "divis.i              V      3 1 PERF ACTIVE  IND 1 S",
      "divido, dividere, divisi, divisus  V (3rd)   [XXXAX]",
      "divis.i              VPAR   3 1 GEN S M PERF PASSIVE PPL",
      "divis.i              VPAR   3 1 GEN S N PERF PASSIVE PPL",
      "divis.i              VPAR   3 1 NOM P M PERF PASSIVE PPL",
      "divis.i              VPAR   3 1 VOC P M PERF PASSIVE PPL",
      "divide; separate, break up; share, distribute; distinguish;",
    ]);
  });

  it("grassimus, lessimus: s => vis keeps a reading with no perfect at all (latin-words.com)", () => {
    expect(rawLines("grassimus")).toEqual([
      "Syncope   s => vis",
      "",
      "gravissi.mus         ADJ    3 2 NOM S M SUPER",
      "gravis, grave, gravior -or -us, gravissimus -a -um  ADJ   [XXXAX]",
      "heavy; painful; important; serious; pregnant; grave, oppressive, burdensome;",
    ]);
    // The syncope reads, so Two words (lessi + mus) doesn't run.
    expect(rawLines("lessimus")).toEqual([
      "Syncope   s => vis",
      "",
      "levissi.mus          ADJ    3 2 NOM S M SUPER",
      "levis, leve, levior -or -us, levissimus -a -um  ADJ   [XXXBX]",
      "light, thin, trivial, trifling, slight; gentle; fickle, capricious; nimble;",
      "smooth; slippery, polished, plain; free from coarse hair/harsh sounds;",
    ]);
  });

  it("paris: so does paveris, with paveo's present (latin-words.com)", () => {
    expect(outputLines("paris")).toContainEqual(
      "pav.eris             V      2 1 PRES PASSIVE IND 2 S",
    );
  });

  it("dux: no syncope, as the s/x rule stops two letters short of the end (expected:6382)", () => {
    expect(outputLines("dux")).toEqual([
      "dux                  N      3 1 NOM S M",
      "dux                  N      3 1 VOC S M",
      "dux, ducis  N (3rd) M   [XXXAX]",
      "leader, guide; commander, general; Duke (medieval, Bee);",
    ]);
  });
});

// Ada's Order_Parse_Array sorts a word's readings by dictionary line, then an
// entry's readings by Quality_Record's "<" (inflections_package.adb:40-214):
// declension, number, case, gender, in the order of Ada's enumerations, where
// LOC comes between GEN and DAT.
describe("ada-compat: entries and their readings in Ada's order", () => {
  it("venis: entries by dictionary line, D_K then MNPC in Ada's Compare (expected:56-71)", () => {
    expect(outputLines("venis")).toEqual([
      "ven.is               N      1 1 LOC P F",
      "ven.is               N      1 1 DAT P F",
      "ven.is               N      1 1 ABL P F",
      "vena, venae  N (1st) F   [XXXBX]",
      "blood-vessel, vein; artery; pulse; fissure, pore, cavity; vein of ore/talent;",
      "ven.is               N      2 2 LOC P N",
      "ven.is               N      2 2 DAT P N",
      "ven.is               N      2 2 ABL P N",
      "venum, veni  N (2nd) N   [XXXCO]",
      "sale, purchase; (only sg. ACC/DAT w/dare); [venum dare => put up for sale];",
      "veni.s               V      6 1 PRES ACTIVE  IND 2 S",
      "veneo, venire, venivi(ii), venitus  V   [XXXBO]",
      "go for sale, be sold (as slave), be disposed of for (dishonorable/venal) gain;",
      "ven.is               V      4 1 PRES ACTIVE  IND 2 S",
      "venio, venire, veni, ventus  V (4th)   [XXXAX]",
      "come;",
    ]);
  });

  it("pectore: LOC before DAT and ABL (expected:200-204)", () => {
    expect(outputLines("pectore")).toEqual([
      "pector.e             N      3 2 LOC S N",
      "pector.e             N      3 2 DAT S N                   Early",
      "pector.e             N      3 2 ABL S N",
      "pectus, pectoris  N (3rd) N   [XBXAX]",
      "breast, heart; feeling, soul, mind;",
    ]);
  });
});

// Ada's Cycle_Over_Pa (list_package.adb:322-453) starts a new group of
// readings where the part of speech changes, even within one entry, and
// Put_Parse_Details (list_package.adb:658-680) prints an entry's dictionary
// line after its first group and its meaning after its last.
describe("ada-compat: the dictionary line after an entry's first part of speech", () => {
  it("infixi: the V reading, the dictionary line, then the VPAR readings (expected:192-198)", () => {
    expect(outputLines("infixi")).toEqual([
      "infix.i              V      3 1 PERF ACTIVE  IND 1 S",
      "infigo, infigere, infixi, infixus  V (3rd)   [XXXDX]    lesser",
      "infix.i              VPAR   3 1 GEN S M PERF PASSIVE PPL",
      "infix.i              VPAR   3 1 GEN S N PERF PASSIVE PPL",
      "infix.i              VPAR   3 1 NOM P M PERF PASSIVE PPL",
      "infix.i              VPAR   3 1 VOC P M PERF PASSIVE PPL",
      "fasten (on), fix, implant, affix; impose; drive/thrust in;",
    ]);
  });

  it("fixum: the VPAR readings, the dictionary line, then the SUPINE (expected:811-817)", () => {
    expect(block("fixum", "fix.um", 7)).toEqual([
      "fix.um               VPAR   3 1 NOM S N PERF PASSIVE PPL",
      "fix.um               VPAR   3 1 VOC S N PERF PASSIVE PPL",
      "fix.um               VPAR   3 1 ACC S M PERF PASSIVE PPL",
      "fix.um               VPAR   3 1 ACC S N PERF PASSIVE PPL",
      "figo, figere, fixi, fixus  V (3rd)   [XXXBX]",
      "fix.um               SUPINE 3 1 ACC S N",
      "fasten, fix; pierce, transfix; establish;",
    ]);
  });
});

// Ada's Word reads a qu- word's packons (Qu, word_package.adb:1755-1845)
// before its dictionary readings (1852-1856), and List_Sweep's Sweeping
// (list_sweep.adb:529-581) sorts the readings between two fix lines as one set.
describe("ada-compat: readings that Ada sweeps as one set", () => {
  it("quamquam: the quam packon, then qu.am and quamquam CONJ by dictionary line (expected:20167-20174)", () => {
    expect(outputLines("quamquam")).toEqual([
      "quam                 TACKON",
      "PACKON w/quis =>  any; any man/person, anybody/anyone, any whatever, anything;",
      "qu.am                PRON   1 0 ACC S F",
      "qu  PACK   [XXXAX]",
      "(w/-quam) any, anyone (no pl.) (INDEF) anything; any man, any person;",
      "quamquam             CONJ",
      "quamquam  CONJ   [XXXDX]    lesser",
      "though, although; yet; nevertheless;",
    ]);
  });

  // Two_Words (tricks.adb:551-588) puts both halves in one parse array, with
  // no fix line between them, so they sort as one set.
  it("lenaeum: lena + eum, eum's is before lena by dictionary line (expected:10540-10549)", () => {
    expect(outputLines("lenaeum")).toEqual([
      "Two words",
      "May be 2 words combined (lena+eum) If not obvious, probably incorrect",
      "e.um                 PRON   4 1 ACC S M",
      "is, ea, id  PRON   [XXXAX]",
      "he/she/it/they (by GENDER/NUMBER); DEMONST: that, he/she/it, they/them;",
      "len.a                N      1 1 NOM S F",
      "len.a                N      1 1 VOC S F",
      "len.a                N      1 1 ABL S F",
      "lena, lenae  N (1st) F   [XXXDX]    lesser",
      "procuress; brothel-keeper;",
    ]);
  });

  it("hesperidum: hesperi + dum, the CONJ before Hesperus (expected:24688-24698)", () => {
    expect(outputLines("hesperidum")).toEqual([
      "Two words",
      "May be 2 words combined (hesperi+dum) If not obvious, probably incorrect",
      "dum                  CONJ",
      "dum  CONJ   [XXXAX]",
      "while, as long as, until; provided that;",
      "hesper.i             N      2 1 GEN S M",
      "hesper.i             N      2 1 LOC S M",
      "hesper.i             N      2 1 NOM P M",
      "hesper.i             N      2 1 VOC P M",
      "Hesperus, Hesperi  N (2nd) M   [XXXDX]    lesser",
      "evening-star;",
    ]);
  });

  it("registecum: tecum starts with the cum tackon, so regis sorts on its own, first (latin-words.com)", () => {
    // The port prints tu's headword, where Ada prints no dictionary line
    const lines = outputLines("registecum").filter((l) => l !== "tu  PRON   [XXXAX]");
    expect(lines).toEqual([
      "Two words",
      "May be 2 words combined (regis+tecum) If not obvious, probably incorrect",
      "reg.is               V      3 1 PRES ACTIVE  IND 2 S",
      "rego, regere, rexi, rectus  V (3rd)   [XXXAX]",
      "rule, guide; manage, direct;",
      "reg.is               N      3 1 GEN S M",
      "rex, regis  N (3rd) M   [XLXAX]",
      "king;",
      "cum                  TACKON",
      "TACKON with (enclitic with PRON 5 0); [w/ABL  mecum => at my house/with me];",
      "t.e                  PRON   5 2 ABL S C",
      "t.e                  PRON   5 2 ACC S C",
      "you (sing.); thou/thine/thee/thy (PERS); yourself/thyself (REFLEX);",
    ]);
  });
});

// Ada's Put_Parse_Details (list_package.adb:617-685) skips an entry's readings
// only when they equal the readings it printed last, so two entries with the
// same readings share them only when nothing comes between them.
describe("ada-compat: entries with the same readings, apart in the dictionary", () => {
  it("labores: labor, then laboro, then labos with its own readings (expected:4048-4062)", () => {
    expect(outputLines("labores")).toEqual([
      "labor.es             N      3 1 NOM P M",
      "labor.es             N      3 1 VOC P M",
      "labor.es             N      3 1 ACC P M",
      "labor, laboris  N (3rd) M   [XXXAO]",
      "labor/toil/exertion/effort/work; task/undertaking; production; childbirth;",
      "preoccupation/concern; struggle/suffering/distress/hardship/stress; wear+tear;",
      "labor.es             V      1 1 PRES ACTIVE  SUB 2 S",
      "laboro, laborare, laboravi, laboratus  V (1st)   [XXXAX]",
      "work, labor; produce, take pains; be troubled/sick/oppressed, be in distress;",
      "labor.es             N      3 1 NOM P M",
      "labor.es             N      3 1 VOC P M",
      "labor.es             N      3 1 ACC P M",
      "labos, laboris  N (3rd) M   [BXXAO]    Early",
      "labor/toil/exertion/effort/work; task/undertaking; production; childbirth;",
      "preoccupation/concern; struggle/suffering/distress/hardship/stress; wear+tear;",
    ]);
  });

  it("canebat: the two cano entries, with caneo between them (expected:776-784)", () => {
    expect(outputLines("canebat")).toEqual([
      "can.ebat             V      3 1 IMPF ACTIVE  IND 3 S",
      "cano, canere, cani, canitus  V (3rd)   [EXXFS]    Later  veryrare",
      "sing, celebrate, chant; crow; recite; play (music)/sound (horn); foretell;",
      "can.ebat             V      2 1 IMPF ACTIVE  IND 3 S",
      "caneo, canere, canui, -  V (2nd)   [XXXCO]",
      "be/become covered in white; be hoary, be white/gray (with age);",
      "can.ebat             V      3 1 IMPF ACTIVE  IND 3 S",
      "cano, canere, cecini, cantus  V (3rd)   [XXXAO]",
      "sing, celebrate, chant; crow; recite; play (music)/sound (horn); foretell;",
    ]);
  });
});

// Ada's Putting_Meaning (list_package.adb:669-679) holds back an entry's
// meaning when the next entry's is the same. It compares one DICTLINE line
// with the next, and a meaning's second and later lines start with "|", which
// no entry's first line does, so a meaning on several lines never waits.
describe("ada-compat: a meaning on several dictionary lines", () => {
  it("fingens: each fingo prints its three-line meaning (expected:7423-7433)", () => {
    expect(outputLines("fingens")).toEqual([
      "fing.ens             VPAR   3 1 NOM S X PRES ACTIVE  PPL",
      "fing.ens             VPAR   3 1 VOC S X PRES ACTIVE  PPL",
      "fing.ens             VPAR   3 1 ACC S N PRES ACTIVE  PPL",
      "fingo, fingere, finxi, fictus  V (3rd) TRANS   [XXXAO]",
      "mold, form, shape; create, invent; produce; imagine; compose; devise, contrive;",
      "adapt, transform into; modify (appearance/character/behavior); groom;",
      "make up (story/excuse); pretend, pose; forge, counterfeit; act insincerely;",
      "fingo, fingere, fixi, finctus  V (3rd) TRANS   [XXXEO]    uncommon",
      "mold, form, shape; create, invent; produce; imagine; compose; devise, contrive;",
      "adapt, transform into; modify (appearance/character/behavior); groom;",
      "make up (story/excuse); pretend, pose; forge, counterfeit; act insincerely;",
    ]);
  });

  // Ada's Osra holds the last group it printed, cresco's SUPINE, so its VPAR
  // and SUPINE readings print again before the second line
  it("cretum: cresco's readings again before its meaning's second line (expected:9690-9715)", () => {
    expect(outputLines("cretum")).toEqual([
      "cret.um              VPAR   3 1 NOM S N PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 VOC S N PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 ACC S M PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 ACC S N PERF PASSIVE PPL",
      "cerno, cernere, crevi, cretus  V (3rd) TRANS   [XXXAO]",
      "cret.um              SUPINE 3 1 ACC S N",
      "sift, separate, distinguish, discern, resolve, determine; see; examine; decide;",
      "cret.um              VPAR   3 1 NOM S N PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 VOC S N PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 ACC S M PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 ACC S N PERF PASSIVE PPL",
      "cresco, crescere, crevi, cretus  V (3rd) INTRANS   [XXXAO]",
      "cret.um              SUPINE 3 1 ACC S N",
      "come forth/to be; arise/spring (from); be born; become visible/great; grow (up)",
      "cret.um              VPAR   3 1 NOM S N PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 VOC S N PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 ACC S M PERF PASSIVE PPL",
      "cret.um              VPAR   3 1 ACC S N PERF PASSIVE PPL",
      "cret.um              SUPINE 3 1 ACC S N",
      "thrive, increase (size/number/honor), multiply; ascend; attain, be promoted;",
      "cret.um              ADJ    1 1 NOM S N POS",
      "cret.um              ADJ    1 1 VOC S N POS",
      "cret.um              ADJ    1 1 ACC S M POS",
      "cret.um              ADJ    1 1 ACC S N POS",
      "cretus, creta, cretum  ADJ   [XXXCS]",
      "born of; arisen/sprung/descended from;",
    ]);
  });

  it("refert: each refero prints its three-line meaning (expected:1573-1583)", () => {
    expect(outputLines("refert")).toEqual([
      "refer.t              V      3 2 PRES ACTIVE  IND 3 S",
      "refero, referre, rettuli, relatus  V   [XXXAO]",
      "bring/carry back/again/home; move/draw/force back, withdraw; go back, return;",
      "report (on), bring back news; record/enter; propose/open debate; assign/count;",
      "give/pay back, render, tender; restore; redirect; revive, repeat; recall;",
      "refero, referre, retuli, relatus  V   [XXXEO]    uncommon",
      "bring/carry back/again/home; move/draw/force back, withdraw; go back, return;",
      "report (on), bring back news; record/enter; propose/open debate; assign/count;",
      "give/pay back, render, tender; restore; redirect; revive, repeat; recall;",
      "refert, referre, retulit, relatus est  V IMPERS   [XXXBO]",
      "it matters/makes a difference/is of importance; matter/be of importance (PERS);",
    ]);
  });
});

// Ada's Enclitic (parse.adb:524-602) reads the base, then the whole word again
// with only fixes (Do_Only_Fixes), which skips the dictionary search but not
// the uniques or the qu- packons. So they print again after the base.
describe("ada-compat: an enclitic's word read again", () => {
  it("quocumque: the cumque packon again after -que (expected:32209-32232)", () => {
    expect(outputLines("quocumque")).toEqual([
      "cumque               TACKON",
      "PACKON w/qui => whoever; whatever; everyone who, all that, anything that;",
      "qu.o                 PRON   1 0 ABL S M",
      "qu.o                 PRON   1 0 ABL S N",
      "qu  PACK   [XXXAX]",
      "(w/-cumque) who/whatever, no matter who/what, in any time/way, however small;",
      "quocumque            ADV    POS",
      "quocumque  ADV   [XXXCO]",
      "wherever, to/in any place/quarter to which/whatever, whithersoever; anywhere;",
      "que                  TACKON",
      "-que = and (enclitic, translated before attached word); completes plerus/uter;",
      "cum                  TACKON",
      "PACKON w/qui pron with ABL => with what, with whom;",
      "qu.o                 PRON   1 0 ABL S M",
      "qu.o                 PRON   1 0 ABL S N",
      "qu  PACK   [XXXAX]",
      "(w/-cumque) who/whatever, no matter who/what, in any time/way, however small;",
      "(w/-cum) only ABL with whom?, with which?;",
      "cumque               TACKON",
      "PACKON w/qui => whoever; whatever; everyone who, all that, anything that;",
      "qu.o                 PRON   1 0 ABL S M",
      "qu.o                 PRON   1 0 ABL S N",
      "qu  PACK   [XXXAX]",
      "(w/-cumque) who/whatever, no matter who/what, in any time/way, however small;",
    ]);
  });

  it("unicuique: -que on unicui, which reads nothing, then the unique again (latin-words.com)", () => {
    expect(outputLines("unicuique")).toEqual([
      "unicuique            PRON   1 0 DAT S X",
      "unicuique  X   [XXXDW]    lesser",
      "each one;",
      "que                  TACKON",
      "-que = and (enclitic, translated before attached word); completes plerus/uter;",
      "unicuique            PRON   1 0 DAT S X",
      "unicuique  X   [XXXDW]    lesser",
      "each one;",
    ]);
  });

  it("quantumcumque: the uniques again, but not the ADV from DICTLINE (latin-words.com)", () => {
    const UNIQUES = [
      "quantumcumque        N      2 2 NOM S N",
      "quantumcumque  X   [XXXDO]    lesser",
      "quantumcumque        N      2 2 ACC S N",
      "however much/little; as much as; whatever;",
    ];
    expect(outputLines("quantumcumque")).toEqual([
      ...UNIQUES,
      "quantumcumque        ADV    POS",
      "quantumcumque  ADV   [XXXDO]    lesser",
      "as far as; to whatever degree;",
      "que                  TACKON",
      "-que = and (enclitic, translated before attached word); completes plerus/uter;",
      ...UNIQUES,
    ]);
  });
});

describe("ada-compat: tickons, as Ada's Qu pass reads them", () => {
  const CUM = [
    "cum                  ADV    POS",
    "cum  ADV   [XXXAO]",
    "when, at the time/on each occasion/in the situation that; after; since/although",
    "as soon; while, as (well as); whereas, in that, seeing that; on/during which;",
    "cum                  PREP   ABL",
    "cum  PREP  ABL   [XXXAO]",
    "with, together/jointly/along/simultaneous with, amid; supporting; attached;",
    "under command/at the head of; having/containing/including; using/by means of;",
  ];
  const SEU = [
    "seu  CONJ   [XXXAX]",
    "or if; or; [sive ... sive => whether ... or, either ... or];",
  ];

  it("ecquando: no qu- pronoun after ec, so Two words (latin-words.com)", () => {
    expect(outputLines("ecquando")).toEqual([
      "Two words",
      "May be 2 words combined (ec+quando) If not obvious, probably incorrect",
      "ec                   PRON   3 1 NOM S F",
      "ec  X   [EXXEW]    Later  uncommon",
      "this; person/thing present/just mentioned/in this place; ((h)(a)ec); +DEMONS;",
      "ec                   PRON   3 1 NOM P N",
      "ec                   PRON   3 1 ACC P N",
      "these (pl.); persons/things/conditions present/here/just mentioned; +DEMONS;",
      "quando               ADV    POS",
      "quando  ADV   [XXXAX]",
      "when (interog), at what time; at any time (indef adv);",
      "quando               CONJ",
      "quando  CONJ   [XXXDX]    lesser",
      "when, since, because; [si quando => if ever];",
    ]);
  });

  it("seucum, sevcum: nor after seu, which reads u = v (latin-words.com)", () => {
    expect(outputLines("seucum")).toEqual([
      "Two words",
      "May be 2 words combined (seu+cum) If not obvious, probably incorrect",
      ...CUM,
      "seu                  CONJ",
      ...SEU,
    ]);
    expect(outputLines("sevcum")).toEqual([
      "Two words",
      "May be 2 words combined (sev+cum) If not obvious, probably incorrect",
      ...CUM,
      "sev                  CONJ",
      ...SEU,
    ]);
  });

  it("siquidam, nequidam: a packon after the tickon (latin-words.com)", () => {
    // Ada also prints qu.i PRON 1 0 DAT S X, a cu- ending on the qu stem,
    // which tryPackons leaves out as it keeps the stem key, as for quidam
    const quidam = [
      "dam                  TACKON",
      "PACKON w/qui => certain; a certain (one); a certain thing;",
      "qu.i                 PRON   1 0 NOM P M",
      "qu  PACK   [XXXBX]",
      "qu.i                 PRON   1 0 NOM S M",
      "(w/-dam) certain; as INDEF a certain thing; somebody, one, something;",
    ];
    expect(outputLines("siquidam")).toEqual([
      "si                   PREFIX",
      "if, when, in so much, even if (assumed fact/wish/unfinished, w/qui);",
      ...quidam,
    ]);
    expect(outputLines("nequidam")).toEqual([
      "ne                   PREFIX",
      "not (introducing negative clause, w/qui); verily, truely  (affirmative particle",
      ...quidam,
    ]);
  });

  it("siquis, nescioquo: only qu- pronouns after the tickon, not queo or quo ADV (latin-words.com)", () => {
    // Ada prints the pronoun's meanings without the port's headwords (#41)
    const siquis = outputLines("siquis");
    expect(siquis.slice(0, 4)).toEqual([
      "si                   PREFIX",
      "if, when, in so much, even if (assumed fact/wish/unfinished, w/qui);",
      "qu.is                PRON   1 0 DAT P X",
      "qu.is                PRON   1 0 ABL P X",
    ]);
    expect(siquis).not.toContain("qui.s                V      6 1 PRES ACTIVE  IND 2 S");
    const nescioquo = outputLines("nescioquo");
    expect(nescioquo.slice(0, 4)).toEqual([
      "nescio               PREFIX",
      "(w/qui/quis) nescioquis=> some (unknown/unspecified), one/someone or other;",
      "qu.o                 PRON   1 0 ABL S M",
      "qu.o                 PRON   1 0 ABL S N",
    ]);
    expect(nescioquo).not.toContain("quo                  ADV    POS");
  });

  it("ecquid, necui: the tickon reads beside the dictionary, its pronouns ranked with it (latin-words.com)", () => {
    expect(outputLines("ecquid").slice(0, 7)).toEqual([
      "ec                   PREFIX",
      "is there any...that? does any? (w/qui, sometimes w/nam) (passionate interrogati",
      "ecquid               ADV    POS",
      "ecquid  ADV   [XXXDX]    lesser",
      "at all? (interog.);",
      "qu.id                PRON   1 0 NOM S N",
      "qu.id                PRON   1 0 ACC S N",
    ]);
    expect(outputLines("necui").slice(0, 6)).toEqual([
      "ne                   PREFIX",
      "not (introducing negative clause, w/qui); verily, truely  (affirmative particle",
      "necu.i               V      1 1 PERF ACTIVE  IND 1 S",
      "neco, necare, necui, nectus  V (1st) TRANS   [BXXFO]    Early  veryrare",
      "kill/murder; put to death; suppress, destroy; kill (plant); quench/drown (fire)",
      "cu.i                 PRON   1 0 DAT S X",
    ]);
  });

  it("nequo, nequod: the tickon stops the prefixes, so not ne- (ADV) too (latin-words.com)", () => {
    const tickon = [
      "ne                   PREFIX",
      "not (introducing negative clause, w/qui); verily, truely  (affirmative particle",
    ];
    for (const [word, form] of [
      ["nequo", "qu.o                 PRON   1 0 ABL S M"],
      ["nequod", "qu.od                PRON   1 0 NOM S N"],
    ] as const) {
      const lines = outputLines(word);
      expect(lines.slice(0, 3)).toEqual([...tickon, form]);
      expect(lines).not.toContain("not;");
    }
  });
});

describe("ada-compat: a prefix and a suffix, as Ada's Apply_Suffix reads them", () => {
  it("asentem, asantem: a- on the stem -t- leaves, as none is in the dictionary (latin-words.com)", () => {
    const head = [
      "a                    PREFIX",
      "- away, off; - aside;",
      "t                    SUFFIX",
      "try to do -, keep doing - (Intensive/Iterative - forcible or iterative action);",
    ];
    expect(outputLines("asentem")).toEqual([
      ...head,
      "sent.em              V      1 1 PRES ACTIVE  SUB 1 S",
      "seneo, senere, -, -  V (2nd)   [XXXDX]    lesser",
      "be old;",
    ]);
    expect(outputLines("asantem")).toEqual([
      ...head,
      "sant.em              V      1 1 PRES ACTIVE  SUB 1 S",
      "sano, sanare, sanavi, sanatus  V (1st)   [XXXDX]    lesser",
      "cure, heal; correct; quiet;",
    ]);
  });

  it("birum: not bi- + R. + -um, as no suffix goes on an abbreviation, so b/p reads it (latin-words.com)", () => {
    expect(outputLines("birum")).toEqual([
      "Word mod b/p",
      "An internal 'b' might be rendered by 'p'",
      "pir.um               N      2 1 ACC S F",
      "pir.um               N      2 1 GEN P F                   uncommon",
      "pirus, piri  N (2nd) F   [XXXDX]    lesser",
      "pear-tree;",
      "pir.um               N      2 2 NOM S N",
      "pir.um               N      2 2 VOC S N",
      "pir.um               N      2 2 ACC S N",
      "pir.um               N      2 2 GEN P N                   uncommon",
      "pirum, piri  N (2nd) N   [XXXDX]    lesser",
      "pear;",
    ]);
  });

  it("simulutos: the suffixes in ADDONS order, not by their entries' frequency (latin-words.com)", () => {
    expect(outputLines("simulutos")).toEqual([
      "ut                   SUFFIX",
      "-ed, having, having a, provided with; -able;",
      "simulut.os           ADJ    1 1 ACC P M POS",
      "simula, simulae  N (1st) F   [XAQFO]    veryrare",
      "normal flour produced from triticum; finest wheat flour (L+S);",
      "sim                  PREFIX",
      "one (numerical prefix), single, simple;",
      "t                    SUFFIX",
      "-ed, having, having a, provided with; -able;",
      "ulut.os              ADJ    1 1 ACC P M POS",
      "ulva, ulvae  N (1st) F   [XAXCO]",
      "sedge; (collective term) various grass/rush-like aquatic plants;",
    ]);
  });

  it("conveneree: con- on the stem -e- leaves, so not Two words (latin-words.com)", () => {
    // Ada's Fix_Adverb then prints the con line again before each adverb,
    // which the port doesn't yet
    expect(outputLines("conveneree").slice(0, 8)).toEqual([
      "con                  PREFIX",
      "- together; completely, strongly, forcibly, violently;",
      "e                    SUFFIX",
      "make of;",
      "venere.e             ADJ    1 1 VOC S M POS",
      "Venus, Veneris  N (3rd) F   [XEIAO]",
      "Venus, Roman goddess of sexual love and generation; planet Venus; charm/grace;",
      "sexual activity/appetite/intercourse; [~ tali => best dice throw];",
    ]);
  });

  it("auria, avria: aur is in the dictionary, so the suffixes first, then auri- (latin-words.com)", () => {
    // Prune_Stems tries the suffixes before the prefixes when Ada's last
    // dictionary search found an entry, and the prefixes too when the last
    // suffix that fits a stem reads nothing. No slur, syncope, tackon or
    // enclitic fits auria, so that search is its own, which finds aur
    const auria = (stem: string) => [
      "i                    SUFFIX",
      "art or craft done by the person (abstract noun of person); office of, -ship;",
      `${stem}.a               N      1 1 NOM S F`,
      `${stem}.a               N      1 1 VOC S F`,
      `${stem}.a               N      1 1 ABL S F`,
      "aura, aurae  N (1st) F   [XXXBO]",
      "breeze, breath (of air), wind; gleam; odor, stench; vapor; air (pl.), heaven;",
      "aurum, auri  N (2nd) N   [XXXAO]",
      "gold (metal/color), gold money, riches;",
      "auris, auris  N (3rd) F   [XXXAO]",
      'ear; hearing; a discriminating sense of hearing, "ear" (for); pin on plow;',
      "i                    SUFFIX",
      "makes abstract noun of the verb; place/instrument/result of verb action;",
      `${stem}.a               N      2 2 NOM P N`,
      `${stem}.a               N      2 2 VOC P N`,
      `${stem}.a               N      2 2 ACC P N`,
      "auro, aurare, auravi, auratus  V (1st) TRANS   [XXXEO]    uncommon",
      "gild, overlay with gold;",
      "auri                 PREFIX",
      "golden, gold-; of gold, gold-colored;",
      "a                    PREP   ABL",
      "a  PREP  ABL   [XXXAO]",
      "by (agent), from (departure, cause, remote origin/time); after (reference);",
      "a                    PREP   ACC",
      "a  PREP  ACC   [XXXCO]",
      "ante, abb. a.; [in calendar expression a. d. = ante diem => before the day];",
    ];
    expect(outputLines("auria")).toEqual(auria("auri"));
    expect(outputLines("avria")).toEqual(auria("avri"));
  });

  it("retus: the suffixes first, and no prefix after them, as the last suffix that fits a stem reads (latin-words.com)", () => {
    expect(outputLines("retus")).toEqual([
      "tus                  SUFFIX",
      "-liness, makes abstract noun;",
      "retus                N      3 1 NOM S F",
      "retus                N      3 1 VOC S F",
      "rea, reae  N (1st) F   [XLXAO]",
      "reus, rei  N (2nd) M   [XLXAO]",
      "party in law suit; plaintiff/defendant; culprit/guilty party, debtor; sinner;",
      "tus                  SUFFIX",
      "of _; from the _;",
      "retus                ADV    POS",
      "rea, reae  N (1st) F   [XLXAO]",
      "reus, rei  N (2nd) M   [XLXAO]",
      "party in law suit; plaintiff/defendant; culprit/guilty party, debtor; sinner;",
      "reus, rea, reum  ADJ   [FLXEL]    Medieval  uncommon",
      "liable to (penalty of); guilty; [mens rea => guilty mind (modern legal term)];",
      "t                    SUFFIX",
      "-ed, having, having a, provided with; -able;",
      "ret.us               ADJ    1 1 NOM S M POS",
      "rea, reae  N (1st) F   [XLXAO]",
      "reus, rei  N (2nd) M   [XLXAO]",
      "party in law suit; plaintiff/defendant; culprit/guilty party, debtor; sinner;",
    ]);
  });

  it("antue: the last search is Enclitic's, of ant + -ue, which finds an entry, so the suffixes first, and -e takes the prefix an on its stem (latin-words.com)", () => {
    expect(outputLines("antue")).toEqual([
      "an                   PREFIX",
      "around, round about; having two;",
      "e                    SUFFIX",
      "-ily; -ly;",
      "tue                  ADV    POS",
      "tuus, tua, tuum  ADJ   [XXXAX]",
      "your (sing.);",
    ]);
  });

  it("amoce: the last search is a tackon base's, amo + -ce, which finds an entry, so the suffixes first, and -e takes the prefix am on its stem (latin-words.com)", () => {
    expect(outputLines("amoce")).toEqual([
      "am                   PREFIX",
      "around, round about; having two;",
      "e                    SUFFIX",
      "-ily; -ly;",
      "oce                  ADV    POS",
      "ocis, oce, ocior -or -us, ocissimus -a -um  ADJ   [XXXCO]",
      "swift/rapid, at speed; (COMP) arriving/appearing/occurring earlier/sooner;",
    ]);
  });

  it("anores: an is in the dictionary, but the last search is its syncope's anoveres, so a prefix first (latin-words.com)", () => {
    // Ada's fixes pass skips the dictionary search and goes by the last one
    // it ran, for whichever word: here or => over's, which finds nothing
    expect(outputLines("anores")).toEqual([
      "an                   PREFIX",
      "around, round about; having two;",
      "or.es                V      1 1 PRES ACTIVE  SUB 2 S",
      "oro, orare, oravi, oratus  V (1st)   [XXXAX]",
      "beg, ask for, pray; beseech, plead, entreat; worship, adore;",
      "or.es                V      3 1 FUT  ACTIVE  IND 2 S",
      "oro, orere, -, -  V (3rd)   [EXXEX]    Later  uncommon",
      "burn;",
    ]);
  });

  it("abses: unlike Ada, read only by its own entries, so the suffixes read it", () => {
    // Ada reads abses by absis, the entry its last search found for the
    // syncope form absises, as Reduce_Stem_List matches stems by length alone
    // (word_package.adb:867-873): "abses N 3 1 NOM S F", absis, absidis
    expect(outputLines("abses")).toEqual([
      "es                   SUFFIX",
      "result of; place of; (abstract noun);",
      "abses                N      3 1 NOM S F",
      "abses                N      3 1 VOC S F",
      "absus, absi  N (2nd) M   [XXXEO]    uncommon",
      "wad (of wool);",
    ]);
  });

  it("conecta: unlike Ada, read only by its own entries, so the fixes read it", () => {
    // Ada reads conecta by its last search's entries, and the sweep drops
    // those readings, so it prints UNKNOWN
    expect(outputLines("conecta")).toEqual([
      "co                   PREFIX",
      "- together; completely, strongly, forcibly, violently;",
      "t                    SUFFIX",
      "-ed, having, having a, provided with; -able;",
      "nect.a               ADJ    1 1 NOM S F POS",
      "nect.a               ADJ    1 1 VOC S F POS",
      "nect.a               ADJ    1 1 ABL S F POS",
      "nect.a               ADJ    1 1 NOM P N POS",
      "nect.a               ADJ    1 1 VOC P N POS",
      "nect.a               ADJ    1 1 ACC P N POS",
      "nex, necis  N (3rd) F   [XXXBX]",
      "death; murder;",
    ]);
  });

  it("quadriiium: read only by its own entries, as Ada reads it after its Qu search, not by quadriui's (latin-words.com)", () => {
    expect(outputLines("quadriiium")).toEqual([
      "quadri               PREFIX",
      "four (numerical prefix);",
      "i                    SUFFIX",
      "makes abstract noun of the verb; place/instrument/result of verb action;",
      "ii.um                N      2 2 NOM S N",
      "ii.um                N      2 2 VOC S N",
      "ii.um                N      2 2 ACC S N",
      "eo, ire, ivi(ii), itus  V   [XXXAX]",
      "go, walk; march, advance; pass; flow; pass (time); ride; sail;",
    ]);
  });

  it("curiossimeae: read only by its own entries, so not by curiosissimeae's, and UNKNOWN, as in Ada (latin-words.com)", () => {
    expect(outputLines("curiossimeae")).toEqual([]);
  });

  it("desteris: unlike Ada, read only by its own entries, so de- + steris", () => {
    // Ada reads desteris by desist, the entry its last search found for the
    // syncope form devisteris, and then that syncope by the same entries:
    // "dester.is V 3 1 PRES ACTIVE IND 2 S", then "Syncope s => vis"
    expect(outputLines("desteris")).toEqual([
      "de                   PREFIX",
      "- down, off, away, from; not; removal, reversal; utterly/completely (intensive)",
      "st.eris              V      1 1 PRES PASSIVE SUB 2 S",
      "sto, stare, steti, status  V (1st)   [XXXAX]",
      "stand, stand still, stand firm; remain, rest;",
    ]);
  });

  it("destat: unlike Ada, read only by its own entries, so de- + stat", () => {
    // Ada's last search's entries read destat, the sweep drops those
    // readings, and the entries read its syncope devistat by desist's length
    expect(outputLines("destat")).toEqual([
      "de                   PREFIX",
      "- down, off, away, from; not; removal, reversal; utterly/completely (intensive)",
      "st.at                V      1 1 PRES ACTIVE  IND 3 S",
      "sto, stare, steti, status  V (1st)   [XXXAX]",
      "stand, stand still, stand firm; remain, rest;",
    ]);
  });

  it("restam: unlike Ada, read only by its own entries, which read nothing, so Two words", () => {
    // Ada reads its syncope revistam by resist's length, by the entries its
    // last search found: "Syncope s => vis", "revist.am V 3 1 PRES ACTIVE SUB 1 S"
    expect(outputLines("restam")).toEqual([
      "Two words",
      "May be 2 words combined (res+tam) If not obvious, probably incorrect",
      "r.es                 N      5 1 NOM S F",
      "r.es                 N      5 1 VOC S F",
      "r.es                 N      5 1 NOM P F",
      "r.es                 N      5 1 VOC P F",
      "r.es                 N      5 1 ACC P F",
      "res, rei  N (5th) F   [XXXAX]",
      "thing; event/affair/business; fact; cause; property; [~ familiaris => property]",
      "res                  N      9 9 X   X N",
      "res, undeclined  N N   [DEQEW]    Late  uncommon",
      "res; (20th letter of Hebrew alphabet); (transliterate as R);",
      "tam                  ADV    POS",
      "tam  ADV   [XXXAX]",
      "so, so much (as); to such an extent/degree; nevertheless, all the same;",
    ]);
  });

  it("destatur: its own entries don't read it, so the fixes do, and no syncope follows them (latin-words.com)", () => {
    expect(outputLines("destatur")).toEqual([
      "de                   PREFIX",
      "- down, off, away, from; not; removal, reversal; utterly/completely (intensive)",
      "st.atur              V      1 1 PRES PASSIVE IND 3 S",
      "sto, stare, steti, status  V (1st)   [XXXAX]",
      "stand, stand still, stand firm; remain, rest;",
    ]);
  });

  it("hasum: nothing reads it or its syncope havisum, so the trick h/ (latin-words.com)", () => {
    expect(outputLines("hasum")).toEqual([
      "Word mod h/",
      "An internal 'h' might be rendered by ''",
      "as.um                N      1 1 GEN P F                   uncommon",
      "asa, asae  N (1st) F   [XXXEO]    uncommon",
      "altar, structure for sacrifice, pyre; sanctuary; home; refuge, shelter;",
    ]);
  });

  it("comitus: comit is in the dictionary, but the last search is the slur's conmitus, so a prefix first (latin-words.com)", () => {
    expect(outputLines("comitus")).toEqual([
      "com                  PREFIX",
      "- together, completely, forcibly, strongly;",
      "it.us                VPAR   6 1 NOM S M PERF PASSIVE PPL",
      "eo, ire, ivi(ii), itus  V   [XXXAX]",
      "go, walk; march, advance; pass; flow; pass (time); ride; sail;",
      "it.us                N      4 1 NOM S M",
      "it.us                N      4 1 VOC S M",
      "it.us                N      4 1 GEN S M",
      "it.us                N      4 1 NOM P M",
      "it.us                N      4 1 VOC P M",
      "it.us                N      4 1 ACC P M",
      "itus, itus  N (4th) M   [XXXDX]    lesser",
      "going, gait; departure;",
    ]);
  });

  it("accanium: no slur is tried, so the last search is its own, which finds accan, and the suffixes come first (latin-words.com)", () => {
    expect(outputLines("accanium")).toEqual([
      "i                    SUFFIX",
      "makes abstract noun of the verb; place/instrument/result of verb action;",
      "accani.um            N      2 2 NOM S N",
      "accani.um            N      2 2 VOC S N",
      "accani.um            N      2 2 ACC S N",
      "accani.um            N      2 2 GEN P N                   uncommon",
      "accano, accanere, -, -  V (3rd)   [XDXFS]    veryrare",
      "sing to/with;",
      "ac                   PREFIX",
      "- to, towards, near, for, together (adeo => go to);",
      "can.ium              N      3 3 GEN P C",
      "canes, canis  N (3rd) C   [BAXDO]    Early  lesser",
      "canis, canis  N (3rd) C   [XAXAO]",
      'dog; hound; subordinate; "jackal"; dog-star/fish; lowest dice throw; clamp;',
    ]);
  });
});
