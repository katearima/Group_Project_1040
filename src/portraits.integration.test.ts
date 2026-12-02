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

describe("portraits", () => {
  test("an account without a portrait reads as NOT_FOUND; once set, anyone signed in sees it", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    expect(await post("/avatars/get", { session: bumba, user: "keti" })).toEqual({ status: 404, body: { error: "NOT_FOUND" } });

    expect((await post("/avatars/set", { session: keti, figure: "curly+glasses", color: "#1f3fbf" })).body).toEqual({ saved: true });
    for (const session of [keti, bumba]) {
      expect((await post("/avatars/get", { session, user: "keti" })).body).toEqual({ figure: "curly+glasses", color: "#1f3fbf", image: null });
    }

    await post("/avatars/set", { session: keti, figure: "bun", color: "#e8552e" });
    expect((await post("/avatars/get", { session: bumba, user: "keti" })).body).toEqual({ figure: "bun", color: "#e8552e", image: null });
  });

  test("an emoji, an unknown figure, or an unknown color is refused without changes", async () => {
    const keti = await register("keti");
    await post("/avatars/set", { session: keti, figure: "short", color: "#1f3fbf" });
    for (const [figure, color] of [
      ["\u{1F9D1}", "#1f3fbf"],
      ["mohawk", "#1f3fbf"],
      ["short", "red"],
    ]) {
      expect(await post("/avatars/set", { session: keti, figure, color })).toEqual({ status: 400, body: { error: "INVALID_REQUEST" } });
    }
    expect((await post("/avatars/get", { session: keti, user: "keti" })).body).toEqual({ figure: "short", color: "#1f3fbf", image: null });
  });

  test("a profile photo comes with the portrait, or alone when no figure was chosen", async () => {
    const keti = await register("keti");
    const bumba = await register("bumba");
    const photo = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1]).toString("base64")}`;
    await post("/photos/set-profile", { session: keti, image: photo });
    expect((await post("/avatars/get", { session: bumba, user: "keti" })).body).toEqual({ image: photo });
    await post("/avatars/set", { session: keti, figure: "bun", color: "#e8552e" });
    expect((await post("/avatars/get", { session: bumba, user: "keti" })).body).toEqual({ figure: "bun", color: "#e8552e", image: photo });
  });

  test("an invalid session can neither set nor read", async () => {
    expect((await post("/avatars/set", { session: "invented", figure: "short", color: "#1f3fbf" })).status).toBe(401);
    expect((await post("/avatars/get", { session: "invented", user: "keti" })).status).toBe(401);
  });
});
