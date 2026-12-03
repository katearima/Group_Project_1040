import { afterAll, describe, expect, test } from "bun:test";
import { SessioningMongoConcept } from "./concepts/catalog/sessioning/sessioning.mongo.ts";
import { SESSION_LIFETIME_MS, sessionDigest, UnknownSession, type SessionDocument } from "./concepts/catalog/sessioning/sessioning.shared.ts";
import { openStores } from "./assembly.ts";
import { createApplicationHttpHandler } from "./main.ts";
import { dropTestDatabases, freshTestDatabase } from "./test-database.ts";

/**
 * "Restart" tests: run the application against a MongoDB database, drop it, assemble a new one over
 * the same database, and check that what people did is still there.
 */

type Json = Record<string, any>;

afterAll(dropTestDatabases);

async function start(database: ReturnType<typeof freshTestDatabase>) {
  const { stores, flush } = await openStores(database);
  const handler = createApplicationHttpHandler({ database, stores });
  const post = async (path: string, body: unknown): Promise<{ status: number; body: Json }> => {
    const response = await handler(
      new Request(`http://localhost/api${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    return { status: response.status, body: (await response.json()) as Json };
  };
  return { post, flush };
}

const profile = (name: string, role: string) => ({
  role,
  name,
  university: "MIT",
  major: "CS",
  graduationYear: 2027,
  skills: ["software engineering"],
  experience: "",
  interests: ["data tools"],
  location: "MIT campus",
  latitude: 42.36,
  longitude: -71.09,
  availability: 10,
});

describe("state survives a restart", () => {
  test("accounts, sessions, profiles, matches, recommendations, notifications and chats are kept", async () => {
    const database = freshTestDatabase();
    const first = await start(database);

    const founder = (await first.post("/accounts/register", { username: "fran", password: "correct-horse" })).body;
    const builder = (await first.post("/accounts/register", { username: "bob", password: "correct-horse" })).body;
    await first.post("/profiles/create", { ...profile("Fran", "FOUNDER"), session: founder.session });
    await first.post("/profiles/set-pitch", { session: founder.session, pitch: "A data tool" });
    await first.post("/profiles/publish", { session: founder.session });
    await first.post("/profiles/create", { ...profile("Bob", "BUILDER"), session: builder.session });
    await first.post("/profiles/publish", { session: builder.session });
    const cara = (await first.post("/accounts/register", { username: "cara", password: "correct-horse" })).body;
    await first.post("/profiles/create", { ...profile("Cara", "FOUNDER"), session: cara.session });
    await first.post("/profiles/set-pitch", { session: cara.session, pitch: "Robotics kit" });
    await first.post("/profiles/publish", { session: cara.session });
    const dana = (await first.post("/accounts/register", { username: "dana", password: "correct-horse" })).body;
    await first.post("/profiles/create", { ...profile("Dana", "FOUNDER"), session: dana.session });
    await first.post("/profiles/set-pitch", { session: dana.session, pitch: "Lab sensor" });
    await first.post("/profiles/publish", { session: dana.session });
    await first.post("/recommendations/set-preferences", {
      session: builder.session,
      skills: ["sales"],
      interests: [],
      universities: [],
      distance: 25,
    });
    expect((await first.post("/matching/show-interest", { session: founder.session, other: "bob" })).body.matched).toBe(false);
    const answer = await first.post("/matching/show-interest", { session: builder.session, other: "fran" });
    expect(answer.body.matched).toBe(true);
    await first.post("/recommendations/see-later", { session: builder.session, candidate: "dana" });
    const chats = (await first.post("/chats/list", { session: founder.session })).body.conversations;
    await first.post("/chats/send", { session: founder.session, conversation: chats[0].conversation, content: "Hello Bob" });
    const feedBefore = (await first.post("/recommendations/feed", { session: builder.session })).body.feed;
    const savedBefore = (await first.post("/recommendations/saved", { session: builder.session })).body.saved;
    expect(feedBefore).toHaveLength(1);
    expect(feedBefore[0].user).toBe("cara");
    expect(savedBefore).toHaveLength(1);
    expect(savedBefore[0].user).toBe("dana");
    await first.flush();

    // A new process over the same database.
    const second = await start(database);

    // Sessions are kept, so people stay signed in across the restart.
    expect((await second.post("/profiles/mine", { session: founder.session })).body).toMatchObject({ name: "Fran" });
    // A session ended before the restart stays ended.
    expect((await second.post("/accounts/sign-out", { session: dana.session })).status).toBe(200);
    await second.flush();
    const third = await start(database);
    expect((await third.post("/profiles/mine", { session: dana.session })).status).toBe(401);
    const wrong = await second.post("/accounts/sign-in", { username: "fran", password: "wrong-password" });
    expect(wrong.status).toBe(401);
    const fran = (await second.post("/accounts/sign-in", { username: "fran", password: "correct-horse" })).body;
    const bob = (await second.post("/accounts/sign-in", { username: "bob", password: "correct-horse" })).body;
    expect(fran.session).toBeString();

    const mine = (await second.post("/profiles/mine", { session: fran.session })).body;
    expect(mine).toMatchObject({ name: "Fran", role: "FOUNDER", startupPitch: "A data tool", visible: true });

    expect((await second.post("/matching/matches", { session: fran.session })).body.matches).toEqual([{ user: "bob" }]);
    expect((await second.post("/recommendations/preferences", { session: bob.session })).body).toMatchObject({
      skills: ["sales"],
      distance: 25,
    });
    expect((await second.post("/recommendations/feed", { session: bob.session })).body.feed).toEqual(feedBefore);
    expect((await second.post("/recommendations/saved", { session: bob.session })).body.saved).toEqual(savedBefore);

    const notes = (await second.post("/notifications/list", { session: fran.session })).body.notifications as Json[];
    expect(notes.map((note) => note.message)).toContain("It's a match!");
    expect(notes[0].createdAt).toBeString();

    const conversations = (await second.post("/chats/list", { session: bob.session })).body.conversations;
    const thread = (await second.post("/chats/messages", { session: bob.session, conversation: conversations[0].conversation })).body;
    expect(thread.messages.map((message: Json) => message.content)).toEqual(["Hello Bob"]);

    // The restarted application keeps working: the same username is still taken.
    expect((await second.post("/accounts/register", { username: "fran", password: "correct-horse" })).status).toBe(409);
  });

  test("both previous session formats renew across servers and stay revoked after sign-out", async () => {
    const database = freshTestDatabase();
    const collection = database.collection<{ _id: string; state: { sessions: SessionDocument[] } }>("state");
    const first = new SessioningMongoConcept(database);
    const second = new SessioningMongoConcept(database);
    const start = new Date("2026-01-01T00:00:00Z");
    const expiresAt = new Date(start.getTime() + SESSION_LIFETIME_MS);
    const hourLater = new Date(start.getTime() + 3_600_000);
    const renewedExpiry = new Date(hourLater.getTime() + SESSION_LIFETIME_MS);
    await collection.insertOne({ _id: "Sessioning", state: { sessions: [
      { digest: sessionDigest("merged"), subject: "emily", expiresAt, lifetime: SESSION_LIFETIME_MS },
      { sessionDigest: sessionDigest("earlier"), subject: "bob", expiresAt },
    ] } });
    for (const [session, subject] of [["merged", "emily"], ["earlier", "bob"]]) {
      expect(await first.current({ session, now: start })).toEqual({ subject });
      expect(await first._active({ session, now: start })).toEqual([{ subject, expiresAt }]);
      await Promise.all([first.current({ session, now: hourLater }), second.current({ session, now: hourLater })]);
      expect(await second._active({ session, now: expiresAt })).toEqual([{ subject, expiresAt: renewedExpiry }]);
      expect(await second._active({ session, now: renewedExpiry })).toEqual([]);
      await first.end({ session, now: expiresAt });
      expect(await second._active({ session, now: expiresAt })).toEqual([]);
      await expect(second.current({ session, now: expiresAt })).rejects.toBeInstanceOf(UnknownSession);
    }
  });

  test("overlapping servers share logins and sign-outs during notification polling", async () => {
    const database = freshTestDatabase();
    const first = await start(database);
    const credentials = (username: string) => ({ username, password: "correct-horse" });
    const emily = (await first.post("/accounts/register", credentials("emily"))).body;
    const bob = (await first.post("/accounts/register", credentials("bob"))).body;
    await first.post("/profiles/create", { ...profile("Emily", "FOUNDER"), session: emily.session });
    await first.post("/profiles/set-pitch", { session: emily.session, pitch: "A data tool" });
    await first.post("/profiles/publish", { session: emily.session });
    await first.post("/profiles/create", { ...profile("Bob", "BUILDER"), session: bob.session });
    await first.post("/profiles/publish", { session: bob.session });
    await first.post("/matching/show-interest", { session: emily.session, other: "bob" });
    await first.post("/matching/show-interest", { session: bob.session, other: "emily" });
    const chats = await first.post("/chats/list", { session: bob.session });
    const conversation = chats.body.conversations[0].conversation;
    await first.flush();
    const second = await start(database);

    const [newEmily, newBob] = await Promise.all([
      first.post("/accounts/sign-in", credentials("emily")),
      second.post("/accounts/sign-in", credentials("bob")),
    ]);
    expect(newEmily.status).toBe(200);
    expect(newBob.status).toBe(200);
    const recipient = { session: newEmily.body.session };
    const sender = { session: newBob.body.session };
    expect((await first.post("/chats/send", { ...sender, conversation, content: "Hello Emily!" })).status).toBe(200);
    const notes = await first.post("/notifications/list", recipient);
    expect(notes.body.notifications).toContainEqual(expect.objectContaining({ actor: "bob", preview: "Hello Emily!" }));
    const messages = await second.post("/chats/messages", { ...recipient, conversation });
    expect(messages.body.messages).toContainEqual(expect.objectContaining({ sender: "bob", content: "Hello Emily!" }));
    expect((await second.post("/accounts/sign-out", recipient)).status).toBe(200);
    expect((await first.post("/notifications/list", recipient)).status).toBe(401);
    expect((await first.post("/notifications/list", sender)).status).toBe(200);
    await Promise.all([first.flush(), second.flush()]);
  });

  test("a new application over an empty database starts empty", async () => {
    const { post } = await start(freshTestDatabase());
    expect((await post("/accounts/sign-in", { username: "nobody", password: "correct-horse" })).status).toBe(401);
  });
});
