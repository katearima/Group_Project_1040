import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MongoClient } from "mongodb";
import type { AppStores } from "./assembly.ts";
import type { SavedProfileRow } from "./concepts/ProfileSetting.ts";
import {
  checkHealth,
  clientAddress,
  createApplicationHttpHandler,
  createClientRateBudget,
  createClientRateLimiter,
  serveSite,
} from "./main.ts";
import { dropTestDatabases, freshTestDatabase } from "./test-database.ts";

describe("client address", () => {
  const request = (headers: Record<string, string> = {}) => new Request("http://localhost/api/x", { headers });
  test("uses the first X-Forwarded-For entry, so clients behind the platform proxy get their own budget", () => {
    expect(clientAddress(request({ "x-forwarded-for": "203.0.113.7, 10.0.0.2" }), "10.0.0.2")).toBe("203.0.113.7");
    expect(clientAddress(request({ "x-forwarded-for": " 198.51.100.4 " }), "10.0.0.2")).toBe("198.51.100.4");
  });
  test("falls back to the connection address, then to one shared key", () => {
    expect(clientAddress(request(), "127.0.0.1")).toBe("127.0.0.1");
    expect(clientAddress(request({ "x-forwarded-for": "" }), undefined)).toBe("unknown");
  });
});

describe("client rate limiter", () => {
  test("allows up to the limit per window, then refuses until the window ends", () => {
    let now = 0;
    const allow = createClientRateLimiter({ limit: 3, windowMs: 1_000 }, () => now);
    expect([allow("a"), allow("a"), allow("a"), allow("a")]).toEqual([true, true, true, false]);
    // Another client has its own budget.
    expect(allow("b")).toBe(true);
    now = 999;
    expect(allow("a")).toBe(false);
    now = 1_000;
    expect(allow("a")).toBe(true);
  });

  test("reports remaining retryAfter seconds accurately as the window counts down", () => {
    let now = 0;
    const check = createClientRateBudget({ limit: 2, windowMs: 60_000 }, () => now);
    expect(check("a")).toEqual({ allowed: true, retryAfter: 0 });
    expect(check("a")).toEqual({ allowed: true, retryAfter: 0 });
    now = 40_000;
    expect(check("a")).toEqual({ allowed: false, retryAfter: 20 });
    now = 41_000;
    expect(check("a")).toEqual({ allowed: false, retryAfter: 19 });
    now = 59_500;
    expect(check("a")).toEqual({ allowed: false, retryAfter: 1 });
    now = 60_000;
    expect(check("a")).toEqual({ allowed: true, retryAfter: 0 });
  });
});

describe("HTTP policy limits", () => {
  test("an oversized request body is refused before reaching any endpoint", async () => {
    const handler = createApplicationHttpHandler();
    const response = await handler(
      new Request("http://localhost/api/accounts/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: "ana", password: "x".repeat(32 * 1024) }),
      }),
    );
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.status).toBeLessThan(500);
    // Nothing was registered: the same username can still sign up.
    const retry = await handler(
      new Request("http://localhost/api/accounts/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: "ana", password: "correct-horse" }),
      }),
    );
    expect(retry.status).toBe(200);
  });
});

test("restored founders get missing recommendations without reviving earlier decisions, and saved scores are recomputed", async () => {
  const founder = (owner: string): SavedProfileRow => ({
    owner, profile: owner, role: "FOUNDER", visible: true, name: owner, startupPitch: "A data tool",
    university: "MIT", major: "CS", graduationYear: 2028, skills: ["code"], experience: "",
    interests: ["data"], location: "Cambridge", latitude: 42.36, longitude: -71.09, availability: 10,
  });
  const profiles = ["alice", "betty", "chloe", "diana"].map(founder);
  profiles.push({ ...founder("emily"), visible: false });
  const saves: Array<NonNullable<NonNullable<AppStores["Recommending"]>["initial"]>> = [];
  const stores: AppStores = {
    ProfileSetting: { initial: { profiles }, save: () => {} },
    MutualMatching: {
      initial: { decisions: [{ from: "alice", to: "chloe", status: "PASSED", note: "" }], matches: [] },
      save: () => {},
    },
    Recommending: {
      initial: {
        preferences: [],
        recommendations: [{ viewer: "alice", candidate: "diana", status: "SEE_LATER", score: 0.5, eligible: true }],
      },
      save: (snapshot) => saves.push(snapshot),
    },
  };
  const handler = createApplicationHttpHandler({ stores });
  async function post(path: string, body: Record<string, unknown>) {
    const response = await handler(new Request(`http://localhost/api${path}`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    }));
    expect(response.status).toBe(200);
    return response.json();
  }
  const alice = await post("/accounts/register", { username: "alice", password: "correct-horse" });
  const betty = await post("/accounts/register", { username: "betty", password: "correct-horse" });
  expect(await post("/recommendations/feed", { session: alice.session })).toEqual({ feed: [{ user: "betty", score: 1 }] });
  expect((await post("/recommendations/feed", { session: betty.session })).feed).toContainEqual({ user: "alice", score: 1 });
  expect(saves).toHaveLength(1);
  // The saved 0.5 came from an older formula: it is recomputed, keeping the status.
  expect(saves[0]!.recommendations).toContainEqual(
    { viewer: "alice", candidate: "diana", status: "SEE_LATER", score: 1, eligible: true },
  );
  createApplicationHttpHandler({ stores: {
    ...stores,
    Recommending: { initial: saves[0], save: (snapshot) => saves.push(snapshot) },
  } });
  expect(saves).toHaveLength(1);
});

describe("serving the built frontend", () => {
  function builtSite() {
    const site = mkdtempSync(join(tmpdir(), "site-"));
    mkdirSync(join(site, "assets"));
    writeFileSync(join(site, "index.html"), "<p>app</p>");
    writeFileSync(join(site, "assets", "app.js"), "console.log(1)");
    return site;
  }

  test("serves built files, and index.html for every other path", async () => {
    const site = builtSite();
    try {
      expect(await (await serveSite("/assets/app.js", site)).text()).toBe("console.log(1)");
      expect(await (await serveSite("/", site)).text()).toBe("<p>app</p>");
      expect(await (await serveSite("/chats/abc", site)).text()).toBe("<p>app</p>");
    } finally {
      rmSync(site, { recursive: true });
    }
  });

  test("never serves a file outside the built site", async () => {
    const site = builtSite();
    try {
      const reply = await serveSite("/../package.json", site);
      expect(await reply.text()).toBe("<p>app</p>");
    } finally {
      rmSync(site, { recursive: true });
    }
  });

  test("explains when the frontend has not been built", async () => {
    const reply = await serveSite("/", join(tmpdir(), "missing-site"));
    expect(reply.status).toBe(404);
    expect(await reply.text()).toContain("bun run build");
  });
});

describe("health check", () => {
  afterAll(dropTestDatabases);

  test("answers ok while MongoDB is reachable", async () => {
    const reply = await checkHealth(freshTestDatabase());
    expect(reply.status).toBe(200);
    expect(await reply.json()).toEqual({ status: "ok" });
    expect(reply.headers.get("cache-control")).toBe("no-store");
  });

  test("answers 503 when MongoDB cannot be reached", async () => {
    // Nothing listens on port 1, so the read fails once server selection gives up.
    const unreachable = new MongoClient("mongodb://127.0.0.1:1/health-test", {
      serverSelectionTimeoutMS: 200,
    });
    try {
      const reply = await checkHealth(unreachable.db());
      expect(reply.status).toBe(503);
      expect(await reply.json()).toEqual({ status: "unavailable" });
    } finally {
      await unreachable.close();
    }
  });
});
