// Les autres pages de l'intra : notifications, feedback, créneaux, boutique, e-learning, page d'un projet.
import assert from "node:assert/strict";
import { AUTRE, MOI, jour } from "../fixtures/monde.mjs";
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
  // La règle d'Improved Intra 42, telle quelle : un calque de la couleur du thème, qui ne doit pas couvrir la carte.
  await page.addStyleTag({ content: ".shop-item .shop-item--overlay::before { background: var(--theme-color) !important; content: ''; display: block; position: absolute; inset: 0; z-index: 1; opacity: .8; }" });
  assert.equal(await page.locator(".shop-item--overlay").first().evaluate((v) => getComputedStyle(v, "::before").content), "none");
});

essai("e-learning : les titres longs ne sont pas coupés", async ({ ouvrir }) => {
  const page = await ouvrir("https://elearning.intra.42.fr/");
  const titre = page.locator(".video-item-name").first();
  assert.ok(await titre.evaluate((t) => t.scrollWidth <= t.clientWidth && getComputedStyle(t).textOverflow !== "ellipsis"));
  assert.equal(await debord(page), 0);
  // Une rubrique de l'accueil a quatre vidéos. Au survol, le site glisse une infobulle entre elles : la ligne ne change pas.
  const colonnes = () => page.locator(".video-grid").evaluate((g) => getComputedStyle(g).gridTemplateColumns);
  await page.locator(".video-grid").evaluate((g) => { while (g.children.length < 4) g.append(g.firstElementChild.cloneNode(true)); });
  const avant = await colonnes();
  assert.equal(avant.split(" ").length, 4);
  await page.locator(".video-item").first().evaluate((v) => v.insertAdjacentHTML("afterend", '<div class="tooltip fade top in" style="position:absolute">Tying a bowline</div>'));
  assert.equal(await colonnes(), avant);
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

// Ce que la liste des notes, dans son style d'origine, montre devant chaque note.
const etoiles = (page) => page.locator("#marks .main-project-item .pull-right").evaluateAll((notes) => notes.map((n) => getComputedStyle(n, "::before").content.match(/★+/)?.[0].length ?? 0));
essai("profil : les étoiles retenues sont dans la liste d'origine, sur le sien seulement", { local: { stars: { 1: 3, 2: 2, 3: 1 } } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await jusqua(async () => String(await etoiles(page)) === "3,2,0", "trois, deux, et rien sur un projet raté");
  assert.equal(await texte(page.locator("#marks .pull-right").first()), "112", "la note reste la même");
  const autre = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await autre.locator(".i42-skills").waitFor();
  assert.deepEqual(await etoiles(autre), [0, 0, 0]);
});
essai("profil : les étoiles d'Improved Intra 42 prennent le même dessin", async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await page.locator(".i42-skills").waitFor();
  await page.evaluate(() => {
    const [un, deux] = document.querySelectorAll("#marks .main-project-item .pull-right");
    un.classList.replace("icon-check-1", "icon-star-8");
    deux.classList.replace("icon-check-1", "icon-2stars");
    deux.insertAdjacentHTML("afterbegin", '<span class="icon-star-1"></span><span class="icon-star-1"></span>');
  });
  assert.deepEqual(await etoiles(page), [3, 2, 0]);
  assert.equal(await page.locator("#marks .icon-2stars > span:visible").count(), 0, "pas deux fois les mêmes");
});
essai("profil : chaque carte montre ou cache ses étoiles", { local: { stars: { 1: 3, 2: 2 } } }, async ({ ouvrir, stockage }) => {
  const ENTRER = { name: /^Customize your/ };
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".i42-skills").waitFor();
  const barre = page.getByRole("toolbar", ENTRER);
  const carte = (id) => page.locator(`[data-i42-card^="${id}"]`);
  const dessinees = (id) => carte(id).locator(".i42-view .v-stars").count();
  const panneau = (nom) => page.getByRole("complementary", { name: nom, exact: true }).waitFor(); // celui de cette carte, pas de la précédente
  const regler = async (id, nom) => {
    await carte(id).locator(".i42-grip").press("Enter");
    await panneau(nom);
    await page.getByRole("button", { name: "View", exact: true }).click();
  };
  const case_ = page.getByRole("checkbox", { name: "Show the stars" });

  await page.getByRole("button", ENTRER).click();
  await barre.getByRole("button", { name: "Add", exact: false }).first().click();
  await page.getByRole("button", { name: /Finished projects/ }).first().click();
  await panneau("Finished projects");
  await jusqua(async () => (await dessinees("done")) === 2, "la nouvelle carte a ses étoiles");
  await regler("marks", "Marks");
  assert.ok(await case_.isChecked(), "montrées au départ");
  await case_.uncheck();
  await jusqua(async () => String(await etoiles(page)) === "0,0,0", "la liste d'origine n'en a plus");
  assert.equal(await dessinees("done"), 2, "l'autre carte garde les siennes");
  assert.equal(await page.locator(".i42-preview .v-stars").count(), 0, "les aperçus suivent");
  for (const style of ["Tiles", "Chart", "Two columns"]) {
    await page.getByRole("button", { name: new RegExp(`${style}$`) }).click();
    await carte("marks").locator(".i42-view").waitFor();
    assert.equal(await dessinees("marks"), 0, style);
  }
  await case_.check();
  await jusqua(async () => (await dessinees("marks")) === 2, "elles reviennent");
  await regler("done", "Finished projects");
  await case_.uncheck();
  await jusqua(async () => (await dessinees("done")) === 0, "l'autre carte a son propre réglage");
  assert.equal(await dessinees("marks"), 2);
  await barre.getByRole("button", { name: "Done", exact: true }).click();
  const items = await jusqua(async () => (await stockage.lire("sync"))["board-profile"], "le profil est enregistré");
  assert.deepEqual(items.filter(({ o }) => o?.stars === false).map(({ id }) => id.split("-")[0]), ["done"]);
});
// Ce que l'extension a lu pour les étoiles : les pages des projets rendus et leurs corrections.
const lues = (intra) => intra.demandes.filter((ligne) => /projects_users|scale_teams/.test(ligne)).map((ligne) => ligne.replace(`GET ${PROJETS}`, ""));
const [BATEAU, RIVIERE] = [["42cursus-libft", 1], ["42cursus-get_next_line", 2]].map(([slug, id]) => [`/projects/${slug}/projects_users/${id}`, `/${slug}/scale_teams?team_id=${id}000`]);
essai("étoiles : lues sur l'intra pour soi, et pas redemandées", { intra: { etoiles: { 1: [3], 2: [0, 1], 3: [2] } } }, async ({ ouvrir, intra, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await jusqua(async () => String(await etoiles(page)) === "3,1,0", "elles arrivent sans recharger la page");
  assert.deepEqual(lues(intra), [...BATEAU, ...RIVIERE, "/42cursus-get_next_line/scale_teams?team_id=2001"], "le meilleur essai compte, et rien pour un projet raté");
  await jusqua(async () => Object.keys((await stockage.lire("local")).starsRead?.done ?? {}).length === 2, "les deux projets sont notés comme lus");
  assert.deepEqual((await stockage.lire("local")).stars, { 1: 3, 2: 1 });
  const encore = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await jusqua(async () => String(await etoiles(encore)) === "3,1,0", "gardées pour la visite suivante");
  await encore.waitForTimeout(1200);
  assert.equal(lues(intra).length, 5);
});
essai("étoiles : la lecture reprend où elle s'était arrêtée", { intra: { etoiles: { 1: [3], 2: [2] } } }, async ({ ouvrir, intra, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await jusqua(async () => (await stockage.lire("local")).starsRead?.done?.[1], "le premier projet est lu");
  await page.close();
  const encore = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await jusqua(async () => String(await etoiles(encore)) === "3,2,0", "le second arrive à la visite suivante");
  assert.equal(lues(intra).filter((ligne) => ligne === BATEAU[0]).length, 1, "le premier n'est pas relu");
});
essai("étoiles : rien n'est demandé chez quelqu'un d'autre", { intra: { etoiles: { 1: [3] } } }, async ({ ouvrir, intra }) => {
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await page.locator(".i42-skills").waitFor();
  await page.waitForTimeout(500);
  assert.deepEqual(lues(intra), []);
});
essai("étoiles : rien n'est demandé quand l'extension est coupée", { sync: { on: false }, intra: { etoiles: { 1: [3] } } }, async ({ ouvrir, intra }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.waitForTimeout(800);
  assert.deepEqual(lues(intra), []);
});
essai("étoiles : quand l'intra demande d'attendre, celles déjà connues restent", { local: { stars: { 1: 2 } } }, async ({ ouvrir, intra, stockage }) => {
  intra.repondre("/projects_users/", { status: 429 });
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  const { next } = await jusqua(async () => { const { starsRead } = await stockage.lire("local"); return starsRead?.next && starsRead; }, "la pause est notée");
  assert.ok(next > Date.now() + 30 * 6e4, "pas de nouvel essai tout de suite");
  assert.equal(String(await etoiles(page)), "2,0,0", "celles d'avant");
  assert.equal(lues(intra).length, 1, "on s'arrête au premier refus");
});
essai("étoiles : la carte « Finished projects » les a aussi à l'accueil", { sync: { "board-home": [{ id: "banner", x: 0, y: 0, w: 24, h: 20 }, { id: "done-a", x: 0, y: 20, w: 12, h: 30 }] }, intra: { etoiles: { 1: [3], 2: [1] } } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await jusqua(async () => (await page.locator(".v-done .v-stars").allInnerTexts()).join() === "★★★,★", "les deux projets étoilés");
});

essai("« Marks » : les onglets au-dessus, ou à gauche au choix", { sync: { "board-profile": [{ id: "marks", x: 0, y: 0, w: 12, h: 46, o: { tabs: "left" } }] } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  const places = () => page.evaluate(() => { const [menu, liste] = [".profile-menu", ".boxed:has(> .profile-menu) > .tab-content"].map((s) => document.querySelector(s).getBoundingClientRect()); return { dessus: menu.bottom <= liste.top, gauche: menu.right <= liste.left }; });
  await page.locator('[data-i42-card="marks"]').waitFor();
  await jusqua(async () => (await places()).gauche, "à gauche");
  await stockage.regler("sync", { "board-profile": [{ id: "marks", x: 0, y: 0, w: 12, h: 46 }] });
  await jusqua(async () => (await places()).dessus, "au-dessus");
});
