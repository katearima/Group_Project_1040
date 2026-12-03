import { afterAll, beforeAll, beforeEach, expect, mock, test } from "bun:test";
import { api } from "../src/api/client.ts";
import { call, useSession } from "../src/state/session.ts";

const session = useSession();
const key = "matchmaker.session";
const storage = new Map<string, string>();
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
const originalApi = api;
let nextToken = 0;

beforeAll(() => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
  mock.module("../src/api/client.ts", () => ({
    api: { accounts: { "sign-in": async ({ username }: { username: string }) => ({ account: username, session: String(++nextToken) }) } },
  }));
});

afterAll(() => {
  mock.module("../src/api/client.ts", () => ({ api: originalApi }));
  if (originalStorage) Object.defineProperty(globalThis, "localStorage", originalStorage);
  else Reflect.deleteProperty(globalThis, "localStorage");
});

beforeEach(async () => {
  await session.signIn("emily", "test-password");
});

test("a rejected notification poll from an earlier login preserves the new session", async () => {
  const response = Promise.withResolvers<{ error: string }>();
  const oldPoll = call("/notifications/list", () => response.promise);
  await session.signIn("emily", "test-password");
  const current = session.state.session;
  response.resolve({ error: "UNAUTHORIZED" });
  expect(await oldPoll).toMatchObject({ ok: false, error: "SESSION_CHANGED" });
  expect(session.state.session).toBe(current);
  expect(JSON.parse(storage.get(key)!).session).toBe(current);
});

test("an expired tab cannot erase the login saved by a different tab", async () => {
  const otherTab = JSON.stringify({ username: "bob", session: "another-token" });
  storage.set(key, otherTab);
  await call("/chats/messages", async () => ({ error: "UNAUTHORIZED" }));
  expect(session.state.session).toBeNull();
  expect(storage.get(key)).toBe(otherTab);
});

test("a transient message error keeps the session, and rejection of its token ends it", async () => {
  const current = session.state.session;
  await call("/chats/messages", async () => ({ error: "NETWORK_ERROR" }));
  expect(session.state.session).toBe(current);
  await call("/notifications/list", async () => ({ error: "UNAUTHORIZED" }));
  expect(session.state.session).toBeNull();
  expect(storage.has(key)).toBe(false);
});

test("a tab picks up a newer login for the same account without resending a message", async () => {
  storage.set(key, JSON.stringify({ username: "emily", session: "fresh" }));
  const send = mock(async () => ({ error: "UNAUTHORIZED" }));
  const result = await call("/chats/send", send);
  expect(send).toHaveBeenCalledTimes(1);
  expect(result).toMatchObject({ ok: false, error: "SESSION_CHANGED" });
  expect(session.state.notice).toBeNull();
  expect(await call("/notifications/list", async token => token)).toEqual({ ok: true, data: "fresh" });
});

test("a delayed successful chat read cannot return the previous account's messages", async () => {
  const reply = Promise.withResolvers<{ messages: string[] }>();
  const read = call("/chats/messages", () => reply.promise);
  await session.signIn("bob", "test-password");
  reply.resolve({ messages: ["previous session"] });
  expect(await read).toMatchObject({ ok: false, error: "SESSION_CHANGED" });
});
