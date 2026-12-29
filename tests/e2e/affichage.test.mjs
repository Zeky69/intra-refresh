// Thème et styles : posés avant le premier affichage, changés à chaud, sans débordement.
import assert from "node:assert/strict";
import { AUTRE } from "../fixtures/monde.mjs";
import { ETROIT, LARGE, META, PROFIL, PROJETS, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const fond = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

// Note l'aspect de la page à chaque image montrée, dès la première.
async function images(page, adresse) {
  await page.addInitScript(() => {
    const vues = (window.vues = []);
    const noter = () => {
      if (document.body) {
        const { classList, dataset } = document.documentElement;
        const vue = [classList.contains("i42") ? "extension" : "site", classList.contains("i42-light") ? "clair" : "sombre", dataset.i42Look ?? "origine", getComputedStyle(document.body).backgroundColor].join(", ");
        if (vues.at(-1) !== vue) vues.push(vue);
      }
    };
    // Juste après chaque image : avant la première, le navigateur attend les feuilles du style (core/sheets.js) et ne montre rien.
    const apres = new MessageChannel();
    apres.port1.onmessage = noter;
    const suivre = () => { apres.port2.postMessage(0); requestAnimationFrame(suivre); };
    requestAnimationFrame(suivre);
  });
  await page.goto(adresse);
  await page.waitForTimeout(500);
  return page.evaluate(() => window.vues);
}

essai("premier affichage : sombre tout de suite, sans éclair blanc", async ({ ouvrir }) => {
  const vues = await images(await ouvrir(), PROFIL);
  assert.equal(vues.length, 1, `la page a changé d'aspect : ${vues.join(" puis ")}`);
  assert.match(vues[0], /^extension, sombre, origine/);
});

for (const [nom, sync, attendu] of [["thème clair", { theme: "light" }, /^extension, clair, origine/], ["style Suisse", { look: "suisse" }, /^extension, clair, suisse/]]) {
  essai(`visite suivante avec le ${nom} : bon dès la première image`, { sync }, async ({ ouvrir }) => {
    const avant = await ouvrir(PROFIL);
    await avant.waitForTimeout(300);
    await avant.close();
    const vues = await images(await ouvrir(), PROFIL);
    assert.equal(vues.length, 1, `la page a changé d'aspect : ${vues.join(" puis ")}`);
    assert.match(vues[0], attendu);
  });
}

essai("réglages changés à chaud : la page suit sans être rechargée", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-skills").waitFor();
  await page.evaluate(() => { window.jamaisRechargee = true; });
  const sombre = await fond(page);
  await stockage.regler("sync", { theme: "light" });
  await jusqua(async () => (await fond(page)) !== sombre, "le fond devient clair");
  await stockage.regler("sync", { accent: "#d1579b", radius: 3 });
  await jusqua(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--i-radius").trim() === "3px"), "les arrondis changent");
  await stockage.regler("sync", { calendar: false });
  await page.locator(".i42-logtime").waitFor({ state: "hidden" });
  await stockage.regler("sync", { track: false });
  await page.locator(".i42-track").waitFor({ state: "detached" });
  await stockage.regler("sync", { friendsCard: false });
  await page.locator(".i42-friends").waitFor({ state: "detached" });
  await stockage.regler("sync", { on: false });
  await page.locator("#user-locations").waitFor(); // le calendrier du site est de retour
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("i42")), false);
  await stockage.regler("sync", { on: true, calendar: true, track: true, friendsCard: true });
  for (const carte of [".i42-logtime", ".i42-track", ".i42-friends"]) await page.locator(carte).waitFor();
  assert.ok(await page.evaluate(() => window.jamaisRechargee));
});

// Une page de chaque sorte reste ouverte ; on passe d'un style à l'autre.
const VUES = [["accueil", PROFIL], ["profil", `${PROFIL}/users/${AUTRE.login}`], ["clusters", `${META}/clusters`], ["liste des projets", `${PROJETS}/#projects`], ["Holy Graph", `${PROJETS}/projects/graph`]];
for (const taille of [LARGE, ETROIT]) {
  essai(`tous les styles à ${taille.width} px : aucune erreur, rien ne dépasse`, { sync: { seeOthers: false, friends: ["abruine", "vtalus"] } }, async ({ ouvrir, stockage, popup }) => {
    const reglages = await ouvrir(popup);
    await reglages.locator("[data-look]").nth(17).waitFor({ state: "attached" });
    const styles = await reglages.locator("[data-look]").evaluateAll((boutons) => boutons.map((bouton) => bouton.dataset.look));
    await reglages.close();
    assert.ok(styles.length >= 18, `${styles.length} styles`);
    const pages = await Promise.all(VUES.map(async ([nom, adresse]) => [nom, await ouvrir(adresse, { taille })]));
    await pages[4][1].locator(".i42-node").first().waitFor();
    const apparences = new Map();
    const soucis = [];
    for (const look of styles) {
      await stockage.regler("sync", { look });
      for (const [nom, page] of pages) {
        await jusqua(() => page.evaluate((voulu) => (document.documentElement.dataset.i42Look ?? "") === voulu, look), `le style « ${look} » arrive sur ${nom}`);
        const trop = await debord(page);
        if (trop > 0) soucis.push(`${look || "origine"}, ${nom} : ${trop} px`);
      }
      const apparence = await pages[0][1].evaluate(() => {
        const vue = (selecteur) => { const { background, borderRadius, boxShadow, border, font, clipPath, maskImage } = getComputedStyle(document.querySelector(selecteur)); return [background, borderRadius, boxShadow, border, font, clipPath, maskImage]; };
        return ["body", ".i42-track", ".i42-title", ".i42-step i", ".i42-friends", ".boxed"].map(vue).join();
      });
      if (apparences.has(apparence)) soucis.push(`${look || "origine"} ressemble à ${apparences.get(apparence) || "origine"}`);
      apparences.set(apparence, look);
    }
    assert.deepEqual(soucis, []);
  });
}
