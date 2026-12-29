#!/usr/bin/env node
// Envoie une version à Mozilla (addons.mozilla.org) par son API : le paquet, puis le code source et un mot aux relecteurs.
//   node scripts/publish-amo.mjs dist/intra-refresh-firefox.zip source.zip
// Clé à créer sur https://addons.mozilla.org/developers/addon/api/key/ : AMO_JWT_ISSUER et AMO_JWT_SECRET. Sans elles, rien n'est envoyé.
// Relançable : une version déjà chez Mozilla est laissée telle quelle.
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const [paquet, source] = process.argv.slice(2);
const issuer = (process.env.AMO_JWT_ISSUER ?? "").trim(), secret = (process.env.AMO_JWT_SECRET ?? "").trim();
const API = process.env.AMO_API ?? "https://addons.mozilla.org/api/v5/addons"; // une autre adresse pour les tests
const PAUSE = Number(process.env.AMO_PAUSE ?? 5000), ESSAIS = 60; // la vérification automatique prend de quelques secondes à quelques minutes
const ADDON = "intra-refresh";
const NOTE = "Plain JavaScript and CSS, no minifier or bundler. To rebuild the package (Node.js 22 or later, no dependency to install): node scripts/release.mjs --tag v<version>, which writes dist/intra-refresh-firefox.zip. src/styles/looks/skins.css is generated from the details-*.css files by scripts/cartes-stylees.mjs. src/effects/signature/manga-planches.json only holds drawing coordinates.";

if (!paquet || !source) { console.error("Usage : node scripts/publish-amo.mjs <paquet Firefox.zip> <code source.zip>"); process.exit(1); }
if (!issuer || !secret) { console.log("Secrets Mozilla non configurés (AMO_JWT_ISSUER, AMO_JWT_SECRET) : envoi ignoré."); process.exit(0); }

// Un jeton neuf par demande : Mozilla les refuse au-delà de cinq minutes.
const b64url = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function token() {
  const now = Math.floor(Date.now() / 1000), body = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({ iss: issuer, jti: randomUUID(), iat: now, exp: now + 240 })}`;
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}
async function ask(path, { json, ...options } = {}) {
  const response = await fetch(`${API}/${path}`, { ...options, ...(json ? { body: JSON.stringify(json) } : {}), headers: { authorization: `JWT ${token()}`, ...(json ? { "content-type": "application/json" } : {}) } });
  return { ok: response.ok, status: response.status, data: await response.json().catch(() => ({})) };
}
async function must(what, path, options) {
  const { ok, status, data } = await ask(path, options);
  if (!ok) throw new Error(`Mozilla, ${what} (${status}) : ${JSON.stringify(data)}`);
  return data;
}
const form = (fields) => { const body = new FormData(); for (const [name, value] of Object.entries(fields)) if (Array.isArray(value)) body.append(name, ...value); else body.append(name, value); return body; };
const file = (path) => [new Blob([readFileSync(path)], { type: "application/zip" }), basename(path)];

async function main() {
  console.log(`Envoi de ${paquet} à Mozilla…`);
  let upload = await must("envoi du paquet", "upload/", { method: "POST", body: form({ upload: file(paquet), channel: "listed" }) });
  for (let i = 0; !upload.processed && i < ESSAIS; i++) {
    await new Promise((done) => setTimeout(done, PAUSE));
    upload = await must("vérification", `upload/${upload.uuid}/`);
  }
  if (!upload.processed) throw new Error("Mozilla n'a pas fini de vérifier le paquet : relancer plus tard.");
  if (!upload.valid) {
    const messages = (upload.validation?.messages ?? []).filter(({ type }) => type === "error").map(({ message }) => message);
    throw new Error(`Paquet refusé par la vérification de Mozilla : ${messages.join(" ; ") || "raison non donnée"}`);
  }
  const { version } = upload, versions = `addon/${ADDON}/versions/`;
  const { status } = await ask(`${versions}v${version}/`);
  if (status === 200) return console.log(`La version ${version} est déjà chez Mozilla : rien à faire.`);
  if (status !== 404) throw new Error(`Mozilla, lecture de la version ${version} (${status}).`);
  await must("création de la version", versions, { method: "POST", body: form({ upload: upload.uuid, source: file(source) }) });
  console.log(`Mozilla : version ${version} envoyée avec son code source.`);
  // La version est déjà partie : un mot qui ne passe pas n'est pas un échec.
  const note = await ask(`${versions}v${version}/`, { method: "PATCH", json: { approval_notes: NOTE } });
  if (!note.ok) console.log(`Le mot aux relecteurs n'est pas passé (${note.status}).`);
}

main().catch((error) => { console.error(error.message); process.exit(1); });
