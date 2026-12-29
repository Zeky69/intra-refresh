// Ton accueil et ton profil sont deux pages : la fenêtre, la barre de « Customize » et la recherche rapide le disent, et mènent à la bonne.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const MON_PROFIL = `${PROFIL}/users/${MOI.login}`;
const compte = (partage) => ({ account: { token: "t", login: MOI.login, at: Date.now(), public: partage } });
const barre = (page) => page.locator(".i42-toolbar");

essai("fenêtre : deux pages, leur plan, et qui les voit", { local: { ...compte(true), "board-home": [{ id: "banner", x: 0, y: 0, w: 24, h: 10 }, { id: "logtime", x: 0, y: 10, w: 24, h: 20 }] } }, async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(popup, { taille: { width: 320, height: 600 } });
  const [accueil, profil] = [page.locator('#customize [data-page="home"]'), page.locator('#customize [data-page="profile"]')];
  await profil.getByText("Others see it", { exact: true }).waitFor();
  await accueil.getByText("Only you see it", { exact: true }).waitFor();
  await jusqua(async () => (await accueil.locator("svg rect").count()) === 2, "le plan est celui de la personne");
  assert.equal(await profil.locator("svg rect").count(), 6, "sans disposition enregistrée : celle de départ");
  await stockage.regler("local", compte(false));
  await profil.getByText("Sharing off: only you see your style", { exact: true }).waitFor();
  await stockage.regler("sync", { plain: { profile: true } });
  await page.reload();
  await profil.getByText("Kept original", { exact: true }).waitFor();
  assert.deepEqual([await accueil.isDisabled(), await profil.isDisabled()], [false, true]);
  assert.match(await page.locator("#apart").innerText(), /follows this style/);
  await stockage.regler("sync", { profileStyle: { look: "suisse" } });
  await page.reload();
  await jusqua(async () => /has its own style/.test(await page.locator("#apart").innerText()), "le profil a son propre style");
});

// Ce que l'onglet reçoit et l'adresse ouverte. reponse : ce que répond la page de l'onglet.
async function clics(ouvrir, popup, reponse, cible) {
  const page = await ouvrir("");
  await page.addInitScript((r) => {
    globalThis.vu = { messages: [], urls: [] };
    chrome.tabs.sendMessage = async (id, message) => { if (!message.customize) return "home"; vu.messages.push(message); if (r === null) throw new Error("personne"); return r; };
    chrome.tabs.create = async ({ url }) => { vu.urls.push(url); };
    window.close = () => { vu.fermee = true; };
  }, reponse);
  await page.goto(popup);
  await page.locator(cible).click();
  await jusqua(() => page.evaluate(() => vu.fermee), "la fenêtre se ferme");
  return page.evaluate(() => vu);
}
essai("fenêtre : chaque choix ouvre sa page", async ({ ouvrir, popup }) => {
  const [ACCUEIL, PROFILE] = ['#customize [data-page="home"]', '#customize [data-page="profile"]'];
  assert.deepEqual((await clics(ouvrir, popup, true, ACCUEIL)).urls, [], "déjà sur la page : rien ne s'ouvre");
  assert.deepEqual((await clics(ouvrir, popup, { path: `/users/${MOI.login}#customize` }, PROFILE)).urls, [`${MON_PROFIL}#customize`]);
  assert.deepEqual((await clics(ouvrir, popup, null, ACCUEIL)).urls, [`${PROFIL}/#customize`]);
  assert.deepEqual((await clics(ouvrir, popup, null, PROFILE)).urls, [`${PROFIL}/#customize-profile`]);
  const style = await clics(ouvrir, popup, null, "#apart-go");
  assert.deepEqual([style.messages, style.urls], [[{ customize: "profile", panel: "looks" }], [`${PROFIL}/#customize-profile-looks`]]);
});

essai("liens : #customize-profile mène au profil, et ouvre son style si demandé", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/#customize-profile-looks`);
  await page.waitForURL(`${MON_PROFIL}**`);
  await page.locator(".i42-where").getByText("Your profile", { exact: true }).waitFor();
  await page.locator(".i42-panel").getByText(/Changes your profile only/).waitFor();
  assert.equal(new URL(page.url()).hash, "");
});

essai("barre : la page, qui la voit, et l'autre page en gardant les changements", { local: compte(true) }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/#customize`);
  const ou = page.locator(".i42-where");
  await ou.getByText("Your home page", { exact: true }).waitFor();
  await ou.getByText("Only you see it", { exact: true }).waitFor();
  assert.equal(await barre(page).getAttribute("aria-label"), "Customize your home page");
  const carte = page.locator('[data-i42-card="logtime"]');
  await carte.scrollIntoViewIfNeeded();
  await carte.hover();
  await carte.locator(".i42-hide").click();
  await jusqua(async () => !(await carte.isVisible()), "la carte est cachée");
  await ou.getByRole("button", { name: "Go to your profile" }).click();
  await page.waitForURL(`${MON_PROFIL}**`);
  await ou.getByText("Your profile", { exact: true }).waitFor();
  await ou.getByText("Others see it", { exact: true }).waitFor();
  const garde = (await stockage.lire("sync"))["board-home"] ?? (await stockage.lire("local"))["board-home"];
  assert.ok(garde?.length && !garde.some(({ id }) => id === "logtime"), "le changement fait à l'accueil est gardé");
  await stockage.regler("local", compte(false));
  await ou.getByText("Sharing is off: only you see your style", { exact: true }).waitFor();
});

essai("barre : pas de passage vers une page gardée d'origine", { sync: { plain: { profile: true } } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/#customize`);
  await page.locator(".i42-where").getByText("Your home page", { exact: true }).waitFor();
  assert.equal(await page.locator(".i42-swap").count(), 0);
});

essai("barre du profil : partage coupé, un bouton le met en route sur place", { local: compte(false) }, async ({ ouvrir, serveur, stockage }) => {
  const page = await ouvrir(`${MON_PROFIL}#customize`);
  const ou = page.locator(".i42-where");
  const montrer = ou.getByRole("button", { name: "Show it to others" });
  await montrer.click(); // le serveur ne répond pas encore à cette adresse
  await ou.getByText("Sharing failed: try again", { exact: true }).waitFor();
  serveur.repondre("PUT /api/profile", { public: true });
  await montrer.click();
  await ou.getByText("Others see it", { exact: true }).waitFor();
  assert.equal(await montrer.isVisible(), false);
  assert.equal((await stockage.lire("local")).account.public, true);
  assert.deepEqual(serveur.corps.map(([route, , connecte]) => [route, connecte]), [["PUT /api/profile", true]]);
});

essai("barre du profil sans compte : elle dit comment montrer son style", async ({ ouvrir }) => {
  const page = await ouvrir(`${MON_PROFIL}#customize`);
  await page.locator(".i42-where").getByText(/sign in from the extension's window/).waitFor();
  assert.equal(await page.locator(".i42-share").isVisible(), false);
});
