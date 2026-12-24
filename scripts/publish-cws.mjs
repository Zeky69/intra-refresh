#!/usr/bin/env node
// Publie automatiquement un .zip sur le Chrome Web Store via l'API v2 (aucune dépendance externe, Node >= 22).
// Supporte un compte de service Google Cloud (recommandé : CWS_SERVICE_ACCOUNT) ou OAuth2 (CWS_CLIENT_ID / CWS_CLIENT_SECRET / CWS_REFRESH_TOKEN).
import { createSign } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const SCOPE = "https://www.googleapis.com/auth/chromewebstore";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API_BASE = "https://chromewebstore.googleapis.com";

const zipArg = process.argv[2];
if (!zipArg) {
  console.error("Usage : node scripts/publish-cws.mjs <chemin/vers/intra-refresh.zip>");
  process.exit(1);
}

const publisherId = (process.env.CWS_PUBLISHER_ID ?? "").trim();
const itemId = (process.env.CWS_ITEM_ID ?? "").trim();
const serviceAccountRaw = (process.env.CWS_SERVICE_ACCOUNT ?? "").trim();
const clientId = (process.env.CWS_CLIENT_ID ?? "").trim();
const clientSecret = (process.env.CWS_CLIENT_SECRET ?? "").trim();
const refreshToken = (process.env.CWS_REFRESH_TOKEN ?? "").trim();

const hasServiceAccount = Boolean(serviceAccountRaw);
const hasOAuth = Boolean(clientId && clientSecret && refreshToken);

if (!publisherId || !itemId || (!hasServiceAccount && !hasOAuth)) {
  console.log("Secrets Chrome Web Store non configurés (CWS_PUBLISHER_ID, CWS_ITEM_ID, CWS_SERVICE_ACCOUNT) : publication ignorée.");
  process.exit(0);
}

const b64url = (input) => Buffer.from(input).toString("base64url");

function parseServiceAccount(raw) {
  let text = raw;
  if (!text.startsWith("{")) {
    const decoded = Buffer.from(text, "base64").toString("utf8").trim();
    if (decoded.startsWith("{")) text = decoded;
  }
  const sa = JSON.parse(text);
  if (!sa.client_email || !sa.private_key) throw new Error("CWS_SERVICE_ACCOUNT invalide : client_email ou private_key manquant.");
  return sa;
}

async function getAccessToken() {
  if (hasServiceAccount) {
    const sa = parseServiceAccount(serviceAccountRaw);
    const now = Math.floor(Date.now() / 1000);
    const aud = sa.token_uri || TOKEN_URL;
    const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claims = b64url(JSON.stringify({ iss: sa.client_email, scope: SCOPE, aud, iat: now, exp: now + 3600 }));
    const unsigned = `${header}.${claims}`;
    const signature = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key, "base64url");
    const response = await fetch(aud, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${signature}` }),
    });
    const data = await response.json();
    if (!response.ok || !data.access_token) throw new Error(`Échec OAuth compte de service (${response.status}) : ${data.error_description || data.error || "inconnu"}`);
    return data.access_token;
  }

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) throw new Error(`Échec OAuth refresh_token (${response.status}) : ${data.error_description || data.error || "inconnu"}`);
  return data.access_token;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const zipBytes = readFileSync(resolve(zipArg));
  const token = await getAccessToken();
  const auth = { authorization: `Bearer ${token}` };
  const resource = `publishers/${encodeURIComponent(publisherId)}/items/${encodeURIComponent(itemId)}`;

  console.log(`Envoi de ${zipArg} vers le Chrome Web Store (${itemId})…`);
  const uploadRes = await fetch(`${API_BASE}/upload/v2/${resource}:upload`, {
    method: "POST",
    headers: { ...auth, "content-type": "application/zip" },
    body: zipBytes,
  });
  const uploadData = await uploadRes.json().catch(() => ({}));
  if (!uploadRes.ok) throw new Error(`Échec upload CWS (${uploadRes.status}) : ${JSON.stringify(uploadData)}`);

  let state = uploadData.uploadState ?? "SUCCEEDED";
  console.log(`État upload initial : ${state} (version ${uploadData.crxVersion ?? "?"})`);

  for (let tries = 0; state === "IN_PROGRESS" && tries < 20; tries++) {
    await sleep(3000);
    const statusRes = await fetch(`${API_BASE}/v2/${resource}:fetchStatus`, { headers: auth });
    const statusData = await statusRes.json().catch(() => ({}));
    if (!statusRes.ok) throw new Error(`Échec fetchStatus CWS (${statusRes.status}) : ${JSON.stringify(statusData)}`);
    state = statusData.lastAsyncUploadState ?? state;
    console.log(`Vérification upload (${tries + 1}/20) : ${state}`);
  }

  if (state !== "SUCCEEDED") {
    throw new Error(`L'upload Chrome Web Store n'a pas réussi (état final : ${state}).`);
  }

  console.log("Soumission pour publication (DEFAULT_PUBLISH)…");
  const publishRes = await fetch(`${API_BASE}/v2/${resource}:publish`, {
    method: "POST",
    headers: { ...auth, "content-type": "application/json" },
    body: JSON.stringify({ publishType: "DEFAULT_PUBLISH" }),
  });
  const publishData = await publishRes.json().catch(() => ({}));
  if (!publishRes.ok) throw new Error(`Échec publication CWS (${publishRes.status}) : ${JSON.stringify(publishData)}`);

  console.log(`Chrome Web Store : soumission envoyée (${publishData.state ?? "OK"}).`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
