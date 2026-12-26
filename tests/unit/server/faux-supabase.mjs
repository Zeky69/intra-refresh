// Un faux Supabase en mémoire : les trois fonctions de server/supabase/schema.sql et le stockage des images.
import { createServer } from "node:http";
import { TABLES } from "../../../server/src/tables.js";

export async function fakeSupabase(t) {
  const far = { down: false, slow: 0, calls: [], tables: Object.fromEntries(Object.keys(TABLES).map((name) => [name, new Map()])), files: new Map() };
  const keyOf = (name, row) => JSON.stringify(TABLES[name][1].map((key) => row[key]));
  const drop = (name, key) => {
    far.tables[name].delete(key);
    if (name === "users") for (const other of Object.keys(TABLES)) for (const [k, row] of far.tables[other]) if (row.user === JSON.parse(key)[0]) far.tables[other].delete(k);
  };
  const functions = {
    i42_apply({ ops }) {
      for (const { t: name, k, row } of ops) {
        if (!row) { drop(name, keyOf(name, k)); continue; }
        if (row.user !== undefined && !far.tables.users.has(JSON.stringify([row.user]))) throw new Error("23503");
        far.tables[name].set(keyOf(name, row), row);
      }
      return null;
    },
    i42_dump({ after, most }) {
      const ids = [...far.tables.users.values()].map(({ id }) => id).filter((id) => id > after).sort((a, b) => a - b).slice(0, most);
      const page = Object.fromEntries(Object.keys(TABLES).map((name) => [name, [...far.tables[name].values()].filter((row) => name === "counts" || ids.includes(row.user ?? row.id))]));
      return { ...page, last: ids.at(-1) ?? null };
    },
    i42_orphans: () => [...far.files.keys()].filter((path) => ![...far.tables.pictures.values()].some(({ user, kind, id }) => path === `${user}/${kind}-${id}`)),
  };
  const server = createServer(async (request, response) => {
    const parts = [];
    for await (const part of request) parts.push(part);
    const body = Buffer.concat(parts);
    const answer = (status, value, headers = {}) => { response.writeHead(status, headers); response.end(Buffer.isBuffer(value) ? value : JSON.stringify(value)); };
    far.calls.push(`${request.method} ${request.url}`);
    if (far.slow) await new Promise((done) => { setTimeout(done, far.slow); });
    if (far.down) return answer(503, { code: "PAUSED" });
    if (request.headers.apikey !== "sb_secret_essai") return answer(401, {});
    const name = request.url.match(/^\/rest\/v1\/rpc\/(\w+)$/)?.[1];
    if (name) {
      try { const value = functions[name](JSON.parse(body)); return value === null ? (response.writeHead(204), response.end()) : answer(200, value); } catch (error) { return answer(400, { code: error.message }); }
    }
    const path = request.url.match(/^\/storage\/v1\/object\/(?:authenticated\/)?pictures\/(.+)$/)?.[1];
    if (request.method === "POST" && path) { far.files.set(path, { type: request.headers["content-type"], body }); return answer(200, {}); }
    if (request.method === "GET" && path) {
      const file = far.files.get(path);
      return file ? answer(200, file.body, { "content-type": file.type }) : answer(400, { statusCode: "404", error: "not_found" });
    }
    if (request.method === "DELETE") { for (const one of JSON.parse(body).prefixes) far.files.delete(one); return answer(200, []); }
    return answer(404, {});
  });
  await new Promise((done) => { server.listen(0, "127.0.0.1", done); });
  t.after(() => server.close());
  far.env = { SUPABASE_URL: `http://127.0.0.1:${server.address().port}`, SUPABASE_SECRET_KEY: "sb_secret_essai" };
  far.rows = (name) => [...far.tables[name].values()];
  return far;
}
