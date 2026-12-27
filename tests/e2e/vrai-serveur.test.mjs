// L'extension devant le vrai code du serveur, lancé sur cet ordinateur avec une base temporaire : synchronisation et profil partagé.
import assert from "node:assert/strict";
import { after } from "node:test";
import { AUTRE, MOI } from "../fixtures/monde.mjs";
import { bench } from "../unit/server/banc.mjs";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const MIEN = `${PROFIL}/users/${MOI.login}`;
const FX = { bg: "courants", cover: "ville", frame: "niveau", frameColor: "#d1579b", name: "graisse", cursor: "epee" };

// Un serveur vide, et deux comptes. Le compte de MOI est celui de l'extension.
async function lancer(serveur, stockage, reglages) {
  const b = await bench({ after });
  await b.start();
  const [moi, autre] = [await b.signIn(1, MOI.login), await b.signIn(2, AUTRE.login)];
  serveur.relais = b.port;
  await stockage.regler("sync", reglages);
  await stockage.regler("local", { account: { token: moi.token, login: MOI.login, at: 0, rev: 0, seen: {}, public: false } });
  return { b, moi, autre };
}

essai("effets, style du profil et décorations arrivent au serveur, sans rien rendre public", async ({ ouvrir, serveur, stockage }) => {
  const deco = { stickers: [{ k: "duck", x: 900, y: 40, s: 84, r: 0 }], drawing: [] };
  const { b, moi } = await lancer(serveur, stockage, { look: "topo", fx: FX, profileStyle: { look: "neon", fx: { frame: "chat" } } });
  await stockage.regler("local", { deco });
  await ouvrir(MIEN);
  await jusqua(async () => (await stockage.lire("local")).account?.rev > 0, "la synchronisation a eu lieu");
  const { account } = await stockage.lire("local");
  assert.equal(account.error, "");
  const { values } = (await moi.ask("POST", "/api/sync", { since: 0, changes: {} })).body;
  assert.deepEqual(values.fx, FX);
  assert.deepEqual(values.profileStyle, { look: "neon", fx: { frame: "chat" } });
  assert.deepEqual(values.deco.stickers, deco.stickers);
  assert.equal((await b.call("GET", `/api/profiles/${MOI.login}`)).status, 404, "rien n'est public sans le demander");
});

essai("chez quelqu'un qui partage : son style, ses effets, son curseur et le style de ses cartes, avec le vrai serveur", async ({ ouvrir, serveur, stockage }) => {
  const { autre } = await lancer(serveur, stockage, { look: "encre" });
  const items = [{ id: "banner", x: 0, y: 0, w: 24, h: 28 }, { id: "skills", x: 0, y: 28, w: 12, h: 36, o: { skin: "dessin", edge: "glow", bar: "vu", cell: "heart" } }];
  assert.equal((await autre.ask("PUT", "/api/profile", { items, skin: { look: "topo", fx: FX } })).status, 200);
  const page = await ouvrir(SIEN);
  await jusqua(() => page.evaluate(() => { const { i42Fx = "", i42Look } = document.documentElement.dataset; return /bg-courants/.test(i42Fx) && /cursor-epee/.test(i42Fx) && i42Look === "topo"; }), "sa page porte son style et ses effets");
  assert.match(await page.evaluate(() => getComputedStyle(document.body).cursor), /data:image\/svg/);
  assert.deepEqual(await page.locator('[data-i42-card="skills"]').evaluate(({ dataset: d }) => [d.i42Look, d.i42Edge, d.i42Bar]), ["dessin", "glow", "vu"]);
});

essai("la marque à côté du login : de l'encart de la fenêtre jusqu'au profil vu par les autres, avec le vrai serveur", async ({ ouvrir, popup, serveur, stockage }) => {
  const { b, autre } = await lancer(serveur, stockage, {});
  assert.equal((await autre.ask("PUT", "/api/mark")).status, 200);
  const page = await ouvrir(SIEN);
  await page.locator(".i42-uses").waitFor();
  const fenetre = await ouvrir(popup);
  await fenetre.locator("#mark-ok").click(); // le serveur a dit, à la synchronisation, que la personne n'est pas encore informée
  await jusqua(async () => (await b.call("GET", "/api/marks")).body.includes(MOI.login), "elle est dans la liste");
  await (await ouvrir(MIEN)).locator(".i42-uses").waitFor();
});
