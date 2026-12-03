import { createHash } from "node:crypto";
import { type Persistence, plain } from "../../../persistence.ts";
import {
  dateTime,
  expiration,
  isActive,
  secureSessionToken,
  SESSION_TOKEN_ATTEMPTS,
  UnknownSession,
  UNKNOWN_SESSION_DETAIL,
  type SessionRecord,
  type SessioningDependencies,
} from "./sessioning.shared.ts";

const EXPIRED_SESSION_SWEEP_INTERVAL_MS = 60_000;

/**
 * Application-owned addition: `current` pushes a session's expiry back to a full lifetime once
 * this much of it has been used, so a session ends only after a whole lifetime without use, and
 * a busy session is saved at most once per hour rather than on every request.
 */
export const SESSION_RENEWAL_STEP_MS = 60 * 60 * 1000;

/** A session as saved: the token's digest (never the token itself), its subject, expiry and lifetime. */
export interface SavedSession {
  digest: string;
  subject: string;
  expiresAt: Date;
  lifetime: number;
}

interface StoredSession extends SessionRecord {
  lifetime: number;
}

/** The key a session is kept under: a digest, so saved state can't be replayed as a sign-in. */
function digestOf(session: string): string {
  return createHash("sha256").update(session).digest("base64url");
}

export class SessioningMemoryConcept {
  private readonly sessions = new Map<string, StoredSession>();
  private readonly freshSession: () => string;
  readonly #persistence: Persistence<{ sessions: SavedSession[] }> | undefined;

  constructor({
    freshSession = secureSessionToken,
    persistence,
  }: SessioningDependencies & { persistence?: Persistence<{ sessions: SavedSession[] }> } = {}) {
    this.freshSession = freshSession;
    this.#persistence = persistence;
    for (const saved of persistence?.initial?.sessions ?? []) {
      this.sessions.set(saved.digest, {
        subject: saved.subject,
        expiresAt: new Date(saved.expiresAt),
        lifetime: saved.lifetime,
      });
    }
  }

  /** Application-owned addition to the vendored catalog source: saves the sessions after each change. */
  #changed(): void {
    this.#persistence?.save({
      sessions: plain(
        [...this.sessions].map(([digest, { subject, expiresAt, lifetime }]) => ({ digest, subject, expiresAt, lifetime })),
      ),
    });
  }

  start({ subject, lifetime, now }: { subject: string; lifetime: number; now: Date }) {
    const expiresAt = expiration(dateTime(now), lifetime);
    this.#sweepExpired(dateTime(now));
    const session = this.#allocateSession();
    this.sessions.set(digestOf(session), { subject, expiresAt, lifetime });
    this.#changed();
    return { session, expiresAt: new Date(expiresAt) };
  }

  current({ session, now }: { session: string; now: Date }) {
    const instant = dateTime(now);
    const found = this.#active(session, instant);
    const renewed = expiration(instant, found.lifetime);
    if (renewed.getTime() - found.expiresAt.getTime() >= SESSION_RENEWAL_STEP_MS) {
      found.expiresAt = renewed;
      this.#changed();
    }
    return { subject: found.subject };
  }

  end({ session, now }: { session: string; now: Date }) {
    this.#active(session, dateTime(now));
    this.sessions.delete(digestOf(session));
    this.#changed();
    return { ended: true };
  }

  _active({
    session,
    now,
  }: {
    session: string;
    now: Date;
  }): Array<{ subject: string; expiresAt: Date }> {
    const found = this.sessions.get(digestOf(session));
    if (found === undefined || !isActive(found, dateTime(now))) return [];
    return [{ subject: found.subject, expiresAt: new Date(found.expiresAt) }];
  }

  /**
   * Application-owned addition to the vendored catalog source: forget sessions that can no
   * longer be active, at most once per sweep interval, so the store does not grow with every
   * sign-in. Expired sessions are already refused, so this changes no answer.
   */
  #lastSweep = Number.NEGATIVE_INFINITY;

  #sweepExpired(now: Date): void {
    if (now.getTime() - this.#lastSweep < EXPIRED_SESSION_SWEEP_INTERVAL_MS) return;
    this.#lastSweep = now.getTime();
    for (const [digest, record] of this.sessions) {
      if (!isActive(record, now)) this.sessions.delete(digest);
    }
  }

  #allocateSession(): string {
    for (let attempt = 0; attempt < SESSION_TOKEN_ATTEMPTS; attempt += 1) {
      const session = this.freshSession();
      if (!this.sessions.has(digestOf(session))) return session;
    }
    throw new Error("The session token source repeatedly returned an existing bearer value.");
  }

  #active(session: string, now: Date): StoredSession {
    const found = this.sessions.get(digestOf(session));
    if (found === undefined || !isActive(found, now)) {
      throw new UnknownSession(UNKNOWN_SESSION_DETAIL);
    }
    return found;
  }
}
