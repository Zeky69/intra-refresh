// Recherche rapide : les personnes proposées pendant la frappe, comme dans la barre du haut du site.
import assert from "node:assert/strict";
import { ETROIT, META, PROFIL, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const RACCOURCI = process.platform === "darwin" ? "Meta+k" : "Control+k";
const boite = (page) => page.getByRole("dialog", { name: "Quick search" });
const gens = (page) => boite(page).getByRole("group", { name: "People" }).getByRole("option");
const choisie = (page) => texte(boite(page).getByRole("option", { selected: true }));
const recherches = (intra) => intra.demandes.filter((demande) => demande.includes("/searches/search.json"));

async function chercher(page, mots) {
  await page.keyboard.press(RACCOURCI);
  await boite(page).waitFor();
  await boite(page).getByRole("option").first().waitFor();
  await page.keyboard.type(mots);
}
// Le site répond quand le test le dit.
async function retenir(page) {
  let lacher;
  const feu = new Promise((suite) => { lacher = suite; });
  await page.route(/searches\/search\.json/, async (route) => { await feu; await route.fallback(); });
  return lacher;
}

essai("un bout de login : photo, login et nom, puis Entrée ouvre le profil", async ({ ouvrir, intra }) => {
  const page = await ouvrir(`${META}/clusters`); // un autre sous-domaine que celui de la recherche
  await chercher(page, "mar");
  await gens(page).first().waitFor();
  await jusqua(async () => /Marius Rivage/.test(await texte(gens(page).first())), "le nom arrive après le login");
  assert.deepEqual((await gens(page).allInnerTexts()).map((ligne) => ligne.split("\n")[0]), ["marivage", "mcorail", "tmarelle"]);
  await gens(page).first().locator(".k-mark.photo img").waitFor();
  assert.equal(await gens(page).nth(2).locator(".k-mark.photo").count(), 0, "sans photo, l'icône reste");
  assert.equal(recherches(intra).length, 1, "une demande pour trois lettres");
  assert.match(await choisie(page), /marivage/);
  await page.keyboard.press("Enter");
  await page.waitForURL(`${PROFIL}/users/marivage`);
});

essai("un nom complet avec un accent, puis un clic", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await chercher(page, "Loïs Brisant");
  await jusqua(async () => (await gens(page).count()) === 1, "une seule personne porte ce nom");
  await gens(page).first().click();
  await page.waitForURL(`${PROFIL}/users/lbrisant`);
});

essai("les personnes arrivent sans déplacer le choix", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const lacher = await retenir(page);
  await chercher(page, "mar");
  const site = boite(page).getByRole("option", { name: /on the intra/ });
  await site.waitFor(); // le reste s'affiche sans attendre le site
  while (!/on the intra/.test(await choisie(page))) await page.keyboard.press("ArrowDown");
  const ligne = await site.elementHandle();
  lacher();
  await gens(page).nth(2).waitFor();
  assert.match(await choisie(page), /on the intra/);
  assert.ok(await ligne.evaluate((noeud) => noeud.isConnected), "la ligne n'a pas été refaite");
  await page.keyboard.press("ArrowUp");
  assert.doesNotMatch(await choisie(page), /on the intra/);
});

essai("une ligne trouvée tout de suite reste la première", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const lacher = await retenir(page);
  await chercher(page, "clu");
  assert.match(await choisie(page), /Clusters/);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("mina");
  lacher();
  await jusqua(async () => (await gens(page).count()) === 1, "ton nom te trouve");
  assert.match(await texte(gens(page).first()), /My profile/);
});

essai("un ami n'est proposé qu'une fois, même trouvé par son nom", { sync: { friends: ["abruine"] } }, async ({ ouvrir, intra }) => {
  const page = await ouvrir(PROFIL);
  await chercher(page, "abruine");
  await jusqua(() => recherches(intra).length === 1, "le site est interrogé");
  await page.waitForTimeout(300);
  assert.equal(await boite(page).getByRole("option", { name: /abruine/ }).filter({ hasNotText: "on the intra" }).count(), 1);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("agathe");
  await jusqua(async () => (await gens(page).count()) === 1, "l'ami est trouvé par son nom");
  assert.match(await texte(gens(page).first()), /abruine.*Friend/);
});

for (const [nom, reponse] of [["refuse", { status: 429, contentType: "application/json", body: '{"retry_after":18}' }], ["répond n'importe quoi", { contentType: "text/html", body: "<!doctype html>panne" }], ["est en panne", { status: 500 }]]) {
  essai(`le site ${nom} : la recherche marche comme avant`, async ({ ouvrir, intra }) => {
    intra.repondre("/searches/search.json", reponse);
    const page = await ouvrir(PROFIL);
    await chercher(page, "marivage");
    await jusqua(() => recherches(intra).length === 1, "le site est interrogé");
    await page.waitForTimeout(500);
    assert.equal(await gens(page).count(), 0);
    assert.equal(recherches(intra).length, 1, "il n'est pas harcelé");
    assert.match(await choisie(page), /Open marivage's profile/);
    await page.keyboard.press("Enter");
    await page.waitForURL(`${PROFIL}/users/marivage`);
  });
}

essai("fermée avant la réponse, rien ne part et rien ne reste", async ({ ouvrir, intra }) => {
  const page = await ouvrir(PROFIL);
  await chercher(page, "mar");
  await page.keyboard.press("Escape");
  await boite(page).waitFor({ state: "detached" });
  await page.waitForTimeout(500);
  assert.equal(recherches(intra).length, 0);
});

essai("au téléphone : rien ne dépasse", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL, { taille: ETROIT });
  await chercher(page, "mar");
  await jusqua(async () => /Marine Corail/.test(await texte(boite(page))), "les noms sont là");
  assert.equal(await debord(page), 0);
  assert.ok(await boite(page).evaluate((noeud) => noeud.querySelector(".k-list").scrollWidth <= noeud.querySelector(".k-list").clientWidth));
});
