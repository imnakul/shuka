import { z } from "zod";
import { pickOf, type Settings } from "./settings";

/** A problem the user can act on. `code` is one of hari-runner's codes, `unreachable` or `no_token`. */
export class RunnerFailure extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "RunnerFailure";
  }
}

const errorSchema = z.object({ error: z.object({ code: z.string().nullish(), message: z.string(), resetAt: z.string().optional() }) });
const chunkSchema = z.object({ choices: z.array(z.object({ delta: z.object({ content: z.string().nullish() }).optional() })) });
const providerSchema = z.object({
  id: z.string(),
  label: z.string().optional(),
  installed: z.boolean().optional(),
  login: z.string().optional(),
  version: z.string().nullish(),
  help: z.string().optional(),
  onHold: z.object({ reason: z.string(), until: z.string() }).nullish(),
});
const providersSchema = z.object({ providers: z.array(providerSchema) });
/** `unsure` means hari-runner can't check it, so it may be chosen. `blocked` can't answer now, and `reason` says why. */
export type Provider = { id: string; label: string; state: "ready" | "unsure" | "blocked"; reason?: string; help?: string };

const modelsSchema = z.object({
  models: z.array(z.object({ id: z.string(), label: z.string().optional(), efforts: z.array(z.string()).default([]), free: z.boolean().default(false), usual: z.boolean().default(false) })),
  model: z.string().nullish(),
});
export type Model = { id: string; label: string; efforts: string[]; isFree: boolean };
/** `usual` is the model used when none is chosen, if hari-runner knows it. */
export type Models = { list: Model[]; usual?: string };
const startupSchema = z.object({ enabled: z.boolean() });

export type Prompt = { messages: { role: "system" | "user" | "assistant"; content: string }[]; schema?: Record<string, unknown> };

export type Connection = Pick<Settings, "token" | "port">;

const clock = (time: string): string => new Date(time).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

function toFailure(data: unknown, status: number): RunnerFailure {
  const parsed = errorSchema.safeParse(data);
  if (!parsed.success) return new RunnerFailure("unexpected_response", `hari-runner answered with status ${status}.`);
  const { code, message, resetAt } = parsed.data.error;
  const until = resetAt === undefined ? "" : ` It opens again at ${clock(resetAt)}.`;
  return new RunnerFailure(code ?? "unexpected_response", message + until);
}

async function call(connection: Connection, path: string, init: RequestInit = {}): Promise<Response> {
  if (connection.token === "") throw new RunnerFailure("no_token", "Shuka isn't connected to your AI yet.");
  let response: Response;
  try {
    response = await fetch(`http://127.0.0.1:${connection.port}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${connection.token}`, "Content-Type": "application/json" },
    });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new RunnerFailure("unreachable", "hari-runner isn't running on this computer.");
  }
  if (!response.ok) throw toFailure(await response.json().catch(() => undefined), response.status);
  return response;
}

/** hari-runner can't use OpenCode 2, and its older versions list it as ready all the same. */
const isTooNew = (id: string, version: string): boolean => id === "opencode" && Number.parseInt(version.replace(/^v/, ""), 10) >= 2;

function toProvider({ id, label = id, installed, version, login, help, onHold }: z.infer<typeof providerSchema>): Provider {
  const base = { id, label, ...(help === undefined ? {} : { help }) };
  if (installed === false) return { ...base, state: "blocked", reason: "Not installed" };
  if (isTooNew(id, version ?? "")) return { ...base, state: "blocked", reason: "Version 2 isn't supported yet" };
  if (login === "signed-out" || onHold?.reason === "login") return { ...base, state: "blocked", reason: "Not signed in" };
  if (onHold) return { ...base, state: "blocked", reason: `At its limit until ${clock(onHold.until)}` };
  return login === "unknown" && help !== undefined ? { ...base, state: "unsure", reason: "Not checked" } : { ...base, state: "ready" };
}

const ORDER = { ready: 0, unsure: 1, blocked: 2 };

/**
 * Checks the whole way to the AI and lists what's there. Browsers leave the extension's address
 * (Origin) out of a plain GET, so a GET works even when hari-runner would refuse every question.
 * The empty POST carries the address and can never start a job: that route doesn't exist.
 */
