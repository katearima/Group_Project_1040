import { describe, expect, test } from "bun:test";
import { type SavedSessions, SessioningMemoryConcept } from "./sessioning.memory.ts";

import { SESSION_LIFETIME_MS, sessionDigest } from "./sessioning.shared.ts";

const at = (ms: number) => new Date(Date.UTC(2026, 10, 22, 12, 0, 0) + ms);
const storedCount = (concept: SessioningMemoryConcept) =>
  (concept as unknown as { sessions: Map<string, unknown> }).sessions.size;

describe("expired session sweep", () => {
  test("starting a session forgets sessions that have expired", () => {
    const concept = new SessioningMemoryConcept();
    const { session: old } = concept.start({ subject: "ari", lifetime: 1_000, now: at(0) });
    concept.start({ subject: "bo", lifetime: 600_000, now: at(0) });
    expect(storedCount(concept)).toBe(2);

    // Two minutes later the short session has expired; the next start removes it.
    const { session: fresh } = concept.start({ subject: "cy", lifetime: 600_000, now: at(120_000) });
    expect(storedCount(concept)).toBe(2);
    expect(concept._active({ session: old, now: at(120_000) })).toEqual([]);
    expect(() => concept.current({ session: old, now: at(120_000) })).toThrow();
    expect(concept.current({ session: fresh, now: at(120_000) })).toEqual({ subject: "cy" });
  });

  test("active sessions are never swept", () => {
    const concept = new SessioningMemoryConcept();
    const { session } = concept.start({ subject: "ari", lifetime: 600_000, now: at(0) });
    concept.start({ subject: "bo", lifetime: 600_000, now: at(120_000) });
    expect(concept.current({ session, now: at(120_000) })).toEqual({ subject: "ari" });
  });
});

describe("renewal while in use", () => {
  const HOUR = 3_600_000;
  const WEEK = 7 * 24 * HOUR;

  test("using a session keeps it alive past its first expiry", () => {
    const concept = new SessioningMemoryConcept();
    const { session } = concept.start({ subject: "bo", lifetime: WEEK, now: at(0) });
    // Used every six days, it never lapses.
    for (let day = 6; day <= 30; day += 6) {
      expect(concept.current({ session, now: at(day * 24 * HOUR) })).toEqual({ subject: "bo" });
    }
    expect(concept._active({ session, now: at(30 * 24 * HOUR) })[0]!.expiresAt).toEqual(at(30 * 24 * HOUR + WEEK));
  });

  test("an unused session still ends one lifetime after it was last renewed", () => {
    const concept = new SessioningMemoryConcept();
    const { session } = concept.start({ subject: "bo", lifetime: WEEK, now: at(0) });
    concept.current({ session, now: at(2 * HOUR) });
    expect(concept._active({ session, now: at(2 * HOUR + WEEK - 1) })).toHaveLength(1);
    expect(() => concept.current({ session, now: at(2 * HOUR + WEEK) })).toThrow();
  });

  test("renews at most once an hour, so a busy session isn't saved on every request", () => {
    const saves: unknown[] = [];
    const concept = new SessioningMemoryConcept({ persistence: { initial: undefined, save: (state) => saves.push(state) } });
    const { session } = concept.start({ subject: "bo", lifetime: WEEK, now: at(0) });
    for (let minute = 1; minute < 60; minute += 1) concept.current({ session, now: at(minute * 60_000) });
    expect(saves).toHaveLength(1);
    concept.current({ session, now: at(HOUR) });
    expect(saves).toHaveLength(2);
  });
});

describe("saved sessions", () => {
  test("restores and renews a session from the earlier fixed-expiry format", () => {
    const subject = "emily";
    const session = "previous-session";
    const row = { sessionDigest: sessionDigest(session), subject, expiresAt: at(SESSION_LIFETIME_MS) };
    const concept = new SessioningMemoryConcept({ persistence: { initial: { sessions: [row] }, save() {} } });
    expect(concept.current({ session, now: at(3_600_000) })).toEqual({ subject });
    expect(concept._active({ session, now: at(SESSION_LIFETIME_MS) })).toEqual([
      { subject, expiresAt: at(SESSION_LIFETIME_MS + 3_600_000) },
    ]);
  });

  test("a restarted concept keeps active sessions and saves only token digests", () => {
    let saved: SavedSessions | undefined;
    const persistence = { initial: undefined, save: (state: SavedSessions) => (saved = state) };
    const first = new SessioningMemoryConcept({ persistence });
    const { session } = first.start({ subject: "ari", lifetime: 600_000, now: at(0) });
    const { session: ended } = first.start({ subject: "bo", lifetime: 600_000, now: at(0) });
    first.end({ session: ended, now: at(1_000) });

    expect(saved?.sessions).toHaveLength(1);
    expect(JSON.stringify(saved)).not.toContain(session);

    const second = new SessioningMemoryConcept({ persistence: { initial: saved, save: () => {} } });
    expect(second.current({ session, now: at(2_000) })).toEqual({ subject: "ari" });
    expect(() => second.current({ session: ended, now: at(2_000) })).toThrow();
    expect(() => second.current({ session, now: at(600_000) })).toThrow();
  });
});
