#!/usr/bin/env node
// Empaquette l'extension en .zip propre pour Chrome et pour Firefox, et optionnellement en .crx (CRX3) + updates.xml si une clé privée RSA est fournie.
// Aucune dépendance externe (Node >= 22 + utilitaire système « zip »).
import { createHash, createPrivateKey, createPublicKey, createSign } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { contentScripts } from "./manifeste.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// Seuls ces éléments partent dans l'extension : un dossier ajouté au dépôt n'y entre jamais par accident.
const PACKAGE = ["manifest.json", "_locales", "fonts", "icons", "src"];
const EXCLUDE_FILE = /\.(pem|crx|zip|md)$/i;

function parseArgs(argv) {
  const args = { tag: "", repo: "", key: "", out: join(ROOT, "dist") };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--tag") args.tag = argv[++i] ?? "";
    else if (flag === "--repo") args.repo = argv[++i] ?? "";
    else if (flag === "--key") args.key = argv[++i] ?? "";
    else if (flag === "--out") args.out = resolve(argv[++i] ?? args.out);
    else if (flag === "--help" || flag === "-h") {
      console.log("Usage: node scripts/release.mjs [--tag v2.7.0] [--repo owner/repo] [--key key.pem] [--out dist]");
      process.exit(0);
    } else {
      throw new Error(`Option inconnue : ${flag}`);
    }
  }
  return args;
}

function normalizeVersion(raw, fallback) {
  if (!raw) return fallback;
  const cleaned = raw.trim().replace(/^v/i, "").split("-")[0];
  if (!/^\d+(\.\d+){0,3}$/.test(cleaned) || cleaned.split(".").some((n) => Number(n) > 65535)) {
    throw new Error(`Version Chrome invalide depuis le tag « ${raw} » (attendu : X.Y.Z, entiers 0-65535).`);
  }
  return cleaned;
}

function validRepo(repo) {
  return typeof repo === "string" && /^[\w.-]+\/[\w.-]+$/.test(repo) && repo !== "OWNER/REPO";
}

function readConfiguredRepo(configSource) {
  const match = configSource.match(/I42_REPO\s*=\s*["']([^"']+)["']/);
  return match && validRepo(match[1]) ? match[1] : "";
}

function copyExtension(dest) {
  mkdirSync(dest, { recursive: true });
  for (const name of PACKAGE) {
    cpSync(join(ROOT, name), join(dest, name), {
      recursive: true,
      filter: (src) => {
        const base = src.split(/[\\/]/).pop() ?? "";
        return !base.startsWith(".") && !EXCLUDE_FILE.test(base) && base !== "updates.xml";
      },
    });
  }
}

