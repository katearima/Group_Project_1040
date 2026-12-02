import { describe, expect, test } from "bun:test";
import { shortName } from "./names.ts";

describe("shortName", () => {
  test.each([
    ["Lena Ortiz", "Lena O."],
    ["  Diego   Álvarez ", "Diego Á."],
    ["Mary Ann van der Berg", "Mary B."],
    ["ruth mensah", "ruth M."],
    ["Prince", "Prince"],
    ["", ""],
    ["Keti A", "Keti A."],
  ])("%p → %p", (name, expected) => {
    expect(shortName(name)).toBe(expected);
  });
});
