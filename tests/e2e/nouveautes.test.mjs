// Recherche rapide, objectif de logtime, style à partager, sauvegarde dans un fichier, signalement.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PROFIL, adresseDemandee, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const RACCOURCI = process.platform === "darwin" ? "Meta+k" : "Control+k";
const boite = (page) => page.getByRole("dialog", { name: "Quick search" });
const carte = (id, x, y, w, h, o) => ({ id, x, y, w, h, ...(o ? { o } : {}) });

essai("recherche rapide : s'ouvre au clavier, trouve un projet, y va", async ({ ouvrir }) => {
  await ouvrir("https://projects.intra.42.fr/projects/list"); // la liste des projets est retenue ici
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  await page.keyboard.press(RACCOURCI);
  await boite(page).waitFor();
  await page.keyboard.type("clusters");
  await jusqua(async () => (await boite(page).getByRole("option").count()) > 0, "un résultat apparaît");
  assert.match(await texte(boite(page).getByRole("option", { selected: true })), /cluster/i);
  await page.keyboard.press("Enter");
  await page.waitForURL("https://meta.intra.42.fr/clusters");
});

essai("recherche rapide : Échap ferme, et l'interrupteur du popup la coupe", async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  await page.keyboard.press(RACCOURCI);
  await boite(page).waitFor();
  await page.keyboard.press("Escape");
  await boite(page).waitFor({ state: "detached" });
  const fenetre = await ouvrir(popup);
  await fenetre.locator("#tab-settings").click();
  await fenetre.locator("#palette").uncheck();
  await jusqua(async () => (await stockage.lire("sync")).palette === false, "le réglage est enregistré");
  await page.bringToFront();
  await page.keyboard.press(RACCOURCI);
  await page.waitForTimeout(300);
  assert.equal(await boite(page).count(), 0);
});

const AVEC_OBJECTIF = [carte("logtime", 0, 0, 24, 30, { goal: "both" }), carte("goal-essai", 0, 30, 12, 20)];
essai("objectif de logtime : à côté du calendrier et dans sa carte", { sync: { "board-home": AVEC_OBJECTIF } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const cote = page.locator(".i42-goal-side");
  await jusqua(async () => (await cote.count()) && /This week.*This month/.test(await texte(cote)), "la semaine et le mois sont affichés");
  assert.match(await texte(cote), /a day|reached|done|left|today/i);
  await jusqua(async () => /This week/.test(await texte(page.locator('[data-i42-card="goal-essai"]'))), "la carte est remplie");
});
essai("objectif de logtime : on choisit ses jours de venue", { sync: { "board-home": [carte("goal-essai", 0, 0, 12, 20, { days: "work" })] } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.getByRole("button", { name: /^Customize your/ }).click();
  await page.locator('[data-i42-card="goal-essai"] .i42-grip').click();
  await page.locator(".i42-panel").getByRole("button", { name: "View", exact: true }).click();
  const jours = page.getByRole("group", { name: "Days you come" });
  const choisis = () => jours.locator('[aria-pressed="true"]').allInnerTexts();
  assert.deepEqual(await choisis(), ["Mon", "Tue", "Wed", "Thu", "Fri"], "l'ancien réglage est relu");
  for (const jour of ["Wednesday", "Thursday", "Friday", "Tuesday", "Monday"]) await jours.getByRole("button", { name: jour }).click();
  assert.deepEqual(await choisis(), ["Mon"], "il reste toujours un jour");
  await jours.getByRole("button", { name: "Tuesday" }).click();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const garde = await jusqua(async () => (await stockage.lire("sync"))["board-home"]?.[0].o, "le choix est enregistré");
  assert.deepEqual(garde.days, [0, 1]);
});
essai("objectif de logtime : rien ne s'ajoute tant qu'on ne l'allume pas", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  assert.equal(await page.locator(".i42-goal-side").count(), 0);
});

// Le lien que le bouton du popup met dans le presse-papiers.
async function lienDe(page) {
  await page.evaluate(() => { navigator.clipboard.writeText = async (lien) => { window.lien = lien; }; });
  await page.locator("#tab-account").click();
  await page.locator("#give-link").click();
  return jusqua(() => page.evaluate(() => window.lien), "le lien est copié");
}
const PRIVE = [carte("banner", 0, 0, 24, 27), carte("notes-moi", 0, 27, 12, 20, { label: "Mot intime" })];

