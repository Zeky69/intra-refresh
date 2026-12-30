// Aller chercher une image sur un autre site, sans danger pour le serveur ni pour le réseau de la maison.
// L'adresse a été choisie par quelqu'un d'autre. Donc : https sur le port normal, vers une adresse publique d'Internet (vérifiée au moment
// même de la connexion, et à chaque redirection), un poids et un temps limités, et seulement ce qui est vraiment une image.
import { lookup } from "node:dns";
import { createWriteStream, rmSync } from "node:fs";
import { request } from "node:https";
import { BlockList, isIP } from "node:net";
import { ELSEWHERE_TEST } from "./config.js";

const HOPS = 4; // redirections suivies
const SILENCE = 10000; // sans rien recevoir
const TOTAL = 90000;

// Tout ce qui n'est pas l'Internet public : la machine, la maison, Tailscale (100.64/10), et les plages réservées.
const closed = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]]) closed.addSubnet(net, bits);
export const isPublic = (address) => isIP(address) === 4 && !closed.check(address);

// En IPv4 seulement : les adresses IPv6 de la maison sont publiques, elles ne se distingueraient pas d'un vrai site.
// La connexion se fait vers l'adresse vérifiée ici : un nom qui changerait d'adresse entre-temps ne passe pas.
function publicLookup(host, options, done) {
  lookup(host, { family: 4, all: true }, (error, list) => {
    if (error) return done(error);
    if (!list.length || !list.every(({ address }) => isPublic(address))) return done(new Error("adresse interdite"));
    return options.all ? done(null, list) : done(null, list[0].address, 4);
  });
}
export function checked(address) {
  const url = new URL(address);
  // new URL écrit toute adresse chiffrée (« 0x7f.1 », « 2130706433 ») sous sa forme habituelle : isIP les voit toutes.
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (url.protocol !== "https:" || url.port || url.username || url.password || isIP(host) || !host.includes(".")) throw new Error("adresse interdite");
  return url;
}
// Pour les tests seulement : un faux site sur cette machine, à la place de tous les autres. Jamais avec un vrai serveur (voir config.js).
const wayTo = (url) => (ELSEWHERE_TEST ? { host: "127.0.0.1", port: ELSEWHERE_TEST, servername: url.hostname, rejectUnauthorized: false } : { host: url.hostname, port: 443, lookup: publicLookup });

// Les premiers octets disent ce qu'est le fichier ; ce que le site annonce ne compte pas.
const ascii = (bytes, from, to) => bytes.toString("latin1", from, to);
export function typeOf(bytes, icon = false) {
  if (ascii(bytes, 0, 4) === "GIF8") return "image/gif";
  if (ascii(bytes, 0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (ascii(bytes, 0, 3) === "\xff\xd8\xff") return "image/jpeg";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WEBP") return "image/webp";
  if (ascii(bytes, 4, 8) === "ftyp" && /^avi[fs]/.test(ascii(bytes, 8, 12))) return "image/avif";
  if (!icon) return "";
  if (ascii(bytes, 0, 4) === "\0\0\x01\0") return "image/x-icon";
  return /^\uFEFF?\s*(?:<\?xml[^>]*>\s*)?(?:<!--[^]*?-->\s*|<!DOCTYPE svg[^>]*>\s*)*<svg[\s>]/i.test(bytes.toString("utf8")) ? "image/svg+xml" : "";
}

function open(url, signal) {
  return new Promise((done, fail) => {
    const asked = request({
      ...wayTo(url), path: url.pathname + url.search, signal, agent: false, timeout: SILENCE,
      headers: { host: url.host, accept: "image/avif,image/webp,image/*,*/*;q=0.5", "accept-encoding": "identity", "user-agent": "Mozilla/5.0 (compatible; 42IntraRefresh)" },
    }, done);
    asked.on("timeout", () => asked.destroy(new Error("trop lent")));
    asked.on("error", fail);
    asked.end();
  });
}

// Écrit l'image dans ce fichier et rend { type, size }. Au moindre problème, le fichier est retiré et l'erreur remonte.
export async function fetchPicture(address, path, { most, icon = false, wait = TOTAL }) {
  const signal = AbortSignal.timeout(wait);
  let url = checked(address);
  let answer = await open(url, signal);
  for (let hop = 0; [301, 302, 303, 307, 308].includes(answer.statusCode) && answer.headers.location; hop += 1) {
    answer.destroy();
    if (hop === HOPS) throw new Error("trop de redirections");
    url = checked(new URL(answer.headers.location, url));
    answer = await open(url, signal);
  }
  if (answer.statusCode !== 200 || (answer.headers["content-encoding"] ?? "identity") !== "identity" || Number(answer.headers["content-length"]) > most) {
    answer.destroy();
    throw new Error(answer.statusCode === 200 ? "trop lourde" : `réponse ${answer.statusCode}`);
  }
  let out = null;
  try {
    let head = Buffer.alloc(0), size = 0, type = "";
    const write = async (bytes) => {
      out ??= createWriteStream(path, { flags: "wx", mode: 0o600 }).on("error", (error) => answer.destroy(error));
      if (!out.write(bytes)) await new Promise((next) => { out.once("drain", next); out.once("close", next); });
    };
    for await (const part of answer) {
      size += part.length;
      if (size > most) throw new Error("trop lourde");
      if (type) { await write(part); continue; }
      head = Buffer.concat([head, part]);
      if (head.length < 1024) continue; // assez pour reconnaître une image
      type = typeOf(head, icon);
      if (!type) throw new Error("pas une image");
      await write(head);
    }
    if (!type) {
      type = typeOf(head, icon);
      if (!type) throw new Error("pas une image");
      await write(head);
    }
    await new Promise((done, fail) => { out.once("error", fail); out.end(done); });
    return { type, size };
  } catch (error) {
    answer.destroy();
    out?.destroy();
    rmSync(path, { force: true });
    throw error;
  }
}
