import { type Collection, type Db, MongoServerError } from "mongodb";
import {
  dateTime,
  expiration,
  renewalExpiry,
  secureSessionToken,
  sessionDigest,
  SESSION_TOKEN_ATTEMPTS,
  type SessionDocument,
  UnknownSession,
  UNKNOWN_SESSION_DETAIL,
} from "./sessioning.shared.ts";

type SavedDocument = { _id: string; state: { sessions: SessionDocument[] } };
type Lookup = { session: string; now: Date };

function activeRow({ session, now }: Lookup) {
  const digest = sessionDigest(session);
  return { $or: [{ digest }, { sessionDigest: digest }], expiresAt: { $gt: dateTime(now) } };
}

/** Updates individual rows of the existing Sessioning document, shared by all running instances. */
export class SessioningMongoConcept {
  private readonly collection: Collection<SavedDocument>;

  constructor(database: Db) {
    this.collection = database.collection<SavedDocument>("state");
  }

  async start({ subject, lifetime, now }: { subject: string; lifetime: number; now: Date }) {
    const expiresAt = expiration(dateTime(now), lifetime);
    await this.collection.updateOne(
      { _id: "Sessioning" },
      { $pull: { "state.sessions": { expiresAt: { $lte: now } } } },
    );
    for (let attempt = 0; attempt < SESSION_TOKEN_ATTEMPTS; attempt++) {
      const session = secureSessionToken();
      const digest = sessionDigest(session);
      try {
        await this.collection.updateOne(
          { _id: "Sessioning", "state.sessions.digest": { $ne: digest }, "state.sessions.sessionDigest": { $ne: digest } },
          { $push: { "state.sessions": { digest, subject, expiresAt, lifetime } } },
          { upsert: true },
        );
        return { session, expiresAt };
      } catch (error) {
        // A digest collision or concurrent first insert can conflict on the document's _id.
        if (!(error instanceof MongoServerError && error.code === 11000)) throw error;
      }
    }
    throw new Error("Could not allocate a unique session token.");
  }

  private async findActive(input: Lookup) {
    const saved = await this.collection.findOne(
      { _id: "Sessioning", "state.sessions": { $elemMatch: activeRow(input) } },
      { projection: { "state.sessions.$": 1 } },
    );
    return saved?.state.sessions[0];
  }

  async _active(input: Lookup) {
    const row = await this.findActive(input);
    return row ? [{ subject: row.subject, expiresAt: row.expiresAt }] : [];
  }

  async current(input: Lookup) {
    const row = await this.findActive(input);
    if (!row) throw new UnknownSession(UNKNOWN_SESSION_DETAIL);
    const expiresAt = renewalExpiry(row, input.now);
    if (expiresAt) {
      // A late renewal cannot shorten a newer expiry or recreate a signed-out session.
      const result = await this.collection.updateOne(
        { _id: "Sessioning", "state.sessions": { $elemMatch: activeRow(input) } },
        { $max: { "state.sessions.$.expiresAt": expiresAt } },
      );
      if (!result.matchedCount) throw new UnknownSession(UNKNOWN_SESSION_DETAIL);
    }
    return { subject: row.subject };
  }

  async end(input: Lookup) {
    const result = await this.collection.updateOne(
      { _id: "Sessioning" },
      { $pull: { "state.sessions": activeRow(input) } },
    );
    if (!result.modifiedCount) throw new UnknownSession(UNKNOWN_SESSION_DETAIL);
    return { ended: true };
  }
}
