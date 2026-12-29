// Mode « Customize » : déplacer, ajouter, annuler, enregistrer.
import assert from "node:assert/strict";
import { ETROIT, PROFIL, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const ENTRER = { name: /^Customize your/ };

// Toutes les données sont arrivées : la page ne bougera plus d'elle-même.
async function accueil(ouvrir) {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-skills").waitFor();
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  await page.waitForTimeout(200);
  return page;
}
const entrer = async (page) => { await page.getByRole("button", ENTRER).click(); await page.getByRole("toolbar", ENTRER).waitFor(); };
const bouton = (page, name) => page.getByRole("toolbar", ENTRER).getByRole("button", { name, exact: true });
const cartes = (page) => page.locator("[data-i42-card]").evaluateAll((liste) => Object.fromEntries(liste.map((carte) => { const b = carte.getBoundingClientRect(); return [carte.dataset.i42Card, [b.x, b.y + scrollY, b.width, b.height].map(Math.round)]; })));
// Place des blocs de la page, cartes ou non : pour comparer avec la vue par défaut.
const blocs = (page) => page.locator("[data-i42-block], .i42-track, .i42-friends, .profile-banner").evaluateAll((liste) => liste.map((bloc) => { const b = bloc.getBoundingClientRect(); return [b.x, b.y + scrollY, b.width, b.height].map(Math.round); }));

// Échange les deux cartes à la souris, par leur poignée.
async function poser(page, id, sur) {
  const poignee = page.locator(`[data-i42-card="${id}"] .i42-grip`);
  await poignee.scrollIntoViewIfNeeded();
  const [de, vers] = [await poignee.boundingBox(), await page.locator(`[data-i42-card="${sur}"]`).boundingBox()];
  await page.mouse.move(de.x + 20, de.y + de.height / 2);
  await page.mouse.down();
  await page.mouse.move(vers.x + vers.width / 2, vers.y + vers.height / 2, { steps: 12 });
  await page.waitForTimeout(100);
  await page.mouse.up();
}

essai("Cancel : la page revient exactement comme avant", async ({ ouvrir, stockage }) => {
  const page = await accueil(ouvrir);
  const avant = await blocs(page);
  await entrer(page);
  const depart = await cartes(page);
  await poser(page, "evals", "agenda");
  await jusqua(async () => (await cartes(page)).evals[0] !== depart.evals[0], "la carte a changé de place");
  await bouton(page, "Cancel").click();
  await page.getByRole("toolbar", ENTRER).waitFor({ state: "detached" });
  assert.deepEqual(await blocs(page), avant);
  assert.equal((await stockage.lire("sync"))["board-home"], undefined, "rien n'est enregistré");
});

essai("Done sans rien toucher : la vue par défaut n'est pas remplacée", async ({ ouvrir, stockage }) => {
  const page = await accueil(ouvrir);
  await entrer(page);
  await bouton(page, "Done").click();
  assert.equal((await stockage.lire("sync"))["board-home"], undefined);
});

const FRISE = [{ id: "milestone", x: 0, y: 0, w: 24, h: 20, s: "classic" }, { id: "logtime", x: 0, y: 20, w: 24, h: 30, s: "classic" }];
essai("milestones : la carte garde sa taille pendant Customize et après Done", { sync: { "board-home": FRISE } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  await page.waitForTimeout(200);
  const avant = await cartes(page);
  await entrer(page);
  await page.locator('[data-i42-card="milestone"] .i42-grip').click();
  await page.locator(".i42-panel").getByRole("button", { name: "Place", exact: true }).click();
  await page.waitForTimeout(200);
  assert.deepEqual(await cartes(page), avant, "choisir la carte ne la fait pas grandir");
  await page.getByRole("button", { name: "Taller", exact: true }).click();
  await jusqua(async () => (await cartes(page)).milestone[3] === avant.milestone[3] + 20, "deux rangées de plus, pas davantage");
  const voulu = await cartes(page);
  await bouton(page, "Done").click();
  await page.waitForTimeout(200);
  assert.deepEqual(await cartes(page), voulu, "valider ne change rien");
});

essai("déplacer puis Done : la disposition est là après un rechargement", async ({ ouvrir, stockage }) => {
  const page = await accueil(ouvrir);
  await entrer(page);
  const depart = await cartes(page);
  await poser(page, "evals", "agenda");
  await jusqua(async () => (await cartes(page)).evals[0] !== depart.evals[0], "la carte a changé de place");
  await bouton(page, "Done").click();
  const voulu = await cartes(page);
  await jusqua(async () => (await stockage.lire("sync"))["board-home"]?.length, "la disposition est enregistrée");
  await page.reload();
  await page.locator(".i42-skills").waitFor();
  await jusqua(async () => JSON.stringify(await cartes(page)) === JSON.stringify(voulu), "la même disposition revient");
  assert.equal(await debord(page), 0);
});

essai("clavier : les flèches déplacent, Undo défait", async ({ ouvrir }) => {
  const page = await accueil(ouvrir);
  await entrer(page);
  const depart = await cartes(page);
  await page.locator('[data-i42-card="projects"] .i42-grip').press("ArrowLeft");
  await jusqua(async () => JSON.stringify(await cartes(page)) !== JSON.stringify(depart), "la carte bouge");
  await bouton(page, "Undo").click();
  await jusqua(async () => JSON.stringify(await cartes(page)) === JSON.stringify(depart), "tout revient en place");
});

essai("ajouter et retirer une carte", async ({ ouvrir }) => {
  const page = await accueil(ouvrir);
  await entrer(page);
  await bouton(page, "Add a card").click();
  await page.getByRole("button", { name: "Add Notes" }).click();
  await page.getByRole("region", { name: "Notes" }).waitFor();
  await bouton(page, "Done").click();
  await page.getByRole("region", { name: "Notes" }).getByRole("textbox").fill("Racheter du fil");
  await page.waitForTimeout(700); // le texte est enregistré après une courte pause
  await page.reload();
  const carte = page.getByRole("region", { name: "Notes" });
  await carte.waitFor();
  assert.equal(await carte.getByRole("textbox").inputValue(), "Racheter du fil");
  await page.locator(".i42-skills").waitFor();
  await entrer(page);
  await carte.getByRole("button", { name: "Remove", exact: true }).click();
  await carte.waitFor({ state: "detached" });
  await bouton(page, "Done").click();
  await page.reload();
  await page.locator(".i42-skills").waitFor();
  assert.equal(await carte.count(), 0);
});

essai("disposition personnalisée sur un écran étroit : une colonne, dans l'ordre", { sync: { "board-home": [{ id: "skills", x: 12, y: 0, w: 12, h: 30 }, { id: "projects", x: 0, y: 0, w: 12, h: 30 }, { id: "clock-t1", x: 0, y: 30, w: 24, h: 14 }] } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL, { taille: ETROIT });
  await page.locator(".i42-skills").waitFor();
  await page.getByRole("region", { name: "Clock" }).waitFor();
  const places = await cartes(page);
  assert.deepEqual(Object.keys(places).sort(), ["clock-t1", "projects", "skills"]);
  assert.deepEqual(Object.entries(places).sort(([, a], [, b]) => a[1] - b[1]).map(([id]) => id), ["projects", "skills", "clock-t1"]);
  assert.equal(new Set(Object.values(places).map(([x]) => x)).size, 1);
  assert.equal(await debord(page), 0);
});
