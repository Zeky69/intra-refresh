// Historique des points, liste des feedbacks et menu « Transcript ».
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, PROJETS, debord, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const POINTS = `${PROFIL}/users/${MOI.login}/correction_point_historics`;
const FEEDBACKS = `${PROJETS}/users/${MOI.login}/feedbacks`;
const style = (lieu, nom) => lieu.evaluate((node, n) => getComputedStyle(node)[n], nom);

essai("historique des points : la date se lit, gains et dépenses se distinguent, rien ne dépasse", async ({ ouvrir }) => {
  const page = await ouvrir(POINTS);
  const date = page.locator(".changelog-left span").first();
  assert.equal(await style(date, "backgroundColor"), "rgba(0, 0, 0, 0)", "plus d'étiquette blanche sous un texte clair");
  assert.equal(await date.evaluate((node) => getComputedStyle(node, "::after").content), "none");
  const [gain, depense] = [page.locator(".changelog-item code").nth(0), page.locator(".changelog-item code").nth(1)];
  assert.notEqual(await style(gain, "color"), await style(depense, "color"), "même dans une seule journée");
  assert.equal(await style(depense, "color"), await style(page.locator(".changelog-item code").nth(2), "color"), "une dépense a toujours la même couleur");
  const [x1, x2] = [await date.boundingBox(), await gain.boundingBox()].map((b) => b.x);
  assert.ok(x1 < x2, "la date reste à gauche");
  assert.equal(await debord(page), 0);
});

essai("historique des points : sur téléphone, la date est là", async ({ ouvrir }) => {
  const page = await ouvrir(POINTS, { taille: ETROIT });
  await page.getByText("2026-12-24").waitFor(); // le site la cache
  assert.equal(await debord(page), 0);
});

essai("feedbacks : nombre par partie, détail des notes, vrais retours à la ligne, échec en rouge", async ({ ouvrir }) => {
  const page = await ouvrir(FEEDBACKS);
  await page.locator(".i42-fb-count").first().waitFor();
  assert.deepEqual(await page.locator(".i42-fb-count").allInnerTexts(), ["1", "2"]);
  const detail = page.locator(".i42-fb-details");
  assert.equal(await detail.count(), 1);
  assert.match(await texte(detail), /Feedback.*Nice 4\/4.*Rigorous 3\/4/);
  assert.equal(await detail.locator(".low").innerText(), "Rigorous 3/4");
  assert.equal(await page.getByText("It does not build.").innerText(), "It does not build.\nNo error handling.");
  const notes = page.locator(".final-mark .rating");
  assert.notEqual(await style(notes.nth(0), "color"), await style(notes.nth(2), "color"), "91 % et 42 % n'ont pas la même couleur");
  assert.equal(await debord(page), 0);
});

essai("feedbacks : passer la souris sur une ligne ne change pas son fond", async ({ ouvrir }) => {
  const page = await ouvrir(FEEDBACKS);
  const ligne = page.locator(".scaleteam-list-item").nth(1);
  await ligne.hover();
  assert.equal(await ligne.evaluate((node) => node.matches(":hover")), true);
  assert.equal(await style(ligne, "backgroundColor"), "rgba(0, 0, 0, 0)");
});

essai("feedbacks : extension coupée, la page redevient celle du site", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(FEEDBACKS);
  await page.locator(".i42-fb-count").first().waitFor();
  await stockage.regler("sync", { on: false });
  await page.locator(".i42-fb-count").first().waitFor({ state: "detached" });
  assert.equal(await page.locator(".i42-fb-details").count(), 0);
  await stockage.regler("sync", { on: true });
  await page.locator(".i42-fb-details").waitFor();
  assert.deepEqual(await page.locator(".i42-fb-count").allInnerTexts(), ["1", "2"]);
});

for (const [nom, taille] of [["ordinateur", undefined], ["téléphone", ETROIT]]) {
  essai(`transcript (${nom}) : entier à l'écran, reste ouvert pendant le choix du PDF`, { intra: { transcript: true } }, async ({ ouvrir }) => {
    const page = await ouvrir(`${PROFIL}/users/${MOI.login}`, { taille });
    const bouton = page.locator(".school-record-button");
    const menu = page.locator("#school-record-dropdown-menu");
    await bouton.click();
    await page.locator("#school-record-dropdown-menu:popover-open").waitFor();
    const { gauche, droite, visible } = await menu.evaluate((node) => {
      const { left, right } = node.getBoundingClientRect();
      const envoi = node.querySelector("button");
      envoi.scrollIntoView({ block: "center" });
      const b = envoi.getBoundingClientRect();
      return { gauche: left, droite: innerWidth - right, visible: document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === envoi };
    });
    assert.ok(gauche >= 0 && droite >= 0, "le menu tient dans la fenêtre");
    assert.ok(visible, "« Download » n'est caché par rien");
    const liste = page.getByLabel("Choose pdf");
    await liste.click();
    await liste.selectOption("85");
    await menu.getByText("End Year").click();
    assert.equal(await menu.isVisible(), true, "choisir ne ferme pas le menu");
    assert.equal(await page.evaluate(() => document.activeElement.name), "end_year", "un libellé mène à son champ");
    await page.keyboard.press("Escape");
    assert.equal(await menu.isVisible(), false);
    await bouton.click();
    await menu.getByRole("button", { name: "Download" }).click();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.pdf), "85", "le formulaire du site part avec le PDF choisi");
    assert.equal(await menu.isVisible(), false);
  });
}

essai("transcript : au clavier, les flèches changent le PDF ; un clic ailleurs ferme", { intra: { transcript: true } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".school-record-button").click();
  await page.locator("#school-record-dropdown-menu:popover-open").waitFor();
  const bloquee = await page.getByLabel("Choose pdf").evaluate((liste) => !liste.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })));
  assert.equal(bloquee, false);
  await page.mouse.click(5, 500);
  assert.equal(await page.locator("#school-record-dropdown-menu").isVisible(), false);
});
