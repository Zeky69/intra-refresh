// Ce que toutes les adresses partagent : refus, limites, lecture du corps, en-têtes des réponses.
import { pipeline } from "node:stream";
import { SECURE } from "./config.js";

export class Refusal extends Error { constructor(status, message) { super(message); this.status = status; } }

// Nombre de demandes par minute et par adresse (ou par compte).
let counts = new Map();
export function limit(who, max) {
  const count = (counts.get(who) ?? 0) + 1;
  counts.set(who, count);
  if (count > max) throw new Refusal(429, "Too many requests. Try again in a minute.");
}
setInterval(() => { counts = new Map(); }, 6e4).unref();

export async function bodyOf(request, max) {
  if (!/^application\/json\b/.test(request.headers["content-type"] ?? "")) throw new Refusal(415, "JSON expected.");
  let size = 0;
  const parts = [];
  for await (const part of request) {
    size += part.length;
    if (size > max) throw new Refusal(413, "Too large.");
    parts.push(part);
  }
  try {
    const body = JSON.parse(Buffer.concat(parts).toString("utf8"));
    if (body && typeof body === "object") return body;
  } catch {}
  throw new Refusal(400, "Invalid JSON.");
}

// ---------- Réponses ----------
const SAFE = {
  "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "x-frame-options": "DENY", "cross-origin-opener-policy": "same-origin",
  "content-security-policy": "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self'; media-src 'self'; connect-src 'self'; font-src 'self'; "
    + "base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  ...(SECURE ? { "strict-transport-security": "max-age=31536000" } : {}),
};
const typed = (type) => (headers) => ({ "content-type": `${type}; charset=utf-8`, "cache-control": "no-store", ...headers });
const [html, data] = [typed("text/html"), typed("application/json")];
export const page = (status, body, headers = {}) => ({ status, body, headers: html(headers) });
export const json = (value, headers = {}) => ({ status: 200, body: JSON.stringify(value), headers: data(headers) });

// stream : un fichier du disque, envoyé au fur et à mesure.
export function send(response, { status, body, headers, stream }) {
  response.writeHead(status, { ...SAFE, ...headers });
  if (stream) return void pipeline(stream, response, () => {}); // la personne est partie avant la fin : rien à faire
  response.end(body);
}
export function sendError(response, error) {
  const refused = error instanceof Refusal;
  if (!refused) console.error(error);
  const result = { ...json({ error: refused ? error.message : "Server error." }), status: error.status ?? 500 };
  if (error.status === 413) result.headers.connection = "close";
  send(response, result);
}
