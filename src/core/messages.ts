import { z } from "zod";

/** Longest page text sent in one go. */
export const MAX_PAGE_TEXT = 40_000;
export const MAX_SELECTION = 8_000;

export const TONES = ["casual", "clear", "shorter"] as const;
export type Tone = (typeof TONES)[number];

/** The only places Shuka rests. */
export const CORNERS = ["bottom-right", "bottom-left", "top-right", "top-left"] as const;
export type Corner = (typeof CORNERS)[number];

const selection = z.string().min(1).max(MAX_SELECTION);
const pageSchema = z.object({ title: z.string().max(500), text: z.string().max(MAX_PAGE_TEXT) });
export type PageText = z.infer<typeof pageSchema>;

export const outlineItemSchema = z.object({ id: z.string().max(12), tag: z.string().max(20), text: z.string().max(400) });
export type OutlineItem = z.infer<typeof outlineItemSchema>;

export const chatMessageSchema = z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(60_000) });
export type ChatMessage = z.infer<typeof chatMessageSchema>;

/** Everything Shuka can ask the AI for. */
export const taskSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("explain"), text: selection, around: z.string().max(2_000) }),
  z.object({ kind: z.literal("simplify"), text: selection }),
  z.object({ kind: z.literal("rewrite"), text: selection, tone: z.enum(TONES) }),
  z.object({ kind: z.literal("translate"), text: selection, language: z.string().max(40) }),
  z.object({ kind: z.literal("summarize"), page: pageSchema }),
  z.object({ kind: z.literal("page"), request: z.string().min(1).max(2_000), title: z.string().max(500), outline: z.array(outlineItemSchema).max(200) }),
  z.object({ kind: z.literal("chat"), messages: z.array(chatMessageSchema).min(1).max(60), page: pageSchema.optional() }),
]);
export type Task = z.infer<typeof taskSchema>;

/** Sent back over the port while an answer is being written. */
export const replySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("delta"), text: z.string() }),
  z.object({ type: z.literal("done"), text: z.string() }),
  z.object({ type: z.literal("error"), code: z.string(), message: z.string() }),
]);
export type Reply = z.infer<typeof replySchema>;

export const PAGE_ACTIONS = ["ask", "summarize", "declutter"] as const;
export type PageAction = (typeof PAGE_ACTIONS)[number];

/** From a web page or an extension page to the background. */
export const toBackgroundSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hello") }),
  z.object({ type: z.literal("build") }),
  z.object({ type: z.literal("fonts") }),
  z.object({ type: z.literal("open-sidebar") }),
  z.object({ type: z.literal("open-settings") }),
  z.object({ type: z.literal("turn-off-here") }),
  z.object({ type: z.literal("move"), corner: z.enum(CORNERS) }),
]);
export type ToBackground = z.infer<typeof toBackgroundSchema>;

const prefsSchema = z.object({ showShuka: z.boolean(), corner: z.enum(CORNERS), selectionBar: z.boolean(), reduceMotion: z.boolean(), language: z.string(), off: z.boolean() });

/** From the background or an extension page to the copy of Shuka on a web page. */
export const toPageSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("ping") }),
  z.object({ type: z.literal("read") }),
  z.object({ type: z.literal("prefs"), prefs: prefsSchema, offSites: z.array(z.string()) }),
  z.object({ type: z.literal("do"), action: z.enum(PAGE_ACTIONS), byKeyboard: z.boolean() }),
]);
export type ToPage = z.infer<typeof toPageSchema>;

/** The answer to `hello`. */
export const helloSchema = z.object({ prefs: prefsSchema, arrive: z.boolean() });
