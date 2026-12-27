// Liste des projets et Holy Graph.
import assert from "node:assert/strict";
import { projets } from "../fixtures/monde.mjs";
import { PROJETS, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const LISTE = `${PROJETS}/#projects`;
const GRAPHE = `${PROJETS}/projects/graph`;
const noms = (page) => page.locator(".i42-p-name > a").allInnerTexts();
const noeud = (page, nom) => page.locator(".i42-graph").getByRole("link", { name: new RegExp(`^${nom},`), includeHidden: true });

essai("liste : tous les projets, rangés par état", async ({ ouvrir, intra }) => {
  const page = await ouvrir(LISTE);
  await page.getByRole("link", { name: "Paper Boat" }).waitFor();
  assert.deepEqual((await noms(page)).sort(), projets().map((p) => p.name).sort());
  assert.equal((await noms(page))[0], "Pebble Sort");
  assert.match(await texte(page.locator(".i42-p").first()), /Evaluation needed/, "l'état de l'équipe vient de l'accueil des projets");
  assert.equal(intra.combien("/project_data.json"), 1);
  assert.equal(await debord(page), 0);
});

essai("liste : chercher sans accent, filtrer, trier", async ({ ouvrir }) => {
  const page = await ouvrir(LISTE);
  const cherche = page.getByRole("searchbox", { name: "Find a project" });
  await page.getByRole("link", { name: "Paper Boat" }).waitFor();
  await cherche.fill("ete foret");
  assert.deepEqual(await noms(page), ["Été en Forêt"]);
  await cherche.fill("zzz");
  await page.getByText("No project matches your search.").waitFor();
  await cherche.press("Escape");
  const etats = page.getByRole("group", { name: "Status" });
  await etats.getByRole("button", { name: /^Done/ }).click();
  assert.deepEqual(await noms(page), ["Echo Hall", "Paper Boat", "River Reader"]);
  await page.getByRole("combobox", { name: "Sort by" }).selectOption("mark");
  assert.deepEqual(await noms(page), ["Paper Boat", "Echo Hall", "River Reader"]);
});

essai("liste : changer de cursus, et retrouver ses choix en revenant", async ({ ouvrir, intra }) => {
  const page = await ouvrir(LISTE);
  await page.getByRole("button", { name: "C Piscine" }).click();
  await page.getByRole("link", { name: "Sand Castle" }).waitFor();
  assert.equal((await noms(page)).length, 2);
  intra.repondre("/project_data.json", { status: 500 });
  await page.reload();
  await page.getByText("This is the last saved list.").waitFor();
  assert.equal((await noms(page)).length, 2, "la dernière liste connue reste lisible");
});

essai("l'ancienne adresse de la liste mène à la nouvelle", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROJETS}/projects/list`);
  await page.getByRole("link", { name: "Paper Boat" }).waitFor();
  assert.equal(page.url(), LISTE);
});

// Projets que seul un des deux tronc communs place sur ses anneaux.
const NOUVEAU = "Moth Swarm";
const ANCIEN = "Dinner Table";
for (const [nom, cursus, montre, cache] of [["nouveau", "42next", NOUVEAU, ANCIEN], ["ancien", "default", ANCIEN, NOUVEAU]]) {
  essai(`Holy Graph, ${nom} cursus : ses projets, pas ceux de l'autre`, { intra: { cursus } }, async ({ ouvrir }) => {
    const page = await ouvrir(GRAPHE);
    await noeud(page, "Paper Boat").waitFor();
    assert.equal(await noeud(page, montre).count(), 1, montre);
    assert.equal(await noeud(page, cache).count(), 0, cache);
    assert.equal(await page.getByRole("combobox", { name: "Common core version" }).inputValue(), cursus);
    assert.equal(await page.locator("canvas#view").isVisible(), false);
    assert.equal(await debord(page), 0);
  });
}

essai("Holy Graph : passer d'une version à l'autre, chercher, ouvrir la bulle", async ({ ouvrir }) => {
  const page = await ouvrir(GRAPHE);
  await noeud(page, NOUVEAU).waitFor();
  await page.getByRole("combobox", { name: "Common core version" }).selectOption("default");
  await noeud(page, ANCIEN).waitFor();
  await noeud(page, "Paper Boat").hover();
  await jusqua(async () => /Paper Boat.*Done.*112/.test(await texte(page.locator(".i42-graph-card"))), "la bulle montre l'état et la note");
  await page.getByRole("searchbox", { name: "Find a project" }).fill("glass");
  await page.getByText(/^1 project/).waitFor();
});

essai("Holy Graph : un réglage est gardé après un rechargement", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(GRAPHE);
  await noeud(page, "Paper Boat").waitFor();
  await page.getByRole("button", { name: "Customize graph" }).click();
  await page.getByRole("group", { name: "Project names" }).getByRole("button", { name: "Outside" }).click();
  await jusqua(async () => (await stockage.lire("sync")).holy?.names === "out", "le réglage est enregistré");
  await page.reload();
  await page.locator(".i42-names-out").waitFor();
});

essai("Holy Graph : un zoom en cours quand une autre copie pose son graphe ne provoque pas d'erreur", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROJETS}/projects/graph`);
  await page.locator(".i42-graph svg a").first().waitFor();
  await page.evaluate(async () => {
    const cadre = document.querySelector(".i42-graph .i42-frame");
    document.body.append(Object.assign(document.createElement("section"), { className: "i42-graph", id: "autre" }));
    await Promise.resolve(); // notre graphe va se retirer à la prochaine image, puis le zoom sera dessiné
    cadre.dispatchEvent(new WheelEvent("wheel", { deltaY: -120, bubbles: true, cancelable: true, clientX: 400, clientY: 400 }));
  });
  await jusqua(() => page.evaluate(() => document.querySelectorAll(".i42-graph").length === 1), "le nôtre s'est retiré");
  await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
});