// Fichiers atteints depuis un module (import, export … from) ou depuis une page (balises), écrits depuis la racine du paquet.
const IMPORTS = [
  /^\s*import\s*(?:[\w$*{}\s,]+?\sfrom\s*)?["']([^"'\n]+)["']/gm,
  /^\s*export\s*(?:\*(?:\s*as\s+\w+)?|\{[^}]*\})\s*from\s*["']([^"'\n]+)["']/gm,
  /\bimport\(\s*["']([^"'\n]+)["']\s*\)/g,
];
const TAGS = [/<(?:script|img)\b[^>]*?\ssrc="([^"]+)"/g, /<link\b[^>]*?\shref="([^"]+)"/g];
function linkedFiles(dir, rel) {
  const html = rel.endsWith(".html");
  const source = readFileSync(join(dir, rel), "utf8");
  return (html ? TAGS : IMPORTS).flatMap((pattern) => [...source.matchAll(pattern)].map(([, target]) => {
    // Un navigateur ne connaît que les chemins : « ./x.js », « ../x.js » ou « /x.js ».
    if (!html && !/^\.{0,2}\//.test(target)) throw new Error(`Import impossible dans un navigateur : « ${target} » (${rel}).`);
    if (/^[a-z][a-z\d+.-]*:/i.test(target)) throw new Error(`Fichier hors du paquet : « ${target} » (${rel}).`);
    return posix.join(target.startsWith("/") ? "" : posix.dirname(rel), target.split(/[?#]/)[0]);
  }));
}

function verifyManifestFiles(dir, manifest) {
  const files = new Set();
  for (const icon of Object.values(manifest.icons ?? {})) files.add(icon);
  if (manifest.action?.default_popup) files.add(manifest.action.default_popup);
  const { service_worker: worker, scripts = [] } = manifest.background ?? {};
  for (const file of [...(worker ? [worker] : []), ...scripts]) files.add(file);
  for (const cs of manifest.content_scripts ?? []) {
    for (const file of [...(cs.js ?? []), ...(cs.css ?? [])]) files.add(file);
  }
  for (const rule of manifest.declarative_net_request?.rule_resources ?? []) {
    if (rule.path) files.add(rule.path);
  }
  if (manifest.default_locale) files.add(`_locales/${manifest.default_locale}/messages.json`);
  // Un Set se parcourt jusqu'aux éléments ajoutés en route : les imports des imports sont suivis aussi.
  const from = new Map();
  for (const rel of files) {
    if (!/\.(m?js|html)$/.test(rel) || !existsSync(join(dir, rel))) continue;
    for (const target of linkedFiles(dir, rel)) {
      if (!files.has(target)) from.set(target, rel);
      files.add(target);
    }
  }
  const missing = [...files].filter((rel) => !existsSync(join(dir, rel)))
    .map((rel) => (from.has(rel) ? `${rel} (demandé par ${from.get(rel)})` : rel));
  if (missing.length) throw new Error(`Fichiers manquants dans le paquet : ${missing.join(", ")}`);
}

// ---------- Firefox ----------
// Même code, seul l'emballage change : pas de service worker, un identifiant fixe et l'adresse interne des polices.
function toFirefox(dir, base) {
  const { minimum_chrome_version, background, ...manifest } = base;
  manifest.permissions = base.permissions.filter((name) => name !== "alarms"); // sert aux mises à jour, que Firefox gère seul
  // Tout d'avance, au lieu d'être demandé par la page : voir scripts/manifeste.mjs.
  const whole = contentScripts(true); // mêmes blocs, même ordre : deux d'entre eux visent la même adresse
  manifest.content_scripts = base.content_scripts.map((block, i) => ({ ...block, ...(whole[i].js ? { js: whole[i].js } : {}), ...(whole[i].css ? { css: whole[i].css } : {}) }));
  manifest.background = { scripts: [background.service_worker], type: "module" };
  manifest.browser_specific_settings = {
    gecko: {
      id: "intra-refresh@42beauty.codeky.fr",
      strict_min_version: "146.0", // « @scope » dans les feuilles de style
      // Rien n'est envoyé sans compte. L'accord est demandé au moment de se connecter.
      data_collection_permissions: { required: ["none"], optional: ["personallyIdentifyingInfo", "authenticationInfo", "browsingActivity"] },
    },
  };
  writeFileSync(join(dir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  for (const file of readdirSync(dir, { recursive: true }).filter((name) => name.endsWith(".css"))) {
    const css = readFileSync(join(dir, file), "utf8");
    writeFileSync(join(dir, file), css.replaceAll("chrome-extension://", "moz-extension://"));
  }
  verifyManifestFiles(dir, manifest);
}

function zipDir(dir, outputZip) {
  if (existsSync(outputZip)) rmSync(outputZip);
  execFileSync("zip", ["-qr", outputZip, "."], { cwd: dir, stdio: "inherit" });
}

// ---------- CRX3 (format officiel Google Chrome) ----------
function varint(n) {
  const bytes = [];
  let v = n;
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80);
    v = Math.floor(v / 128);
  }
  bytes.push(v);
  return Buffer.from(bytes);
}

function pbBytes(field, buf) {
  return Buffer.concat([varint((field << 3) | 2), varint(buf.length), buf]);
}

function loadPrivateKey(keyArg) {
  let raw = "";
  if (keyArg) raw = readFileSync(resolve(keyArg), "utf8").trim();
  else if (process.env.CRX_PRIVATE_KEY) raw = process.env.CRX_PRIVATE_KEY.trim();
  if (!raw) return null;
  if (!raw.includes("BEGIN ")) {
    const decoded = Buffer.from(raw, "base64").toString("utf8").trim();
    if (decoded.includes("BEGIN ")) raw = decoded;
  }
  const key = createPrivateKey(raw);
  if (key.asymmetricKeyType !== "rsa") {
    throw new Error("CRX_PRIVATE_KEY doit être une clé privée RSA (ex. : openssl genrsa 2048 > key.pem).");
  }
  return key;
}

function buildCrx3(zipBytes, privateKey) {
  const pubDer = createPublicKey(privateKey).export({ type: "spki", format: "der" });
  const crxId = createHash("sha256").update(pubDer).digest().subarray(0, 16);
  const appId = [...crxId].map((b) => String.fromCharCode(97 + (b >> 4), 97 + (b & 0x0f))).join("");
  const signedHeaderData = pbBytes(1, crxId);

  const prefix = Buffer.from("CRX3 SignedData\0", "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32LE(signedHeaderData.length, 0);

  const signer = createSign("RSA-SHA256");
  signer.update(prefix);
  signer.update(len);
  signer.update(signedHeaderData);
  signer.update(zipBytes);
  const signature = signer.sign(privateKey);

  const proof = Buffer.concat([pbBytes(1, pubDer), pbBytes(2, signature)]);
  const header = Buffer.concat([pbBytes(2, proof), pbBytes(10000, signedHeaderData)]);

  const magic = Buffer.from("Cr24", "ascii");
  const ver = Buffer.alloc(4);
  ver.writeUInt32LE(3, 0);
  const headerLen = Buffer.alloc(4);
  headerLen.writeUInt32LE(header.length, 0);

  return { crx: Buffer.concat([magic, ver, headerLen, header, zipBytes]), appId };
}

function buildUpdatesXml(appId, codebase, version) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<gupdate xmlns="http://www.google.com/update2/response" protocol="2.0">
  <app appid="${appId}">
    <updatecheck codebase="${codebase}" version="${version}" />
  </app>
</gupdate>
`;
}

// ---------- Exécution ----------
const args = parseArgs(process.argv.slice(2));
const work = mkdtempSync(join(tmpdir(), "intra-refresh-build-"));

try {
  const stage = join(work, "ext");
  copyExtension(stage);

  const manifestPath = join(stage, "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const version = normalizeVersion(args.tag, manifest.version);
  manifest.version = version;
  // Retire http://localhost:* des paquets publiés (requis pour passer la revue du Chrome Web Store).
  const isLocal = (pattern) => /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(pattern);
  if (Array.isArray(manifest.host_permissions)) {
    manifest.host_permissions = manifest.host_permissions.filter((p) => !isLocal(p));
  }
  for (const cs of manifest.content_scripts ?? []) {
    if (Array.isArray(cs.matches)) cs.matches = cs.matches.filter((p) => !isLocal(p));
  }
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

  const configPath = join(stage, "src/shared/config.js");
  let configSource = readFileSync(configPath, "utf8");
  const repo = validRepo(args.repo) ? args.repo : readConfiguredRepo(configSource);
  if (repo && configSource.includes('"OWNER/REPO"')) {
    configSource = configSource.replace('"OWNER/REPO"', JSON.stringify(repo));
    writeFileSync(configPath, configSource);
  }

  verifyManifestFiles(stage, manifest);

  mkdirSync(args.out, { recursive: true });
  const latestZip = join(args.out, "intra-refresh.zip");
  const versionedZip = join(args.out, `intra-refresh-v${version}.zip`);
  zipDir(stage, latestZip);
  cpSync(latestZip, versionedZip);
  console.log(`ZIP générés : ${latestZip} et ${versionedZip} (v${version})`);

  const firefoxStage = join(work, "firefox");
  cpSync(stage, firefoxStage, { recursive: true });
  toFirefox(firefoxStage, manifest);
  const firefoxZip = join(args.out, "intra-refresh-firefox.zip");
  zipDir(firefoxStage, firefoxZip);
  console.log(`ZIP Firefox généré : ${firefoxZip}`);

  const privateKey = loadPrivateKey(args.key);
  if (privateKey) {
    if (!repo) throw new Error("Passe --repo <utilisateur/repo> (ou configure I42_REPO dans src/shared/config.js) pour générer updates.xml.");
    const crxStage = join(work, "crx");
    cpSync(stage, crxStage, { recursive: true });
    const updateUrl = `https://github.com/${repo}/releases/latest/download/updates.xml`;
    const crxManifest = { ...manifest, update_url: updateUrl };
    writeFileSync(join(crxStage, "manifest.json"), `${JSON.stringify(crxManifest, null, 2)}\n`);

    const crxZipPath = join(work, "crx.zip");
    zipDir(crxStage, crxZipPath);
    const { crx, appId } = buildCrx3(readFileSync(crxZipPath), privateKey);
    const crxPath = join(args.out, "intra-refresh.crx");
    const xmlPath = join(args.out, "updates.xml");
    writeFileSync(crxPath, crx);
    writeFileSync(xmlPath, buildUpdatesXml(appId, `https://github.com/${repo}/releases/latest/download/intra-refresh.crx`, version));
    console.log(`CRX3 généré : ${crxPath} (appid=${appId})`);
    console.log(`updates.xml généré : ${xmlPath}`);
  } else {
    console.log("Pas de clé CRX_PRIVATE_KEY fournie : seuls les .zip ont été générés.");
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