export async function listProviders(connection: Connection): Promise<Provider[]> {
  await call(connection, "/v1/providers", { method: "POST" }).catch((error: unknown) => {
    if (!(error instanceof RunnerFailure) || ["no_token", "unreachable", "forbidden", "unauthorized"].includes(error.code)) throw error;
  });
  const response = await call(connection, "/v1/providers");
  const parsed = providersSchema.safeParse(await response.json());
  if (!parsed.success) throw new RunnerFailure("unexpected_response", "This version of hari-runner answered in an unknown way.");
  return parsed.data.providers.map(toProvider).sort((a, b) => ORDER[a.state] - ORDER[b.state]);
}

/** Older versions of hari-runner answer 404 to what they don't have. */
async function readIfThere<T>(connection: Connection, path: string, schema: z.ZodType<T>): Promise<T | undefined> {
  try {
    return schema.safeParse(await (await call(connection, path)).json()).data;
  } catch (error) {
    if (error instanceof RunnerFailure && ["unexpected_response", "not_found"].includes(error.code)) return undefined;
    throw error;
  }
}

/** The models one AI offers, or `undefined` when hari-runner can't say. */
export async function listModels(connection: Connection, provider: string): Promise<Models | undefined> {
  const found = await readIfThere(connection, `/v1/providers/${encodeURIComponent(provider)}/models`, modelsSchema);
  if (found === undefined) return undefined;
  const usual = found.model ?? found.models.find((model) => model.usual)?.id;
  return { list: found.models.map(({ id, label, efforts, free }) => ({ id, label: label ?? id, efforts, isFree: free })), ...(usual ? { usual } : {}) };
}

/** Whether hari-runner starts when the user signs in to the computer, or `undefined` when it can't do that. */
export async function readStartup(connection: Connection): Promise<boolean | undefined> {
  return (await readIfThere(connection, "/v1/startup", startupSchema))?.enabled;
}

export async function changeStartup(connection: Connection, enabled: boolean): Promise<void> {
  await call(connection, "/v1/startup", { method: "PATCH", body: JSON.stringify({ enabled }) });
}

const STOP_TIMEOUT_MS = 8_000;

/** Turns hari-runner off and waits until it's really gone, so it can be started again straight away. */
export async function stopRunner(connection: Connection): Promise<void> {
  await call(connection, "/v1/stop", { method: "POST" });
  const end = Date.now() + STOP_TIMEOUT_MS;
  while (Date.now() < end) {
    try {
      await call(connection, "/v1/health");
    } catch (error) {
      if (error instanceof RunnerFailure && error.code === "unreachable") return;
    }
    await new Promise((done) => setTimeout(done, 150));
  }
  throw new RunnerFailure("still_running", "hari-runner is still finishing its work. Try again in a moment.");
}

/** Splits a stream of server-sent events into their data, whatever sizes the network cuts it into. */
export async function* readEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let rest = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      rest += done ? decoder.decode() : decoder.decode(value, { stream: true });
      const lines = rest.split(/\r?\n/);
      rest = done ? "" : (lines.pop() ?? "");
      for (const line of lines) if (line.startsWith("data:")) yield line.slice(5).trim();
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => undefined);
  }
}

/**
 * Asks the AI and reports text as it arrives. hari-runner up to 0.1.1, and every provider except Claude,
 * sends the whole answer in one piece.
 */
export async function ask(connection: Connection & Pick<Settings, "provider" | "picks">, prompt: Prompt, signal: AbortSignal, onDelta: (text: string) => void): Promise<string> {
  const { model, effort } = pickOf(connection);
  const response = await call(connection, "/v1/chat/completions", {
    method: "POST",
    signal,
    body: JSON.stringify({
      model: model === "" ? connection.provider : `${connection.provider}/${model}`,
      ...(effort === "" ? {} : { reasoning_effort: effort }),
      stream: true,
      messages: prompt.messages,
      ...(prompt.schema === undefined ? {} : { response_format: { type: "json_schema", json_schema: { name: "answer", schema: prompt.schema } } }),
    }),
  });
  if (response.body === null) throw new RunnerFailure("invalid_output", "The answer was empty.");
  let text = "";
  for await (const event of readEvents(response.body)) {
    if (event === "[DONE]") break;
    let data: unknown;
    try {
      data = JSON.parse(event);
    } catch {
      continue;
    }
    if (errorSchema.safeParse(data).success) throw toFailure(data, response.status);
    const chunk = chunkSchema.safeParse(data);
    const piece = chunk.success ? (chunk.data.choices[0]?.delta?.content ?? "") : "";
    if (piece !== "") {
      text += piece;
      onDelta(piece);
    }
  }
  if (text.trim() === "") throw new RunnerFailure("invalid_output", "The answer was empty. Try again.");
  return text.trim();
}