essai("style partagé : rien ne change avant le clic, puis on peut revenir au sien", { sync: { look: "papier", "board-home": PRIVE } }, async ({ ouvrir, popup, stockage, serveur }) => {
  const lien = await lienDe(await ouvrir(popup));
  assert.match(lien, /^https:\/\/42intra\.codeky\.fr\/style#/);
  await stockage.regler("sync", { look: "suisse", accent: "#3b82e0" });
  const avant = await stockage.lire("sync");

  const page = await ouvrir(lien);
  await page.getByRole("heading", { name: /./ }).first().waitFor();
  await jusqua(async () => /Paper/.test(await texte(page.locator("#i42-style"))), "le style reçu est présenté");
  assert.deepEqual(await stockage.lire("sync"), avant, "ouvrir le lien ne change rien");
  // La page du site essaie de cliquer à la place de la personne.
  await page.evaluate(() => document.querySelectorAll("#i42-style *").forEach((noeud) => noeud.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }))));
  await page.waitForTimeout(600);
  assert.deepEqual(await stockage.lire("sync"), avant, "un clic simulé ne compte pas");

  await page.keyboard.press("Tab"); // la case des cartes
  await page.keyboard.press("Tab"); // « Utiliser ce style »
  await page.keyboard.press("Enter");
  await jusqua(async () => (await stockage.lire("sync")).look === "papier", "le style est porté");
  assert.ok(serveur.demandes.every((demande) => !demande.includes(lien.split("#")[1].slice(0, 16))), "le serveur ne voit pas le style");

  const fenetre = await ouvrir(popup);
  await fenetre.locator("#tab-account").click();
  await fenetre.locator("#give-back").click();
  await jusqua(async () => (await stockage.lire("sync")).look === "suisse", "le style d'avant est revenu");
  assert.equal((await stockage.lire("sync")).accent, "#3b82e0");
});

essai("sauvegarde : un fichier sans jeton, remis tel quel", { sync: { look: "papier", friends: ["ocomete"], "board-home": PRIVE }, local: { boardNotes: { "notes-moi": "du lait" }, account: { token: "jeton-secret", login: "jdupont", at: 1, rev: 0 } } }, async ({ ouvrir, popup, stockage }) => {
  const fenetre = await ouvrir(popup);
  await fenetre.locator("#tab-settings").click();
  await fenetre.locator("#backup > summary").click();
  const [fichier] = await Promise.all([fenetre.waitForEvent("download"), fenetre.locator("#backup-all").click()]);
  const chemin = await fichier.path();
  const contenu = readFileSync(chemin, "utf8");
  assert.doesNotMatch(contenu, /jeton-secret/);
  assert.match(contenu, /du lait/);
  await stockage.regler("sync", { look: "suisse", friends: [], "board-home": [] });
  await stockage.regler("local", { boardNotes: {}, account: null });

  const page = await ouvrir(`${popup}?importer`);
  await page.locator("#import-file").setInputFiles({ name: "sauvegarde.json", mimeType: "application/json", buffer: Buffer.from(contenu) });
  await page.locator("#import-found table").waitFor();
  assert.equal((await stockage.lire("sync")).look, "suisse", "rien n'est remplacé sans confirmation");
  await page.locator("#import-found button.main").click();
  await page.locator("#import-found button.main").waitFor({ state: "detached" }); // « Remplacé » : tout est écrit, notes comprises
  assert.equal((await stockage.lire("sync")).look, "papier", "les réglages sont revenus");
  const { friends, "board-home": accueil } = await stockage.lire("sync");
  assert.deepEqual(friends, ["ocomete"]);
  assert.equal(accueil.find(({ id }) => id === "notes-moi").o.label, "Mot intime");
  assert.deepEqual((await stockage.lire("local")).boardNotes, { "notes-moi": "du lait" });
});
essai("fichier abîmé : un message, et rien ne change", { sync: { look: "suisse" } }, async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(`${popup}?importer`);
  await page.locator("#import-file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{pas du json") });
  await jusqua(async () => (await texte(page.locator("#import-status"))).length > 0, "un message est affiché");
  assert.equal((await stockage.lire("sync")).look, "suisse");
});

const PANNE = [{ message: "TypeError: x at https://profile.intra.42.fr/users/ocomete", file: "src/graph/draw.js:12", version: "2.9.0", page: "home", at: 1 }];
essai("signaler un problème : montré avant, prérempli sur GitHub, sans aucun login", { sync: { friends: ["ocomete"] }, local: { errors: PANNE } }, async ({ ouvrir, popup, contexte }) => {
  const page = await ouvrir(popup);
  await page.locator("#tab-settings").click();
  await page.locator("#report > summary").click();
  await jusqua(async () => /Chrom/.test(await texte(page.locator("#report-sent"))), "le contenu est montré");
  assert.doesNotMatch(await texte(page.locator("#report-sent")), /ocomete/);
  const [onglet] = await Promise.all([contexte.waitForEvent("page"), page.locator("#report-go").click()]);
  const adresse = decodeURIComponent(await adresseDemandee(onglet, /github\.com/, "la page de GitHub est demandée"));
  assert.match(adresse, /^https:\/\/github\.com\/Zeky69\/intra-refresh\/issues\/new\?/);
  assert.doesNotMatch(adresse, /ocomete/);
});
