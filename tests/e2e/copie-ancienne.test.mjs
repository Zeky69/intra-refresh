// Une copie récente et une plus ancienne, qui ne sait pas encore laisser la place : quand même un seul Holy Graph.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { PROJETS, navigateur } from "./lib/index.mjs";

const { essai } = navigateur({ seconde: (dossier) => writeFileSync(join(dossier, "src/core/alone.js"), "") });

essai("un seul Holy Graph, quel que soit l'ordre d'arrivée", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROJETS}/projects/graph`);
  await page.locator(".i42-graph svg a").first().waitFor();
  await page.waitForTimeout(700);
  assert.equal(await page.locator(".i42-graph").count(), 1);
});
