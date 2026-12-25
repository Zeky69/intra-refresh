// Les autres pages de l'intra : notifications, feedback, créneaux, boutique, e-learning, page d'un projet.
import assert from "node:assert/strict";
import { jour } from "../fixtures/monde.mjs";
import { QUESTIONS, SOIREE } from "../fixtures/pages.mjs";
import { PROFIL, PROJETS, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();

essai("notifications : quoi, quand et où, lu une seule fois", async ({ ouvrir, intra }) => {
  const page = await ouvrir(PROFIL);
  const ouvrirPanneau = () => page.evaluate(() => { document.querySelector(".notifications-container").classList.add("open"); }); // ce que fait le script du site
  await page.locator(".i42-notif").first().waitFor({ state: "attached" });
  assert.equal(intra.combien(`/events/${SOIREE.id}`), 1, "seul l'agenda a lu cette page (titre coupé)");
  await ouvrirPanneau();
  await page.evaluate(() => { document.body.append(document.createElement("i")); });
  const [soiree, projet] = [page.locator(".i42-notif").first(), page.locator(".i42-notif").nth(1)];
  await jusqua(async () => (await texte(soiree)).includes("18:30"), "l'heure de l'événement est affichée");
  const lu = await texte(soiree);
  for (const attendu of [SOIREE.nom, SOIREE.lieu, String(jour(3).getDate()), "3 h"]) assert.ok(lu.includes(attendu), `${attendu} dans « ${lu} »`);
  assert.match(await texte(projet), /Glass Kite.*2 d/);
  const lectures = intra.combien(`/events/${SOIREE.id}`);
  await page.reload();
  await page.locator(".i42-notif").first().waitFor({ state: "attached" });
  await ouvrirPanneau();
  await page.evaluate(() => { document.body.append(document.createElement("i")); });
  await page.locator(".i42-notif", { hasText: "18:30" }).waitFor();
  assert.equal(intra.combien(`/events/${SOIREE.id}`), lectures, "la date est gardée, pas relue");
});

essai("feedback : les boutons pilotent les curseurs d'origine, rien n'est envoyé", async ({ ouvrir, intra }) => {
  const page = await ouvrir(`${PROJETS}/scale_teams/1/feedbacks/new`);
  const groupes = page.locator("#feedback_form").getByRole("group");
  await groupes.first().waitFor();
  assert.equal(await groupes.count(), QUESTIONS.length);
  await page.evaluate(() => {
    window.vus = [];
    for (const type of ["input", "change", "submit"]) document.addEventListener(type, (e) => window.vus.push(`${type} ${e.target.name || e.target.id}`), true);
  });
  const curseurs = () => page.locator('input[type="range"]').evaluateAll((liste) => liste.map((curseur) => curseur.value));
  const noter = (question, note) => groupes.nth(question).getByRole("button").nth(note).click();
  assert.equal(await groupes.nth(0).getByRole("button", { name: "3, Mostly" }).innerText(), "3");
  await noter(0, 3);
  assert.deepEqual(await curseurs(), ["3", "0", "0"]);
  assert.match(await texte(page.locator("#feedback_form")), /1 of 3 rated/);
  await noter(1, 0);
  await noter(2, 4);
  await noter(0, 1); // on change d'avis
  assert.deepEqual(await curseurs(), ["1", "0", "4"]);
  await page.getByText("Everything is rated, you can send it.").waitFor();
  const vus = await page.evaluate(() => window.vus);
  assert.deepEqual(vus.slice(0, 2), ["input note0", "change note0"], "le site est prévenu du changement");
  assert.equal(vus.some((vu) => vu.startsWith("submit")), false);
  assert.deepEqual(intra.envois, []);
});

essai("créneaux : la semaine entière, les deux sortes de créneaux se lisent", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/slots`);
  assert.equal(await debord(page), 0);
  const [libre, pris] = await page.locator(".fc-event").evaluateAll((liste) => liste.map((e) => getComputedStyle(e).backgroundColor));
  assert.notEqual(libre, pris);
  assert.ok(await page.getByText("Reserved").isVisible());
  assert.equal(await page.locator(".delete").filter({ visible: true }).count(), 2);
});

essai("boutique : description et stock visibles sans survol", async ({ ouvrir }) => {
  const page = await ouvrir("https://shop.intra.42.fr/");
  for (const attendu of ["Fog horn", "Heard from very far away.", "12 left", "Burns all night."]) assert.ok(await page.getByText(attendu).isVisible(), attendu);
  const bouton = page.locator("button[disabled]");
  assert.match(await bouton.evaluate((b) => getComputedStyle(b, "::after").content), /Out of stock/);
  assert.equal(await debord(page), 0);
});

essai("e-learning : les titres longs ne sont pas coupés", async ({ ouvrir }) => {
  const page = await ouvrir("https://elearning.intra.42.fr/");
  const titre = page.locator(".video-item-name").first();
  assert.ok(await titre.evaluate((t) => t.scrollWidth <= t.clientWidth && getComputedStyle(t).textOverflow !== "ellipsis"));
  assert.equal(await debord(page), 0);
});

essai("page d'un projet : étiquettes, chiffres et graphiques", { local: { campus: "Val-Cendre" } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROJETS}/projects/fx-glass-kite`);
  await page.getByText("of graded attempts passed").waitFor();
  const lu = await texte(page.locator("#project-show"));
  for (const attendu of ["2 to 3 students", "3,200 XP", "75%", "21 days", "Attempts", "85", "Outstanding"]) assert.ok(lu.includes(attendu), `${attendu} dans « ${lu} »`);
  const campus = page.getByRole("combobox", { name: "Campus" });
  assert.equal(await campus.inputValue(), "Val-Cendre", "ton campus est choisi d'avance");
  await campus.selectOption("Port-Brume");
  assert.match(await page.locator(".i42-marks").getAttribute("aria-label"), /Port-Brume/);
  assert.equal(await page.locator("#project-chart-origine").isVisible(), false);
  assert.equal(await debord(page), 0);
});
