// Une donnée de l'intra change de forme ou n'arrive pas : la vue d'origine reste, sans erreur.
import assert from "node:assert/strict";
import { META, PROFIL, PROJETS, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();

essai("compétences illisibles : le radar d'origine reste", async ({ ouvrir, intra }) => {
  intra.casser("/skills");
  const page = await ouvrir(PROFIL);
  await jusqua(() => intra.combien("/skills"), "les compétences sont demandées");
  await page.waitForTimeout(300);
  assert.ok(await page.locator("#skill-chart svg").isVisible());
  assert.equal(await page.locator(".i42-skills").count(), 0);
});

essai("logtime illisible : le calendrier d'origine reste", async ({ ouvrir, intra }) => {
  intra.casser("locations_stats");
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor({ state: "detached" });
  await page.locator("#user-locations svg").waitFor();
});

essai("niveau écrit autrement : la barre d'origine reste", { intra: { niveau: "rang inconnu" } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor();
  assert.equal(await page.locator(".i42-level").count(), 0);
  assert.ok(await page.locator(".on-progress", { hasText: "rang inconnu" }).isVisible());
});

essai("liste des clusters en panne : les amis restent affichés, sans fausse absence", { sync: { friends: ["abruine"] } }, async ({ ouvrir, intra }) => {
  intra.repondre("/clusters.json", { status: 500 });
  const page = await ouvrir(PROFIL);
  await page.getByText("Status unknown").waitFor();
  assert.match(await texte(page.locator(".i42-friends")), /abruine/);
});

essai("données des projets illisibles : la liste le dit, le Holy Graph d'origine reste", async ({ ouvrir, intra }) => {
  intra.casser("/project_data.json");
  const liste = await ouvrir(`${PROJETS}/#projects`);
  await liste.getByText("Couldn't load the projects").waitFor();
  const graphe = await ouvrir(`${PROJETS}/projects/graph`);
  await jusqua(async () => (await graphe.locator("canvas#view").isVisible()) && !(await graphe.locator(".i42-graph").count()), "le graphe d'origine est affiché");
});

essai("statistiques d'un projet illisibles : les graphiques d'origine restent", async ({ ouvrir, intra }) => {
  intra.casser("/stats.json");
  const page = await ouvrir(`${PROJETS}/projects/fx-glass-kite`);
  await jusqua(() => intra.combien("/stats.json"), "les statistiques sont demandées");
  await page.locator("#project-chart-origine svg").waitFor();
  await page.locator(".i42-stats").waitFor({ state: "detached" });
});

essai("plan d'un étage en panne : l'autre étage reste utilisable", async ({ ouvrir, intra }) => {
  intra.repondre("z1.svg", { status: 500 });
  const page = await ouvrir(`${META}/clusters`);
  await page.getByText("This map could not be loaded.").waitFor();
  await page.getByRole("tab", { name: /z2/ }).click();
  await page.getByText("1 connected").first().waitFor();
});

essai("serveur 42intra injoignable : le profil des autres s'ouvre normalement", async ({ ouvrir, serveur }) => {
  serveur.enPanne = true;
  const page = await ouvrir(`${PROFIL}/users/ocomete`);
  await page.locator(".i42-skills").waitFor();
  assert.ok(serveur.demandes.includes("GET /api/profiles"));
});
