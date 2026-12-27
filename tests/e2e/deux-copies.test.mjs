// Deux copies de l'extension installées ensemble (celle du .zip et celle du Store) : une seule s'occupe de la page.
import assert from "node:assert/strict";
import { PROFIL, PROJETS, navigateur } from "./lib/index.mjs";

const { essai } = navigateur({ seconde: () => {} });

essai("un seul Holy Graph", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROJETS}/projects/graph`);
  await page.locator(".i42-graph svg a").first().waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".i42-graph").count(), 1);
});

essai("l'accueil n'a rien en double", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  await page.waitForTimeout(500);
  for (const choix of [".i42-track", ".i42-customize", ".i42-skills"]) assert.equal(await page.locator(choix).count(), 1, choix);
});
