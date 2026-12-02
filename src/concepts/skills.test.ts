import { describe, expect, test } from "bun:test";
import { Catalogue, HOURS, INTERESTS, normalize, RELATED_CREDIT, SKILLS, hoursRange } from "./skills.ts";

const names = (entries: { name: string }[]) => entries.map((entry) => entry.name);

describe("catalogues", () => {
  test.each([
    ["skills", SKILLS],
    ["interests", INTERESTS],
  ])("%s: names and aliases are unique and never shadow a name", (_label, catalogue) => {
    const seen = new Map<string, string>();
    for (const entry of catalogue.entries) {
      const key = normalize(entry.name);
      expect(seen.get(key)).toBeUndefined();
      seen.set(key, entry.name);
    }
    const aliasOwners = new Map<string, string>();
    for (const entry of catalogue.entries) {
      for (const alias of entry.aliases) {
        const key = normalize(alias);
        expect(seen.has(key)).toBe(false);
        expect(aliasOwners.get(key) ?? entry.name).toBe(entry.name);
        aliasOwners.set(key, entry.name);
      }
    }
  });

  test("they are big enough to browse", () => {
    expect(SKILLS.entries.length).toBeGreaterThanOrEqual(300);
    expect(INTERESTS.entries.length).toBeGreaterThanOrEqual(80);
  });

  test("every free-text entry in the seed data is known", () => {
    for (const skill of ["UX research", "backend", "biotech", "data science", "embedded systems", "finance",
      "frontend", "growth", "hardware", "machine learning", "marketing", "mobile", "operations",
      "product design", "sales", "software engineering", "writing"]) {
      expect(SKILLS.find(skill)).toBeDefined();
    }
    for (const interest of ["AI tools", "accessibility", "biotech", "civic tech", "climate", "creator economy",
      "data tools", "education", "energy", "fintech", "food", "games", "hardware", "health", "mobility",
      "music", "robotics", "social impact"]) {
      expect(INTERESTS.find(interest)).toBeDefined();
    }
  });
});

describe("canonical", () => {
  test("aliases, case and spacing map to the entry name", () => {
    expect(SKILLS.canonical("  JS ")).toBe("javascript");
    expect(SKILLS.canonical("react.JS")).toBe("react");
    expect(SKILLS.canonical("Machine   Learning")).toBe("machine learning");
  });

  test("unknown text is only normalized", () => {
    expect(SKILLS.canonical("  Underwater  Basket Weaving ")).toBe("underwater basket weaving");
    expect(SKILLS.groupOf("Underwater basket weaving")).toBeUndefined();
  });
});

describe("search", () => {
  test("an empty query lists everything in catalogue order", () => {
    expect(SKILLS.search("")).toEqual([...SKILLS.entries]);
  });

  test("matches the start of any word, not only the start of the name", () => {
    expect(names(SKILLS.search("learn"))).toContain("Machine learning");
    expect(names(SKILLS.search("learn"))).toContain("Deep learning");
  });

  test("whole-name prefixes rank first, shortest first", () => {
    const results = names(SKILLS.search("re"));
    expect(results[0]).toBe("React");
    expect(results.indexOf("React")).toBeLessThan(results.indexOf("Reinforcement learning"));
    expect(results.indexOf("React Native")).toBeLessThan(results.indexOf("Recommender systems"));
  });

  test("aliases find their entry, and an exact alias ranks first", () => {
    expect(names(SKILLS.search("js"))[0]).toBe("JavaScript");
    expect(names(SKILLS.search("ML"))[0]).toBe("Machine learning");
    expect(names(SKILLS.search("golang"))).toEqual(["Go"]);
    expect(names(SKILLS.search("k8"))).toEqual(["Kubernetes"]);
  });

  test("symbols in names are searchable", () => {
    expect(names(SKILLS.search("c++"))).toEqual(["C++"]);
    expect(names(SKILLS.search("C#"))).toEqual(["C#"]);
  });

  test("chosen entries are excluded, by alias too", () => {
    const results = names(SKILLS.search("java", ["JS"]));
    expect(results).toContain("Java");
    expect(results).not.toContain("JavaScript");
  });

  test("nothing matches gibberish", () => {
    expect(SKILLS.search("qqqzzz")).toEqual([]);
  });
});

describe("coverage", () => {
  test("an empty wanted list is fully covered", () => {
    expect(SKILLS.coverage([], ["Python"])).toBe(1);
  });

  test("exact matches count fully, through aliases", () => {
    expect(SKILLS.coverage(["iOS development", "Python"], ["ios", "python"])).toBe(1);
    expect(SKILLS.coverage(["iOS development", "Sales"], ["ios"])).toBe(0.5);
  });

  test("a related entry from the same group earns partial credit", () => {
    // Vue is in the same group as React.
    expect(SKILLS.coverage(["React"], ["Vue"])).toBe(RELATED_CREDIT);
    expect(SKILLS.coverage(["React", "Sales"], ["Vue", "Sales"])).toBe((RELATED_CREDIT + 1) / 2);
  });

  test("custom entries match only equal text", () => {
    expect(SKILLS.coverage(["Basket weaving"], ["basket  weaving"])).toBe(1);
    expect(SKILLS.coverage(["Basket weaving"], ["Knitting"])).toBe(0);
  });

  test("duplicates in wanted count once", () => {
    expect(SKILLS.coverage(["React", "react.js", "Sales"], ["React"])).toBe(0.5);
  });

  test("works for any catalogue", () => {
    const tiny = new Catalogue({ A: ["x", "y"], B: ["z"] });
    expect(tiny.coverage(["x", "z"], ["y"])).toBe(RELATED_CREDIT / 2);
  });
});

describe("hours", () => {
  test("ranges are ordered and each value falls in its own range", () => {
    for (let i = 1; i < HOURS.length; i += 1) expect(HOURS[i]!.min).toBeGreaterThan(HOURS[i - 1]!.min);
    for (const range of HOURS) expect(hoursRange(range.value)).toBe(range);
  });

  test("older exact numbers map to a range", () => {
    expect(hoursRange(0).label).toBe("Less than 6");
    expect(hoursRange(5.5).label).toBe("Less than 6");
    expect(hoursRange(10).label).toBe("6–10");
    expect(hoursRange(12).label).toBe("11–15");
    expect(hoursRange(30).label).toBe("21–30");
    expect(hoursRange(60).label).toBe("More than 30");
  });
});
