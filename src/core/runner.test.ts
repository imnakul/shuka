import { afterEach, describe, expect, it, vi } from "vitest";
import { ask, listModels, listProviders, readEvents, readStartup, stopRunner } from "./runner";

const connection = { token: "t", port: 4777, provider: "default", picks: {} };
const stream = (...parts: string[]): ReadableStream<Uint8Array> => new ReadableStream({ start(out) { for (const part of parts) out.enqueue(new TextEncoder().encode(part)); out.close(); } });
const answer = (body: BodyInit, status = 200): void => void vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status })));
const words = (text: string): string => `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`;
const run = (seen: string[] = []): Promise<string> => ask(connection, { messages: [{ role: "user", content: "hi" }] }, new AbortController().signal, (text) => seen.push(text));
afterEach(() => vi.unstubAllGlobals());

describe("readEvents", () => {
  it("joins events cut anywhere and skips keep-alive comments", async () => {
    const seen: string[] = [];
    for await (const event of readEvents(stream(": hi\n\nda", "ta: on", "e\r\n\r\ndata: two"))) seen.push(event);
    expect(seen).toEqual(["one", "two"]);
  });
});

describe("listProviders", () => {
  const reply = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status });
  it("fails when only questions would be refused, not reading", async () => {
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => Promise.resolve(init.method === "POST" ? reply(403, { error: { code: "forbidden", message: "Add it" } }) : reply(200, { providers: [] }))));
    await expect(listProviders(connection)).rejects.toMatchObject({ code: "forbidden" });
  });
  it("lists the AI tools once questions are allowed", async () => {
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => Promise.resolve(init.method === "POST" ? reply(404, "Not found") : reply(200, { providers: [{ id: "claude", label: "Claude" }, { id: "own" }] }))));
    await expect(listProviders(connection)).resolves.toEqual([{ id: "claude", label: "Claude", state: "ready" }, { id: "own", label: "own", state: "ready" }]);
  });
  it("puts AIs that can answer first and says why the others can't", async () => {
    const providers = [
      { id: "a", installed: false, login: "unknown", help: "Install it" }, { id: "b", installed: true, login: "signed-out" },
      { id: "c", installed: true, login: "signed-in", onHold: { reason: "limit", until: "2026-10-01T10:00:00Z" } },
      { id: "d", installed: true, login: "unknown", help: "Sign in there" }, { id: "e", installed: true, login: "signed-in", onHold: null },
    ];
    vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => Promise.resolve(init.method === "POST" ? reply(404, "Not found") : reply(200, { providers }))));
    const list = await listProviders(connection);
    expect(list.map(({ id, state }) => `${id} ${state}`)).toEqual(["e ready", "d unsure", "a blocked", "b blocked", "c blocked"]);
    expect(list.map(({ reason }) => reason)).toEqual([undefined, "Not checked", "Not installed", "Not signed in", expect.stringMatching(/^At its limit until /)]);
  });
});

it("knows OpenCode 2 can't be used, even when hari-runner says it can", async () => {
  const providers = [{ id: "opencode", version: "2.6.7", installed: true, login: "signed-in" }, { id: "opencode", version: "v1.9.0", installed: true, login: "signed-in" }];
  vi.stubGlobal("fetch", vi.fn((_: string, init: RequestInit) => Promise.resolve(init.method === "POST" ? new Response("Not found", { status: 404 }) : Response.json({ providers }))));
  expect((await listProviders(connection)).map(({ state }) => state)).toEqual(["ready", "blocked"]);
});

describe("hari-runner's switches and models", () => {
  it("copes with a version that has neither", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(() => Promise.resolve(new Response("404 Not Found", { status: 404 }))));
    await expect(readStartup(connection)).resolves.toBeUndefined();
    await expect(listModels(connection, "claude")).resolves.toBeUndefined();
  });
  it("reads the models and the usual one", async () => {
    answer(JSON.stringify({ models: [{ id: "opus", label: "Opus", efforts: ["low"] }, { id: "haiku" }], model: "opus", effort: null }));
    await expect(listModels(connection, "claude")).resolves.toEqual({ usual: "opus", list: [{ id: "opus", label: "Opus", efforts: ["low"], isFree: false }, { id: "haiku", label: "haiku", efforts: [], isFree: false }] });
  });
  it("reads which models are free, and the AI's own usual one", async () => {
    answer(JSON.stringify({ models: [{ id: "a:free", label: "a", free: true }, { id: "b", label: "B 5.6", usual: true }], model: null, effort: null }));
    await expect(listModels(connection, "claude")).resolves.toEqual({ usual: "b", list: [{ id: "a:free", label: "a", efforts: [], isFree: true }, { id: "b", label: "B 5.6", efforts: [], isFree: false }] });
  });
  it("waits until hari-runner is really gone", async () => {
    const calls = vi.fn().mockResolvedValueOnce(new Response("{}")).mockResolvedValueOnce(new Response("{}")).mockRejectedValue(new TypeError("Failed to fetch"));
    vi.stubGlobal("fetch", calls);
    await stopRunner(connection);
    expect(calls).toHaveBeenCalledTimes(3);
  });
});

describe("ask", () => {
  it("asks the chosen model with the chosen effort, and only for that AI", async () => {
    const sent = async (provider: string): Promise<unknown> => {
      answer(stream(words("Hi"), "data: [DONE]\n\n"));
      await ask({ ...connection, provider, picks: { claude: { model: "opus", effort: "high" } } }, { messages: [] }, new AbortController().signal, () => undefined);
      return JSON.parse(String(vi.mocked(fetch).mock.lastCall?.[1]?.body));
    };
    expect(await sent("claude")).toMatchObject({ model: "claude/opus", reasoning_effort: "high" });
    expect(await sent("codex")).toMatchObject({ model: "codex" });
    expect(await sent("codex")).not.toHaveProperty("reasoning_effort");
  });
  it("reports words as they arrive and returns the whole answer", async () => {
    answer(stream(words("Hello "), words("there"), "data: [DONE]\n\n"));
    const seen: string[] = [];
    await expect(run(seen)).resolves.toBe("Hello there");
    expect(seen).toEqual(["Hello ", "there"]);
  });
  it("turns an error in the middle of an answer into a failure", async () => {
    answer(stream(words("Hel"), 'data: {"error":{"code":"limit_reached","message":"Limit reached."}}\n\n'));
    await expect(run()).rejects.toMatchObject({ code: "limit_reached" });
  });
  it("fails on an empty answer", async () => {
    answer(stream("data: [DONE]\n\n"));
    await expect(run()).rejects.toMatchObject({ code: "invalid_output" });
  });
  it("explains a wrong token, a stopped runner and a missing token", async () => {
    answer('{"error":{"code":"unauthorized","message":"Bad token"}}', 401);
    await expect(run()).rejects.toMatchObject({ code: "unauthorized" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(run()).rejects.toMatchObject({ code: "unreachable" });
    await expect(listProviders({ ...connection, token: "" })).rejects.toMatchObject({ code: "no_token" });
  });
});
