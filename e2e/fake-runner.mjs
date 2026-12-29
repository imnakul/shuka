import { createServer } from "node:http";

export const TOKEN = "test-token";

/** Speaks like hari-runner: keep-alive comments, then the answer in pieces, or JSON as a whole. Mode "cut" fails halfway. */
export async function startFakeRunner() {
  const state = { mode: "ok", delay: 350, pace: 25, cancelled: 0, asked: [], allowed: "", startup: false, stopped: false, slow: 0, old: false, models: ["opus", "haiku"] };
  const providers = [
    { id: "codex", label: "Codex", installed: true, login: "signed-out", onHold: null },
    { id: "claude", label: "Claude Code", installed: true, login: "signed-in", onHold: null },
    { id: "claude-work", label: "Claude - Work", installed: true, login: "signed-in", onHold: { reason: "limit", until: "2030-01-01T18:30:00Z" } },
    { id: "gemini", label: "Antigravity", installed: true, login: "signed-in", onHold: null },
    { id: "opencode", label: "OpenCode", version: "2.6.7", installed: true, login: "signed-in", onHold: null },
  ];
  const json = (response, data) => { response.writeHead(200, { "Content-Type": "application/json" }); response.end(JSON.stringify(data)); };
  const fail = (response, status, code, message) => { response.writeHead(status, { "Content-Type": "application/json" }); response.end(JSON.stringify({ error: { code, message } })); };
  const server = createServer((request, response) => {
    // Turned off, it answers nobody, like a closed port.
    if (state.stopped) return void request.socket.destroy();
    let body = "";
    request.on("data", (part) => { body += part; });
    request.on("end", () => {
      if (request.headers.origin !== undefined && request.headers.origin !== state.allowed) return fail(response, 403, "forbidden", "Add it to allowedOrigins.");
      if (request.headers.authorization !== `Bearer ${TOKEN}`) return fail(response, 401, "unauthorized", "Wrong token.");
      if (request.url === "/v1/providers" && request.method === "POST") { response.writeHead(404); return response.end("404 Not Found"); }
      if (request.url === "/v1/providers") return void setTimeout(() => json(response, { providers }), state.slow);
      if (state.old && /models$|startup$/.test(request.url)) { response.writeHead(404); return response.end("404 Not Found"); }
      if (request.url === "/v1/health") return json(response, { ok: true });
      if (request.url === "/v1/stop") { json(response, { ok: true }); state.stopped = true; return; }
      if (request.url === "/v1/startup") { if (request.method === "PATCH") state.startup = JSON.parse(body).enabled; return json(response, { enabled: state.startup }); }
      if (request.url === "/v1/providers/claude/models") return json(response, { models: state.models.map((id) => ({ id, label: id === "opus" ? "Opus" : "Haiku", efforts: id === "opus" ? ["low", "high", "xhigh"] : [] })), model: null, effort: null });
      if (request.url === "/v1/providers/gemini/models") return json(response, { models: [{ id: "gemini-helium", label: "Gemini Helium", efforts: [] }, { id: "stealth/crux-alpha:free", label: "stealth/crux-alpha", efforts: [], free: true }], model: null, effort: null });
      if (state.mode === "limit") return fail(response, 429, "limit_reached", "Claude reached its limit.");
      const asked = JSON.parse(body);
      state.asked.push({ ...asked, origin: request.headers.origin });
      const system = asked.messages[0].content;
      let answer = "Warm water from the equator travels towards the poles and cools there. That slow loop keeps the whole planet comfortable.";
      if (system.includes("twelve-year-old")) answer = "The sea carries heat around the Earth, a bit like warm water in the pipes of a house.";
      if (system.includes("own draft")) answer = "Hey! Could you send the report when you get a minute?";
      if (asked.response_format) {
        const { request: wish, outline } = JSON.parse(asked.messages[1].content);
        const heading = outline.find(({ tag }) => tag === "h1").id;
        answer = JSON.stringify(wish.includes("?") ? { reply: "It is about how oceans move heat.", edits: [] } : { reply: "I made the title green.", edits: [{ action: "style", id: heading, text: "", property: "color", value: "rgb(80, 131, 92)" }] });
      }
      response.writeHead(200, { "Content-Type": "text/event-stream" });
      response.write(": keep-alive\n\n");
      const pieces = asked.response_format ? [answer] : answer.match(/(?:\S+\s*){1,3}/g);
      const cutAt = state.mode === "cut" ? Math.ceil(pieces.length / 2) : 0;
      const send = (data) => { response.write(`data: ${JSON.stringify(data)}\n\n`); };
      let sent = 0;
      const next = () => {
        if (cutAt !== 0 && sent === cutAt) send({ error: { code: "provider_error", message: "Claude Code stopped." } });
        else if (sent < pieces.length) { send({ choices: [{ delta: { content: pieces[sent++] } }] }); timer = setTimeout(next, state.pace); return; }
        response.end("data: [DONE]\n\n");
      };
      let timer = setTimeout(next, state.delay);
      response.on("close", () => { if (!response.writableEnded) { state.cancelled += 1; clearTimeout(timer); } });
    });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { state, port: server.address().port, close: () => server.close() };
}

const PAGE = `<!doctype html><html lang="en" style="font-size:10px"><head><title>Oceans and heat</title><style>
body{margin:0;font:18px/1.6 Georgia,serif;color:#222}main{max-width:640px;margin:40px auto 600px}h1{font-size:38px;line-height:1.2}
button{background:red!important;font-size:40px}aside{background:#fee;padding:20px;max-width:640px;margin:auto}.cookie-banner{position:fixed;bottom:0;left:0;right:0;background:#223;color:#fff;padding:24px}
textarea{width:100%;font:16px sans-serif;height:90px}</style></head><body><main><article><h1>How oceans move heat</h1>
<p id="one">The thermohaline circulation redistributes thermal energy between <a href="#x">equatorial</a> and polar latitudes through density-driven currents.</p>
<p id="two">Variations in salinity modulate the buoyancy of surface water, which determines the depth at which it settles.</p>
<textarea id="draft">Please send the report at your earliest convenience.</textarea>
<p id="three">Without it, the tropics would be hotter and the poles far colder.</p></article></main>
<aside class="promo">Buy our newsletter</aside><div class="cookie-banner">We value your privacy</div>
<script>window.keys=[];document.addEventListener("keydown",e=>keys.push(e.key))</script></body></html>`;

/** An ordinary article with loud styles of its own and strict security rules. */
export async function startSite() {
  const server = createServer((_, response) => { response.writeHead(200, { "Content-Type": "text/html", "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; require-trusted-types-for 'script'" }); response.end(PAGE); });
  await new Promise((done) => server.listen(0, "localhost", done));
  return { url: `http://localhost:${server.address().port}/`, close: () => server.close() };
}
