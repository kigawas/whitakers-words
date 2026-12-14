import { describe, expect, it } from "vitest";
import { buildEnglishIndex, searchEnglish } from "../../../src/lib/engine/english-search.js";
import { dictionaryForm } from "../../../src/lib/formatter/dictionary-form.js";
import type { DictionaryEntry } from "../../../src/lib/types/dictionary.js";
import { createEngine } from "../../../src/node";

describe("WordsEngine", () => {
  const engine = createEngine();

  it("reports data sizes", () => {
    expect(engine.dictionarySize).toBeGreaterThan(39000);
    expect(engine.inflectionCount).toBeGreaterThan(1700);
    expect(engine.uniqueCount).toBeGreaterThan(70);
  });

  it("has addons data", () => {
    expect(engine.addons.prefixes.length).toBeGreaterThan(50);
    expect(engine.addons.suffixes.length).toBeGreaterThan(80);
    expect(engine.addons.tackons.length).toBeGreaterThan(5);
  });

  it("parses 'aquam' as water", () => {
    const analysis = engine.parseWord("aquam");
    expect(analysis.word).toBe("aquam");
    expect(analysis.results.length).toBeGreaterThan(0);

    const waterResult = analysis.results.find((r) => r.de.mean.includes("water"));
    expect(waterResult).toBeDefined();
  });

  it("finds unique entries for 'memento'", () => {
    const analysis = engine.parseWord("memento");
    expect(analysis.uniqueResults.length).toBeGreaterThan(0);
    expect(analysis.uniqueResults[0]?.de.mean).toContain("remember");
  });

  it("handles case-insensitive input", () => {
    const lower = engine.parseWord("aquam");
    const upper = engine.parseWord("AQUAM");
    expect(lower.results.length).toBe(upper.results.length);
  });
});

const engine = createEngine();

