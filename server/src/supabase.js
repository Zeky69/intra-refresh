// Les demandes à Supabase : les fonctions de la base (supabase/schema.sql) et le stockage des images.
// Sans SUPABASE_URL dans .env, rien de tout ça ne sert : le serveur garde ses données ici, comme sur ton Mac.
import { SUPABASE_SECRET_KEY, SUPABASE_URL } from "./config.js";

export const REMOTE = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);
const WAIT = 10000;
const WAIT_FILE = 30000; // un GIF peut peser 3 Mo

async function ask(method, path, { body, headers = {}, raw, wait = WAIT } = {}) {
  const response = await fetch(new URL(path, SUPABASE_URL), {
    method, signal: AbortSignal.timeout(wait),
    headers: { apikey: SUPABASE_SECRET_KEY, authorization: `Bearer ${SUPABASE_SECRET_KEY}`, ...(body ? { "content-type": "application/json" } : {}), ...headers },
    body: raw ?? (body && JSON.stringify(body)),
  });
  if (response.ok) return response;
  // Le détail d'une erreur peut citer une valeur : seul son code va au journal.
  const { code, error, statusCode } = await response.json().catch(() => ({}));
  throw Object.assign(new Error(`supabase ${response.status} ${code ?? error ?? ""}`.trim()), { status: Number(statusCode) || response.status });
}
export async function call(name, body = {}) {
  const response = await ask("POST", `/rest/v1/rpc/${name}`, { body });
  return response.status === 204 ? null : response.json();
}

// ---------- Images ----------
const BUCKET = "pictures";
export const putFile = (path, type, bytes) => ask("POST", `/storage/v1/object/${BUCKET}/${path}`, { raw: bytes, wait: WAIT_FILE, headers: { "content-type": type, "x-upsert": "true" } });
// Rend { type, bytes }, ou null si le fichier n'existe pas.
export async function getFile(path) {
  try {
    const response = await ask("GET", `/storage/v1/object/authenticated/${BUCKET}/${path}`, { wait: WAIT_FILE });
    return { type: response.headers.get("content-type"), bytes: Buffer.from(await response.arrayBuffer()) };
  } catch (error) { if (error.status === 404) return null; throw error; }
}
export const dropFiles = (paths) => ask("DELETE", `/storage/v1/object/${BUCKET}`, { body: { prefixes: paths } });
