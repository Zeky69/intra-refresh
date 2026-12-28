// Lance le vrai serveur sur un port libre, avec un dossier de données temporaire et un faux 42.
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { createServer, request as send } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

const SERVER = resolve(import.meta.dirname, "../../../server");
const HOST = "127.0.0.1";
export const DAY = 864e5;

const listening = (server, port = 0) => new Promise((done, fail) => { server.on("error", fail).listen(port, HOST, () => done(server.address().port)); });
// Un port à soi, de 10000 à 29999 : le système n'y prend jamais ceux qu'il donne au hasard, et chaque fichier de tests, lancé en parallèle, a sa centaine.
// Un port donné par le système, puis rendu, pouvait être repris par un autre test avant le départ du serveur.
let turn = 0;
export async function freePort() {
  for (let left = 100; left > 0; left -= 1) {
    const probe = createServer();
    const port = 10000 + (process.pid % 200) * 100 + (turn++ % 100);
    try { await listening(probe, port); } catch { continue; } // déjà pris
    await new Promise((done) => { probe.close(done); });
    return port;
  }
  throw new Error("aucun port libre");
}

// Le faux 42 : le « code » de connexion porte directement le compte, par exemple « 7.alice ».
async function fake42() {
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    if (request.url === "/oauth/token") { response.end(JSON.stringify({ access_token: new URLSearchParams(body).get("code") })); return; }
    const [id, login] = (request.headers.authorization ?? "").replace("Bearer ", "").split(".");
    response.end(JSON.stringify({ id: Number(id), login }));
  });
  return { port: await listening(server), close: () => server.close() };
}

// Une demande simple. http plutôt que fetch : l'en-tête Host doit pouvoir changer.
export const call = (port, method, path, { headers = {}, body } = {}) => new Promise((done, fail) => {
  const text = body === undefined || typeof body === "string" ? body : JSON.stringify(body);
  const request = send({ host: HOST, port, method, path, headers: { ...(text === undefined ? {} : { "content-type": "application/json" }), ...headers } },
    async (response) => {
      let answer = "";
      for await (const part of response) answer += part;
      const isJson = /json/.test(response.headers["content-type"]);
      done({ status: response.statusCode, headers: response.headers, body: isJson && answer ? JSON.parse(answer) : answer });
    });
  request.on("error", fail);
  request.end(text);
});

// Un serveur de test. t : le test en cours, tout est arrêté et effacé à sa fin. more : d'autres réglages, comme ceux de Supabase.
export async function bench(t, more = {}) {
  const folder = mkdtempSync(join(tmpdir(), "i42-serveur-"));
  const far = await fake42();
  const port = await freePort();
  const env = {
    PATH: process.env.PATH, NODE_NO_WARNINGS: "1", CLIENT_ID: "id", CLIENT_SECRET: "secret", GITHUB_REPO: "OWNER/REPO", STORE_API: `http://${HOST}:${far.port}/store`,
    API_42: `http://${HOST}:${far.port}`, PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, DATA: join(folder, "42beauty.db"), ...more,
  };
  let child = null;
  const b = {
    folder, port, log: "",
    data: join(folder, "42beauty.db"), backups: join(folder, "sauvegardes"), aside: join(folder, "mises-de-cote"), note: join(folder, "effacements.json"),
    call: (...args) => call(port, ...args),

    // Attend que le serveur réponde. S'il s'arrête tout seul, le test échoue avec son journal ; mayFail : c'est ce que le test attend, rend false.
    async start({ mayFail = false } = {}) {
      b.log = "";
      const own = spawn(process.execPath, ["server.js"], { cwd: SERVER, env });
      child = own;
      own.ended = new Promise((done) => { own.on("exit", done); });
      for (const out of [own.stdout, own.stderr]) out.on("data", (text) => { b.log += text; });
      while (own.exitCode === null) {
        // Le journal annonce le départ ; la première sauvegarde est faite juste après, avant la première réponse.
        if (b.log.includes("42beauty : http") && await call(port, "GET", "/health").catch(() => null)) return true;
        await new Promise((done) => { setTimeout(done, 20); });
      }
      if (!mayFail) throw new Error(`le serveur d'essai n'a pas démarré :\n${b.log}`);
      return false;
    },
    async stop(signal = "SIGTERM") {
      if (!child) return null;
      child.kill(signal);
      const code = await child.ended;
      child = null;
      return code;
    },
    tool: (name, ...args) => {
      const { status, stdout, stderr } = spawnSync(process.execPath, [join(SERVER, "outils", name), ...args], { env, encoding: "utf8" });
      return { status, out: stdout + stderr };
    },
    // Sans bloquer : pour un outil qui parle à un faux service lancé ici.
    toolLater: (name, ...args) => new Promise((done) => {
      const own = spawn(process.execPath, [join(SERVER, "outils", name), ...args], { env });
      let out = "";
      for (const stream of [own.stdout, own.stderr]) stream.on("data", (text) => { out += text; });
      own.on("close", (status) => done({ status, out }));
    }),

    // Le parcours de connexion complet, comme l'extension. Rend un navigateur connecté.
    async signIn(id, login) {
      const verifier = randomBytes(32).toString("base64url");
      const started = await b.call("GET", `/auth/start?c=${createHash("sha256").update(verifier).digest("base64url")}`);
      const state = new URL(started.headers.location).searchParams.get("state");
      const done = await b.call("GET", `/auth/callback?state=${state}&code=${id}.${login}`, { headers: { cookie: `state=${state}` } });
      const code = done.body.match(/data-code="([^"]+)"/)[1];
      const { body } = await b.call("POST", "/api/claim", { body: { code, verifier } });
      const headers = { authorization: `Bearer ${body.token}` };
      return { ...body, ask: (method, path, sent) => b.call(method, path, { headers, body: sent }) };
    },
    backupNames: () => { try { return readdirSync(b.backups).sort(); } catch { return []; } },
  };
  t.after(async () => { await b.stop("SIGKILL"); far.close(); rmSync(folder, { recursive: true, force: true }); });
  return b;
}

// Le nom d'une sauvegarde faite il y a tant de jours.
export const nameAgo = (days) => `42beauty-${new Date(Date.now() - days * DAY).toISOString().replace("T", "_").replace(/[:.]/g, "-").slice(0, -1)}.db`;
export function query(path, text, ...values) {
  const db = new DatabaseSync(path);
  try { return db.prepare(text).all(...values).map((row) => ({ ...row })); } finally { db.close(); }
}
export const loginsIn = (path) => query(path, "SELECT login FROM users ORDER BY login").map(({ login }) => login);

// Un navigateur avec l'extension : mêmes règles que syncNow. old : une extension d'avant la 2.9, qui ignore « again ».
export function browser(person, { old = false } = {}) {
  const me = {
    values: {}, seen: {}, rev: 0,
    async sync() {
      const changes = Object.fromEntries(Object.entries(me.values).filter(([key, value]) => JSON.stringify(value) !== me.seen[key]));
      const push = async (more) => {
        const answer = await person.ask("POST", "/api/sync", { since: me.rev, changes, ...more });
        if (answer.status !== 200) throw new Error(`${answer.status} ${answer.body.error}`);
        return answer.body;
      };
      let answer = await push();
      const { again = false } = answer;
      if (again && !old) answer = await push({ copy: { ...me.values } });
      for (const [key, value] of [...Object.entries(changes), ...Object.entries(answer.values)]) me.seen[key] = JSON.stringify(value);
      me.rev = answer.rev;
      Object.assign(me.values, answer.values);
      return { ...answer, again };
    },
  };
  return me;
}
