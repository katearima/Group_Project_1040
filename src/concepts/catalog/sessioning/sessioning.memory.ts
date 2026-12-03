import { type Persistence, plain } from "../../../persistence.ts";
import {
  dateTime,
  expiration,
  isActive,
  secureSessionToken,
  sessionDigest,
  renewalExpiry,
  SESSION_LIFETIME_MS,
  type SessionDocument,
  SESSION_TOKEN_ATTEMPTS,
  UnknownSession,
  UNKNOWN_SESSION_DETAIL,
  type SessionRecord,
  type SessioningDependencies,
} from "./sessioning.shared.ts";

const EXPIRED_SESSION_SWEEP_INTERVAL_MS = 60_000;

export type SavedSessions = { sessions: SessionDocument[] };

interface StoredSession extends SessionRecord {
  lifetime: number;
}

export class SessioningMemoryConcept {
  private readonly sessions = new Map<string, StoredSession>();
  private readonly freshSession: () => string;
  readonly #persistence: Persistence<SavedSessions> | undefined;

  constructor({
    freshSession = secureSessionToken,
    persistence,
  }: SessioningDependencies & { persistence?: Persistence<SavedSessions> } = {}) {
    this.freshSession = freshSession;
    this.#persistence = persistence;
    for (const saved of persistence?.initial?.sessions ?? []) {
      this.sessions.set("digest" in saved ? saved.digest : saved.sessionDigest, {
        subject: saved.subject,
        expiresAt: new Date(saved.expiresAt),
        lifetime: saved.lifetime ?? SESSION_LIFETIME_MS,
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
    this.sessions.set(sessionDigest(session), { subject, expiresAt, lifetime });
    this.#changed();
    return { session, expiresAt: new Date(expiresAt) };
  }

  current({ session, now }: { session: string; now: Date }) {
    const instant = dateTime(now);
    const found = this.#active(session, instant);
    const renewed = renewalExpiry(found, instant);
    if (renewed) {
      found.expiresAt = renewed;
      this.#changed();
    }
    return { subject: found.subject };
  }

  end({ session, now }: { session: string; now: Date }) {
    this.#active(session, dateTime(now));
    this.sessions.delete(sessionDigest(session));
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
    const found = this.sessions.get(sessionDigest(session));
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
      if (!this.sessions.has(sessionDigest(session))) return session;
    }
    throw new Error("The session token source repeatedly returned an existing bearer value.");
  }

  #active(session: string, now: Date): StoredSession {
    const found = this.sessions.get(sessionDigest(session));
    if (found === undefined || !isActive(found, now)) {
      throw new UnknownSession(UNKNOWN_SESSION_DETAIL);
    }
    return found;
  }
}
