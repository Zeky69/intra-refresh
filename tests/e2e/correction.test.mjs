// Page de correction : le récapitulatif avant l'envoi.
import assert from "node:assert/strict";
import { ETROIT, PROJETS, debord, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const CORRECTION = `${PROJETS}/scale_teams/42/edit`;
const recap = (page) => page.locator(".i42-recap");
const compte = (page) => page.locator(".i42-recap-head b").allInnerTexts();
const attendre = (page, attendu) => page.waitForFunction((t) => [...document.querySelectorAll(".i42-recap-head b")].map((n) => n.textContent).join() === t, attendu.join());

essai("récapitulatif : tout ce qui est resté à No, le bonus à part, juste avant le bouton", async ({ ouvrir }) => {
  const page = await ouvrir(CORRECTION);
  await recap(page).waitFor();
  assert.deepEqual(await compte(page), ["0 / 4", "0 / 2"]);
  assert.equal(await recap(page).evaluate((node) => node.nextElementSibling.className), "scale-final-submit");
  await page.locator('label[for="r1_true"]').click();
  await page.locator('label[for="r5_true"]').click();
  await attendre(page, ["1 / 4", "1 / 2"]);
  await page.evaluate(() => window.glisser("r4", 3)); // comme le curseur du site : aucun évènement
  await attendre(page, ["2 / 4", "1 / 2"]);
  assert.equal(await recap(page).getByText("Repository").count(), 0);
  assert.equal(await debord(page), 0);
});

essai("récapitulatif : un No choisi se distingue d'un oubli, et un clic y mène sans rien changer", async ({ ouvrir }) => {
  const page = await ouvrir(CORRECTION);
  await page.locator('label[for="r2_false"]').click(); // déjà coché : c'est quand même un choix
  const ligne = (nom) => recap(page).getByRole("button", { name: nom });
  await page.waitForFunction(() => document.querySelectorAll(".i42-recap li button.left").length === 3);
  assert.match(await texte(ligne("README check")), /No$/);
  assert.doesNotMatch(await texte(ligne("README check")), /left/);
  assert.match(await texte(ligne("It flies")), /left on No/);
  assert.match(await texte(ligne("Code quality")), /slider at 0/);
  const avant = await page.locator("form input").evaluateAll((liste) => liste.map((c) => [c.value, c.checked]));
  await ligne("It flies").click();
  await page.locator(".scale-question-answers.i42-recap-here #r3_true").waitFor({ state: "attached" });
  await page.waitForTimeout(100);
  const haut = await page.getByRole("heading", { name: "It flies" }).evaluate((node) => node.getBoundingClientRect().top);
  assert.ok(haut > 0 && haut < 900, "la question est à l'écran");
  assert.deepEqual(await page.locator("form input").evaluateAll((liste) => liste.map((c) => [c.value, c.checked])), avant, "aucune réponse n'a bougé");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.envoi), undefined, "rien n'est envoyé");
});

essai("récapitulatif : tout est bon, et le formulaire du site part comme avant", async ({ ouvrir }) => {
  const page = await ouvrir(CORRECTION, { taille: ETROIT });
  await recap(page).waitFor();
  for (const n of [1, 2, 3, 5]) await page.locator(`label[for="r${n}_true"]`).click();
  await page.evaluate(() => { window.glisser("r4", 5); window.glisser("r6", 1); });
  await attendre(page, ["4 / 4", "2 / 2"]);
  assert.equal(await recap(page).getByText("Nothing left out.").count(), 2);
  assert.equal(await debord(page), 0);
  await page.getByRole("button", { name: "Finish evaluation" }).click();
  assert.equal(await page.evaluate(() => document.documentElement.dataset.envoi), "1");
});

essai("récapitulatif : questions retirées par un drapeau, ou extension coupée, il disparaît", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(CORRECTION);
  await recap(page).waitFor();
  await page.evaluate(() => { document.querySelector(".scale-section-answers").classList.add("hidden"); document.body.append(document.createElement("i")); });
  await recap(page).waitFor({ state: "detached" });
  await page.evaluate(() => { document.querySelector(".scale-section-answers").classList.remove("hidden"); document.body.append(document.createElement("i")); });
  await recap(page).waitFor();
  await stockage.regler("sync", { on: false });
  await recap(page).waitFor({ state: "detached" });
});