// ---------------------------------------------------------------------------
// engine: edge cases (from branch-coverage)
// ---------------------------------------------------------------------------
describe("engine: edge cases", () => {
  it("handles word with v/j normalization", () => {
    const a = engine.parseWord("juvenis");
    expect(a.results.length + a.trickResults.length + a.addonResults.length).toBeGreaterThan(0);
  });

  it("formatWord returns non-empty for common words", () => {
    expect(engine.formatWord("aquam").length).toBeGreaterThan(0);
    expect(engine.formatWord("est").length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// English search edge cases (from engine-coverage)
// ---------------------------------------------------------------------------
describe("English search edge cases", () => {
  it("returns empty for word not in index", () => {
    expect(engine.searchEnglish("xyzzyplugh")).toHaveLength(0);
  });

  it("returns results for common word", () => {
    expect(engine.searchEnglish("water").length).toBeGreaterThan(0);
  });

  it("respects maxResults limit", () => {
    expect(engine.searchEnglish("be", 2).length).toBeLessThanOrEqual(2);
  });

  it("deduplicates by entry index", () => {
    const results = engine.searchEnglish("love");
    const indices = results.map((r) => r.entryIndex);
    expect(indices.length).toBe(new Set(indices).size);
  });

  it("handles whitespace in input", () => {
    expect(engine.searchEnglish("  water  ").length).toBeGreaterThan(0);
  });

  it("handles single-character search", () => {
    expect(Array.isArray(engine.searchEnglish("a"))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// english-search: buildEnglishIndex edge cases (from remaining-branches)
// ---------------------------------------------------------------------------
describe("english-search: buildEnglishIndex edge cases", () => {
  it("skips single-char English words in meaning (line 63)", () => {
    const entries: DictionaryEntry[] = [
      {
        stems: ["test", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "M", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "X", source: "X" },
        mean: "I a x be do go",
      },
    ];
    const index = buildEnglishIndex(entries);
    expect(searchEnglish(index, "I")).toHaveLength(0);
    expect(searchEnglish(index, "a")).toHaveLength(0);
    expect(searchEnglish(index, "x")).toHaveLength(0);
    expect(searchEnglish(index, "be")).toHaveLength(1);
    expect(searchEnglish(index, "do")).toHaveLength(1);
    expect(searchEnglish(index, "go")).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// buildEnglishIndex: defensive branches (from defensive-branches)
// ---------------------------------------------------------------------------
describe("buildEnglishIndex: defensive branches", () => {
  it("skips entries with empty meaning", () => {
    const entries: DictionaryEntry[] = [
      {
        stems: ["test", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "M", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "X", source: "X" },
        mean: "",
      },
      {
        stems: ["aqua", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "F", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "X", source: "X" },
        mean: "water supply",
      },
    ];
    const index = buildEnglishIndex(entries);
    const results = searchEnglish(index, "water");
    expect(results.length).toBe(1);
    const testResults = searchEnglish(index, "test");
    expect(testResults.length).toBe(0);
  });

  it("skips single-character words during indexing", () => {
    const entries: DictionaryEntry[] = [
      {
        stems: ["x", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "M", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "X", source: "X" },
        mean: "a b c test",
      },
    ];
    const index = buildEnglishIndex(entries);
    expect(searchEnglish(index, "a")).toHaveLength(0);
    expect(searchEnglish(index, "test")).toHaveLength(1);
  });

  it("deduplicates words within same entry", () => {
    const entries: DictionaryEntry[] = [
      {
        stems: ["aqua", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "F", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "X", source: "X" },
        mean: "water water water",
      },
    ];
    const index = buildEnglishIndex(entries);
    const results = searchEnglish(index, "water");
    expect(results).toHaveLength(1);
  });

  it("searchEnglish returns empty for unknown word", () => {
    const index = buildEnglishIndex([]);
    expect(searchEnglish(index, "nonexistent")).toHaveLength(0);
  });

  it("searchEnglish respects maxResults", () => {
    const entries: DictionaryEntry[] = [];
    for (let i = 0; i < 10; i++) {
      entries.push({
        stems: [`word${i}`, "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "M", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "A", source: "X" },
        mean: "hello world",
      });
    }
    const index = buildEnglishIndex(entries);
    const results = searchEnglish(index, "hello", 3);
    expect(results).toHaveLength(3);
  });

  it("searchEnglish deduplicates entries", () => {
    const entries: DictionaryEntry[] = [
      {
        stems: ["test", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "M", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "A", source: "X" },
        mean: "water water water water water",
      },
    ];
    const index = buildEnglishIndex(entries);
    const results = searchEnglish(index, "water");
    expect(results).toHaveLength(1);
  });

  it("searchEnglish handles entry with parenthetical and bracket removal", () => {
    const entries: DictionaryEntry[] = [
      {
        stems: ["test", "", "", ""],
        part: { pofs: "N", n: { decl: { which: 1, var: 1 }, gender: "M", kind: "T" } },
        tran: { age: "X", area: "X", geo: "X", freq: "A", source: "X" },
        mean: "hello (greeting) [formal]; world/earth",
      },
    ];
    const index = buildEnglishIndex(entries);
    expect(searchEnglish(index, "hello")).toHaveLength(1);
    expect(searchEnglish(index, "greeting")).toHaveLength(0);
    expect(searchEnglish(index, "formal")).toHaveLength(0);
    expect(searchEnglish(index, "world")).toHaveLength(1);
    expect(searchEnglish(index, "earth")).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// concietur / conciet: the cieo compound's verb readings.
//
// concieō is a 2nd-conjugation verb (cieō, ciēre) with a 4th-conjugation
// byform (ciō, cīre). It is NOT related to eō, īre ("go"), so the compound's
// original DICTLINE entry under conjugation 6 — Whitaker's eō/īre "go" class —
// was a miscategorization. The compound was also missing the 2nd-conjugation
// entry its simplex cieō has, so "concietur" only ever surfaced "concire",
// never the 2nd-conjugation infinitive "conciere".
//
// Fix: add the V 2 1 entry (→ "concieo, conciere", 2nd) and drop the mis-filed
// V 6 1 entry, which merely duplicated the existing 4th-conjugation byform
// V 3 4 (→ "concio, concire", 4th).
//
// The simplex cieō keeps its own V 6 1 entry: original Ada emits "cio, cire"
// for it and the Aeneid compat test depends on that output.
// ---------------------------------------------------------------------------
describe("concietur (cieo compound) surfaces 2nd-conjugation conciere", () => {
  const verbForms = (word: string) =>
    engine
      .parseWord(word)
      .results.filter((r) => r.de.part.pofs === "V")
      .map((r) => dictionaryForm(r.de));

  it("control: simplex 'cietur' already yields 'cieo, ciere ... V (2nd)'", () => {
    expect(verbForms("cietur").some((f) => f.includes("cieo, ciere") && f.includes("(2nd)"))).toBe(
      true,
    );
  });

  it("compound 'concietur' yields 'concieo, conciere ... V (2nd)'", () => {
    expect(
      verbForms("concietur").some((f) => f.includes("concieo, conciere") && f.includes("(2nd)")),
    ).toBe(true);
  });

  it("compound drops the redundant 6,1 byform — only 2nd + 4th conjugation remain", () => {
    // The simplex keeps its own 6,1 byform (we only touch the compound):
    // original Ada displays it as the e-less "cio, cire" under "citi"
    // (aeneid-expected.txt:29439).
    expect(verbForms("citi").some((f) => f.startsWith("cio, cire"))).toBe(true);

    // The compound's byform is now the single, clean 4th-conjugation entry.
    const forms = verbForms("conciet");
    expect(forms.some((f) => f.startsWith("concio, concire") && f.includes("(4th)"))).toBe(true);

    // No malformed mixed 1st person ("concieo, concire"), and no "(ii)" perfect
    // annotation — that annotation is produced only by the now-removed 6,1
    // paradigm, so its absence proves the redundant byform is gone.
    expect(forms.some((f) => f.startsWith("concieo, concire"))).toBe(false);
    expect(forms.some((f) => f.includes("(ii)"))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// trimOutput: Ada's Trim_Output. On by default; off, the engine keeps the
// archaic and uncommon inflections that List_Sweep would trim.
// ---------------------------------------------------------------------------
describe("trimOutput", () => {
  const untrimmed = createEngine();
  untrimmed.trimOutput = false;
  const lines = (word: string) => untrimmed.formatWord(word).split("\n");
  // conjunx N 3 1 under coniugis, before the trim (conjux repeats them later)
  const conjunx = (word: string) => {
    const all = lines(word);
    const form = all.findIndex((l) => l.startsWith("conjunx, conjugis  N"));
    expect(form).toBeGreaterThan(0);
    return all.slice(0, form).filter((l) => l.includes("N      3 1"));
  };
  const CONJUNX = [
    "coniug.is            N      3 1 GEN S C",
    "coniug.is            N      3 1 NOM P C                   Archaic",
    "coniug.is            N      3 1 ACC P C                   uncommon",
  ];

  it("is on by default", () => {
    expect(engine.trimOutput).toBe(true);
  });

  it("off: a word keeps its archaic and uncommon readings", () => {
    expect(conjunx("coniugis")).toEqual(CONJUNX);
  });

  it("off: so does a tackon's base", () => {
    expect(lines("caelumque")).toContainEqual(
      "cael.um              N      1 1 GEN P F                   uncommon",
    );
    expect(lines("caelumque")).toContainEqual("caela, caelae  N (1st) F   [XXSES]    uncommon");
  });

  it("off: so does a slur", () => {
    expect(conjunx("comiugis")).toEqual(CONJUNX);
  });

  it("off: so does a suffix's base", () => {
    expect(lines("doris").filter((l) => l.startsWith("dor.is"))).toEqual([
      "dor.is               N      3 1 GEN S M",
      "dor.is               N      3 1 NOM P M                   Archaic",
      "dor.is               N      3 1 ACC P M                   uncommon",
    ]);
  });

  it("off: so does a prefix's base", () => {
    expect(conjunx("praeconiugis")).toEqual(CONJUNX);
  });

  it("off: so does a trick", () => {
    expect(conjunx("hconiugis")).toEqual(CONJUNX);
  });

  it("off: so does a two-word split", () => {
    expect(conjunx("retroconiugis")).toEqual(CONJUNX);
  });
});

// ---------------------------------------------------------------------------
// entryOrder: the order of a word's entries. "dictionary", the default, is
// Ada's, by dictionary line; "frequency" puts the most common entry first.
// ---------------------------------------------------------------------------
describe("entryOrder", () => {
  const byFrequency = createEngine();
  byFrequency.entryOrder = "frequency";
  const forms = (word: string, e = engine) =>
    e
      .formatWord(word)
      .split("\n")
      .filter((l) => /\[[A-Z]{5}\]/.test(l))
      .map((l) => l.slice(0, l.indexOf(",")));

  it("is dictionary by default", () => {
    expect(engine.entryOrder).toBe("dictionary");
  });

  it("dictionary: venis lists its entries by dictionary line, as Ada does", () => {
    expect(forms("venis")).toEqual(["vena", "venum", "veneo", "venio"]);
  });

  it("frequency: venis lists venio (A) first, then vena and veneo (B), then venum (C)", () => {
    expect(forms("venis", byFrequency)).toEqual(["venio", "vena", "veneo", "venum"]);
  });

  it("frequency: so does a tackon's base", () => {
    expect(forms("venisque", byFrequency)).toEqual(["venio", "vena", "veneo", "venum"]);
  });

  it("frequency: so does a trick's syncope (parhant: paveo, B, before pasco, D)", () => {
    expect(forms("parhant")).toEqual(["paro", "pasco", "paveo"]);
    expect(forms("parhant", byFrequency)).toEqual(["paro", "paveo", "pasco"]);
  });

  it("frequency: so do the addon blocks, by their first reading (simulutos: sim- + -t- on ulva, C, before -ut- on simula, F)", () => {
    // In dictionary order the blocks print as Ada finds them, -ut- first
    expect(forms("simulutos")).toEqual(["simula", "ulva"]);
    expect(forms("simulutos", byFrequency)).toEqual(["ulva", "simula"]);
  });

  it("frequency: labor and labos share their readings, though laboro is between them in the dictionary", () => {
    const readings = byFrequency
      .formatWord("labores")
      .split("\n")
      .filter((l) => l.startsWith("labor.es             N"));
    expect(readings).toEqual([
      "labor.es             N      3 1 NOM P M",
      "labor.es             N      3 1 VOC P M",
      "labor.es             N      3 1 ACC P M",
    ]);
  });
});
