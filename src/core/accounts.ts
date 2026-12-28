/** The terminal lines that add one more Claude account. The name is cleaned, so it is safe in every terminal. */
export function claudeAccount(name: string, taken: readonly string[]): { add: string; login: string } | undefined {
  const clean = name.replace(/[^\p{L}\p{M}\p{N} _-]/gu, "").replace(/\s+/g, " ").trim().replace(/^claude[ _-]*/i, "").slice(0, 30).trim();
  if (clean === "") return undefined;
  const words = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const base = `claude-${words === "" ? "extra" : words}`;
  let id = base;
  for (let count = 2; taken.includes(id); count += 1) id = `${base}-${count}`;
  return { add: `hari-runner add ${id} --claude --label "Claude - ${clean}"`, login: `hari-runner login ${id}` };
}
