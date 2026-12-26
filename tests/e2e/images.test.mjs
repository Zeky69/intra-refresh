// Image de bannière et photo de profil choisies par la personne : chez soi, dans « Customize », et chez quelqu'un qui partage.
import assert from "node:assert/strict";
import { after } from "node:test";
import "../../src/shared/clean.js";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { bench } from "../unit/server/banc.mjs";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { pictureId } = globalThis.I42_CLEAN;
const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const BARRE = { name: "Customize this page", exact: true };
const GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const GIF2 = "data:image/gif;base64,R0lGODlhAQABAIABAP///wAAACwAAAAAAQABAAACAkQBADs=";
const [ID, ID2] = [await pictureId(GIF), await pictureId(GIF2)];

const fond = (page, ou) => page.locator(ou).first().evaluate((n) => getComputedStyle(n).backgroundImage);
const banniere = (page) => fond(page, ".profile-item > .profile-banner");
const photo = (page) => fond(page, ".profile-on-users .user-image");
const posee = (page, lire) => jusqua(async () => /blob:/.test(await lire(page)), "l'image est posée");
const finir = (page, nom = "Done") => page.getByRole("toolbar", BARRE).getByRole("button", { name: nom, exact: true }).click();
async function regler(ouvrir, morceau = "Banner") {
  const page = await ouvrir(MIEN);
  await page.locator(".i42-level").first().waitFor({ state: "attached" });
  await page.getByRole("button", BARRE).click();
  await page.locator('[data-i42-card="banner"] .i42-grip').press("Enter");
  if (morceau) await page.getByRole("group", { name: "Part of the profile card" }).getByRole("button", { name: morceau, exact: true }).click();
  return page;
}
const donner = (page, genre, buffer, name = "image.png", mimeType = "image/png") => page.locator(`input[data-picture="${genre}"]`).setInputFiles({ name, mimeType, buffer });

essai("bannière : choisie, réduite, enregistrée, et toujours là après un rechargement", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir);
  const origine = await banniere(page);
  await donner(page, "banner", await page.screenshot());
  await posee(page, banniere);
  assert.equal((await stockage.lire("local")).pictureFiles, undefined, "rien n'est enregistré avant Done");
  await finir(page);
  const { deco, pictureFiles } = await jusqua(async () => { const s = await stockage.lire("local"); return s.pictureFiles && s; }, "l'image est enregistrée");
  assert.match(pictureFiles[deco.pictures.banner], /^data:image\/webp;base64,/);
  assert.equal(await pictureId(pictureFiles[deco.pictures.banner]), deco.pictures.banner);
  assert.equal((await stockage.lire("sync")).profileStyle, undefined, "le style du profil n'est pas touché");
  await page.reload();
  await posee(page, banniere);
  // Chez quelqu'un d'autre : jamais la tienne.
  const autre = await ouvrir(SIEN);
  await autre.locator(".i42-skills").waitFor();
  assert.equal(await banniere(autre), origine);
  // Retirée : celle du site revient, et le contenu ne reste pas dans le navigateur.
  await page.getByRole("button", BARRE).click();
  await page.locator('[data-i42-card="banner"] .i42-grip').press("Enter");
  await page.getByRole("group", { name: "Part of the profile card" }).getByRole("button", { name: "Banner", exact: true }).click();
  await page.getByRole("button", { name: "Remove: Banner picture" }).click();
  await jusqua(async () => (await banniere(page)) === origine, "la bannière du site revient");
  await finir(page);
  await jusqua(async () => !Object.keys((await stockage.lire("local")).pictureFiles).length, "le contenu est effacé");
});

essai("photo : sur le profil, Undo puis Cancel remettent celle du site", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir, "Picture");
  const origine = await photo(page);
  await donner(page, "photo", await page.screenshot());
  await posee(page, photo);
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Undo" }).click();
  await jusqua(async () => (await photo(page)) === origine, "Undo rend la photo du site");
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Redo" }).click();
  await posee(page, photo);
  await finir(page, "Cancel");
  await jusqua(async () => (await photo(page)) === origine, "Cancel aussi");
  assert.equal((await stockage.lire("local")).pictureFiles, undefined);
});

essai("un GIF reste animé, un fichier qui n'est pas une image est refusé", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir);
  await donner(page, "banner", Buffer.from("<svg onload=alert(1)>"), "faux.png");
  await page.getByRole("alert").getByText("cannot be used").waitFor();
  await donner(page, "banner", Buffer.from(GIF.split(",")[1], "base64"), "a.gif", "image/gif");
  await posee(page, banniere);
  await finir(page);
  await jusqua(async () => (await stockage.lire("local")).pictureFiles?.[ID] === GIF, "le GIF est gardé tel quel");
});

