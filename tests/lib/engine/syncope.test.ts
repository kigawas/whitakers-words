import { describe, expect, it } from "vitest";
import { syncopeForms } from "../../../src/lib/engine/syncope.js";

describe("syncopeForms: the forms Ada's Syncope reads, rule by rule", () => {
  it("cororem: r => v.r at each or, right to left", () => {
    expect(syncopeForms("cororem")).toEqual([[], [], ["coroverem", "coverorem"], [], []]);
  });

  it("dixti: s/x => +is, but not on the last two letters", () => {
    expect(syncopeForms("dixti")).toEqual([[], [], [], [], ["dixisti"]]);
  });
});
