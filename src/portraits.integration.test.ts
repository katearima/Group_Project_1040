import { afterAll, beforeEach, describe, expect, test } from "bun:test";
import { createApplicationHttpHandler } from "./main.ts";
import { dropTestDatabases, freshTestDatabase } from "./test-database.ts";

/** Black-box tests for setting and reading portraits through the HTTP handler. */

type Json = Record<string, any>;
let handler: ReturnType<typeof createApplicationHttpHandler>;

beforeEach(() => {
  handler = createApplicationHttpHandler({ database: freshTestDatabase() });
});
afterAll(dropTestDatabases);

async function post(path: string, body: unknown): Promise<{ status: number; body: Json }> {
  const response = await handler(
    new Request(`http://localhost/api${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
  return { status: response.status, body: (await response.json()) as Json };
}

async function register(username: string): Promise<string> {
  return (await post("/accounts/register", { username, password: "correct-horse" })).body.session;
}

const FACEPALM_MEDIUM_MAN = "\u{1F926}\u{1F3FD}‍♂️";

describe("portraits", () => {
  test("an account without a portrait reads as NOT_FOUND; once set, anyone signed in sees it", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    expect(await post("/avatars/get", { session: bumba, user: "keti" })).toEqual({ status: 404, body: { error: "NOT_FOUND" } });

    expect((await post("/avatars/set", { session: keti, emoji: FACEPALM_MEDIUM_MAN, color: "#cfe0ff" })).body).toEqual({ saved: true });
    for (const session of [keti, bumba]) {
      expect((await post("/avatars/get", { session, user: "keti" })).body).toEqual({ emoji: FACEPALM_MEDIUM_MAN, color: "#cfe0ff" });
    }

    await post("/avatars/set", { session: keti, emoji: "\u{1F9D7}", color: "#e8552e" });
    expect((await post("/avatars/get", { session: bumba, user: "keti" })).body).toEqual({ emoji: "\u{1F9D7}", color: "#e8552e" });
  });

  test("a non-person emoji, a group, or an unknown color is refused without changes", async () => {
    const keti = await register("keti");
    await post("/avatars/set", { session: keti, emoji: "\u{1F9D1}", color: "#cfe0ff" });
    for (const [emoji, color] of [
      ["\u{1F602}", "#cfe0ff"],
      ["\u{1F46A}", "#cfe0ff"],
      ["\u{1F9D1}", "red"],
    ]) {
      expect(await post("/avatars/set", { session: keti, emoji, color })).toEqual({ status: 400, body: { error: "INVALID_REQUEST" } });
    }
    expect((await post("/avatars/get", { session: keti, user: "keti" })).body).toEqual({ emoji: "\u{1F9D1}", color: "#cfe0ff" });
  });

  test("an invalid session can neither set nor read", async () => {
    expect((await post("/avatars/set", { session: "invented", emoji: "\u{1F9D1}", color: "#cfe0ff" })).status).toBe(401);
    expect((await post("/avatars/get", { session: "invented", user: "keti" })).status).toBe(401);
  });
});