essai("une bannière choisie remplace un dessin et un fond uni, d'un seul Undo", { sync: { fx: { cover: "cretes" }, "board-profile": [{ id: "banner", x: 0, y: 0, w: 24, h: 28, o: { photo: "plain" } }] } }, async ({ ouvrir }) => {
  const page = await regler(ouvrir);
  await donner(page, "banner", await page.screenshot());
  await posee(page, banniere);
  assert.equal(await page.locator(".i42-cover").count(), 0);
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Undo" }).click();
  await page.locator(".i42-cover").waitFor({ state: "attached" });
  assert.equal(await page.locator('[data-i42-photo="plain"]').count(), 1);
});

const deco = { pictures: { banner: ID, photo: ID2 } };
essai("accueil : la bannière et la barre du haut portent tes images", { local: { deco, pictureFiles: { [ID]: GIF, [ID2]: GIF2 } }, sync: { "board-home": [{ id: "banner", x: 0, y: 0, w: 24, h: 28, s: "poster" }] } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await posee(page, banniere);
  // Improved Intra 42, à côté, pose la sienne par-dessus : elle laisse la place.
  assert.equal(await page.evaluate(() => { const n = document.createElement("div"); n.className = "improved-intra-banner customized"; document.querySelector(".profile-item > .profile-banner").append(n); return getComputedStyle(n).display; }), "none");
  await jusqua(() => page.locator(".w-banner .v-photo img").evaluate((n) => n.src.startsWith("blob:")).catch(() => false), "la photo est dans la vue");
});

essai("extension coupée : la page redevient celle du site", { local: { deco, pictureFiles: { [ID]: GIF, [ID2]: GIF2 } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(MIEN);
  await posee(page, banniere);
  await posee(page, photo);
  await stockage.regler("sync", { on: false });
  await jusqua(async () => (await page.locator(".i42-pictured").count()) === 0 && !/blob:/.test((await banniere(page)) + (await photo(page))), "plus rien de nous");
});

essai("chez quelqu'un qui partage : ses images, vérifiées, et retour à ton style", { local: { deco, pictureFiles: { [ID]: GIF, [ID2]: GIF2 } } }, async ({ ouvrir, serveur, stockage }) => {
  serveur.partager(AUTRE.login, { ...PARTAGE, more: { pictures: { banner: ID2, photo: ID } } });
  serveur.repondre(`GET /api/profiles/${AUTRE.login}/pictures/${ID2}`, { data: GIF2 });
  serveur.repondre(`GET /api/profiles/${AUTRE.login}/pictures/${ID}`, { data: "data:image/svg+xml;base64,PHN2Zz4=" });
  await stockage.regler("local", { deco: {}, pictureFiles: {} }); // aucune en commun avec les tiennes
  const page = await ouvrir(SIEN);
  await posee(page, banniere);
  assert.doesNotMatch(await photo(page), /blob:/, "une image qui n'est pas celle annoncée est ignorée");
  await page.getByRole("button", { name: `${AUTRE.login}'s style` }).click();
  await jusqua(async () => !/blob:/.test(await banniere(page)), "ton style : la bannière du site");
});

essai("avec le vrai serveur : envoyées, reprises dans un autre navigateur, publiques avec le profil, puis effacées", async ({ ouvrir, serveur, stockage }) => {
  const b = await bench({ after });
  await b.start();
  const moi = await b.signIn(1, MOI.login);
  serveur.relais = b.port;
  const compte = (more = {}) => ({ account: { token: moi.token, login: MOI.login, at: 0, rev: 0, seen: {}, public: false, ...more } });
  const gardees = async () => (await moi.ask("POST", "/api/sync", { since: 0, changes: {} })).body.pictures;
  await stockage.regler("local", { deco, pictureFiles: { [ID]: GIF, [ID2]: GIF2 }, ...compte() });
  const page = await ouvrir(MIEN);
  await jusqua(async () => Object.keys(await gardees()).length === 2, "les deux images sont sur le compte");
  assert.deepEqual(await gardees(), { banner: ID, photo: ID2 });
  // Un navigateur neuf : ni réglages ni contenu.
  await stockage.regler("local", { deco: {}, pictureFiles: {}, ...compte({ seen: { deco: "{}" } }) });
  await page.goto(MIEN);
  await posee(page, banniere);
  await posee(page, photo);
  assert.deepEqual((await stockage.lire("local")).pictureFiles, { [ID]: GIF, [ID2]: GIF2 });
  // Partagé : le profil les annonce, et n'importe qui peut les lire.
  assert.equal((await b.call("GET", `/api/profiles/${MOI.login}/pictures/${ID}`)).status, 404);
  assert.deepEqual(await stockage.demander({ i42: "share", on: true }), { value: null });
  assert.deepEqual((await b.call("GET", `/api/profiles/${MOI.login}/pictures/${ID}`)).body, { data: GIF });
  // Retirées ici : effacées du compte.
  await stockage.regler("local", { deco: {}, pictureFiles: {} });
  await jusqua(async () => !Object.keys(await gardees()).length, "plus rien sur le compte");
});
