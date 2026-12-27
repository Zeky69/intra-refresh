// Pages de coalition : classement, une coalition, tous ses points, comparaison ; et le retour à la page d'origine.
import assert from "node:assert/strict";
import { COALITIONS, POINTS, SEMAINE, TOURNOI } from "../fixtures/coalitions.mjs";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const A = { liste: `${PROFIL}/blocs/66/coalitions`, une: `${PROFIL}/blocs/66/coalitions/335`, points: `${PROFIL}/blocs/66/coalitions/les-boussoles/scores`, compare: `${PROFIL}/blocs/66/scores` };
const MIENNE = { coalition: "rgb(32, 163, 158)" };
const nombre = (n) => n.toLocaleString("en-US");
// Les adresses que la page montre vraiment, sans le menu ni le pied de page.
const liens = (page) => page.locator(".page-content > .row a:visible").evaluateAll((liste) => [...new Set(liste.map((a) => a.getAttribute("href")))].sort());
const visibles = (page, choix) => page.locator(`${choix}:visible`).count();

essai("toutes les coalitions : dans l'ordre, chacune à sa couleur, avec tout ce que le site en dit", { local: MIENNE }, async ({ ouvrir, stockage }) => {
  await stockage.regler("sync", { plain: { coalitions: true } });
  const page = await ouvrir(A.liste);
  const origine = await liens(page);
  await stockage.regler("sync", { plain: {} });
  await page.locator(".i42-co-row").first().waitFor();
  const montres = await liens(page);
  assert.deepEqual(origine.filter((lien) => !montres.includes(lien)), [], "aucun lien du site ne manque");
  assert.equal(await visibles(page, ".coalitions-index-banner"), 0);
  assert.match(await texte(page.locator(".i42-co-head")), /Coalitions Ends in (9|10) months, \d+ \w+ \d{4}/);

  const lignes = page.locator(".i42-co-row");
  assert.equal(await lignes.count(), COALITIONS.length);
  const couleurs = new Set();
  for (const [i, c] of COALITIONS.entries()) {
    const lu = await texte(lignes.nth(i));
    for (const attendu of [c.nom, nombre(c.score), c.bonus, `Master ${c.chef}`, `Top scorer ${c.tete}`, `Manual points given ${nombre(c.donnes)}`]) assert.ok(lu.includes(attendu), `${attendu} dans « ${lu} »`);
    couleurs.add(await lignes.nth(i).locator(".i42-co-bar i").evaluate((n) => getComputedStyle(n).backgroundColor));
  }
  assert.equal(couleurs.size, COALITIONS.length);
  assert.match(await texte(lignes.nth(1)), /2nd.*Your coalition.*26,153 behind Les Lanternes/);
  assert.equal(await page.locator(".i42-co-mine").count(), 1);
  // Les colonnes tombent au même endroit d'une carte à l'autre.
  const colonnes = await lignes.evaluateAll((liste) => liste.map((n) => [...n.querySelectorAll(".i42-co-score, .i42-co-fact")].map((x) => Math.round(x.getBoundingClientRect().left)).join(" ")));
  assert.equal(new Set(colonnes).size, 1, colonnes.join(" | "));
  assert.equal(await debord(page), 0);
  const [entete, carte] = await Promise.all([page.locator(".i42-co-head"), lignes.first()].map((n) => n.boundingBox()));
  assert.ok(entete.y + entete.height <= carte.y && entete.width === carte.width, "l'en-tête est au-dessus des cartes, sur la même largeur");
  // Toute la ligne mène à la coalition, sauf les personnes.
  const boite = await lignes.nth(1).boundingBox();
  assert.match(await page.evaluate(([x, y]) => document.elementFromPoint(x, y).closest("a")?.getAttribute("href"), [boite.x + boite.width / 2, boite.y + 20]), /les-boussoles$/);
  await lignes.nth(1).getByRole("link", { name: "vtalus" }).click();
  await page.waitForURL(/\/users\/vtalus$/);
});

essai("une coalition : ses chiffres, ses meilleurs scores et ses derniers points", { local: MIENNE }, async ({ ouvrir }) => {
  const page = await ouvrir(A.une);
  assert.equal(await page.getByRole("heading", { level: 1 }).filter({ visible: true }).innerText(), "Les Boussoles");
  assert.match(await texte(page.locator(".i42-co-hero")), /Your coalition Score 433,232 Master vtalus My rank #9/);
  for (const [i, gens] of [SEMAINE, TOURNOI].entries()) {
    const lignes = page.locator(".i42-co-top").nth(i).locator("li");
    assert.deepEqual(await Promise.all(gens.map((_, n) => texte(lignes.nth(n)))), gens.map(([nom, login, points], n) => `${n + 1} ${nom} ${login} ${nombre(points)}`));
  }
  assert.equal(await texte(page.locator(".i42-co-top li.me")), `1 Mina Lunaire ${MOI.login} 12,822`);
  const tableau = page.locator(".i42-co-table");
  assert.equal(await tableau.locator("tbody tr:not(.i42-co-day)").count(), 10);
  assert.equal(await texte(tableau.locator(".i42-co-day").first()), "Yesterday");
  assert.equal(await tableau.getByText("−250").count(), POINTS.slice(0, 10).filter(({ points }) => points < 0).length);
  assert.equal(await tableau.getByText("Hidden").first().getAttribute("title"), "Users responsible for negative scores are hidden.");
  // Rien du site ne reste en double autour de notre page.
  const restes = (p) => p.locator(".page-content > .row :visible").evaluateAll((liste) => liste.filter((n) => !n.closest(".i42-co, footer") && [...n.childNodes].some((t) => t.nodeType === 3 && t.data.trim())).map((n) => n.textContent.trim()));
  for (const adresse of Object.values(A)) {
    const autre = await ouvrir(adresse);
    await autre.locator(".i42-co").waitFor();
    assert.deepEqual(await restes(autre), [], adresse);
    if (adresse === A.points) {
      const ecart = await autre.locator(".i42-co-title").evaluate((n) => n.querySelector(".i42-co-flag").getBoundingClientRect().top - n.parentElement.getBoundingClientRect().top);
      assert.ok(Math.abs(ecart) <= 1, `le fanion pend du haut de la carte (${ecart} px)`);
    }
  }
  await page.locator(".i42-co-nav").getByRole("link", { name: "All scores" }).click();
  await page.waitForURL(A.points);
});

essai("une autre coalition, ou une semaine sans points : rien d'inventé", { intra: { sansSemaine: true }, local: MIENNE }, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/blocs/66/coalitions/334`);
  assert.equal(await texte(page.locator(".i42-co-hero")), "Les Lanternes Score 459,385 Master abruine");
  assert.equal(await texte(page.locator(".i42-co-top").first()), "Top contributor of the week No points yet.");
});

essai("tous les points : les pages, la recherche, et une recherche sans résultat", async ({ ouvrir }) => {
  const page = await ouvrir(A.points);
  const lignes = page.locator(".i42-co-table tbody tr:not(.i42-co-day)");
  const pied = page.locator(".i42-co-pager");
  assert.match(await texte(page.locator(".i42-co-title")), /Scores for Les Boussoles \d+ \w+ \d{4} to \d+ \w+ \d{4}/);
  assert.equal(await lignes.count(), 25);
  assert.match(await texte(pied), /^1 to 25 of 60/);
  assert.equal(await pied.getByRole("link").count(), 1, "pas de lien « Previous » sur la première page");
  await pied.getByRole("link", { name: "Next" }).click();
  await page.waitForURL(/page=2/);
  assert.match(await texte(pied), /^26 to 50 of 60/);
  await page.getByRole("searchbox", { name: "Reason or user" }).fill("Altarian");
  await page.keyboard.press("Enter");
  await page.waitForURL(/search=Altarian/);
  assert.equal(await page.getByRole("searchbox", { name: "Reason or user" }).inputValue(), "Altarian");
  for (const ligne of await lignes.all()) assert.match(await texte(ligne), /Altarian/);
  await page.goto(`${A.points}?search=zzz`);
  assert.match(await texte(page.locator(".i42-co-none")), /Nothing matches “zzz”/);
  await page.getByRole("link", { name: "Show all scores" }).click();
  await page.waitForURL(A.points);
});

essai("comparer : les scores, la courbe, et la valeur sous la souris ou au clavier", async ({ ouvrir, intra }) => {
  const page = await ouvrir(A.compare);
  await page.locator(".i42-co-chart path").first().waitFor();
  const cartes = page.locator(".i42-co-tiles > li");
  assert.deepEqual(await cartes.locator("h2").allInnerTexts(), COALITIONS.map(({ nom }) => nom));
  assert.match(await texte(cartes.first()), /1st Les Lanternes 459,385 \+[\d,]+ in the last 7 days/);
  assert.equal(await page.locator(".i42-co-chart path").count(), 3);
  assert.equal(await visibles(page, "#bloc-graph"), 0);
  const courbe = page.locator(".i42-co-chart");
  const bulle = page.locator(".i42-co-tip");
  assert.equal(await bulle.isVisible(), false);
  const boite = await courbe.boundingBox();
  await page.mouse.move(boite.x + boite.width - 20, boite.y + 60);
  for (const { nom, score } of COALITIONS) assert.ok((await texte(bulle)).includes(`${nombre(score)} ${nom}`), nom);
  const dedans = await bulle.boundingBox();
  assert.ok(dedans.x >= boite.x && dedans.x + dedans.width <= boite.x + boite.width, "la bulle reste dans la carte");
  await page.mouse.move(5, 5);
  assert.equal(await bulle.isVisible(), false);
  await courbe.focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await bulle.isVisible(), true);
  // La fois suivante, la courbe est là avant la réponse du site.
  intra.repondre("/blocs/66/stats", { status: 500 });
  await page.reload();
  await page.locator(".i42-co-chart path").first().waitFor();
  await page.getByText("Couldn't refresh. This is the last saved chart.").waitFor();
});

essai("lecture impossible : la page du site reste, entière", async ({ ouvrir, intra }) => {
  intra.repondre("/blocs/66/stats", { status: 500 });
  const compare = await ouvrir(A.compare);
  await compare.locator("#bloc-graph").waitFor();
  assert.equal(await compare.locator(".i42-co").count(), 0);
  // Une colonne que nous ne connaissons pas, puis une page toute différente.
  for (const [adresse, contenu] of [["/coalitions/335", '<div id="coalition-page"><div id="coalition-cover">Cover</div><p>Something new</p></div>'], ["/66/coalitions", "<h3>Nothing here</h3>"]]) {
    intra.repondre(adresse, { contentType: "text/html", body: `<!doctype html><body><div class="page-content"><div class="row">${contenu}<footer class="legal-mentions">Legal</footer></div></div></body>` });
    const page = await ouvrir(adresse === "/coalitions/335" ? A.une : A.liste);
    await page.getByText(/Something new|Nothing here/).waitFor();
    assert.equal(await page.locator(".i42-co, .i42-co-gone, html.i42-co-wait").count(), 0);
  }
});

essai("page d'origine : elle revient sans recharger, et ne touche que les coalitions", async ({ ouvrir, stockage }) => {
  const [page, accueil] = [await ouvrir(A.compare), await ouvrir(PROFIL)];
  await page.locator(".i42-co-chart path").first().waitFor();
  await stockage.regler("sync", { plain: { coalitions: true } });
  await page.locator("#bloc-graph").waitFor();
  assert.equal(await page.locator(".i42-co, html.i42").count(), 0);
  await accueil.locator("html.i42").waitFor({ state: "attached" });
  await stockage.regler("sync", { plain: { intra: true } });
  await page.locator(".i42-co-chart path").first().waitFor();
  await stockage.regler("sync", { on: false });
  await page.locator("#bloc-graph").waitFor();
  assert.equal(await page.locator(".i42-co").count(), 0);
});

essai("affichée du premier coup : la page du site n'est jamais vue", async ({ ouvrir }) => {
  const page = await ouvrir("");
  await page.addInitScript(() => {
    window.vues = [];
    const noter = () => {
      if (document.querySelector("#coalition-cover")?.getClientRects().length && getComputedStyle(document.querySelector("#coalition-cover")).visibility === "visible") window.vues.push("site");
      if (document.querySelector(".i42-co")) window.vues.push(document.querySelector(".i42-co").offsetHeight);
      requestAnimationFrame(noter);
    };
    requestAnimationFrame(noter);
  });
  await page.goto(A.une);
  await jusqua(async () => (await page.evaluate(() => window.vues.length)) > 20, "la page est affichée");
  assert.equal(new Set(await page.evaluate(() => window.vues)).size, 1, "une seule hauteur, sans étape");
});

essai("téléphone et fenêtre moyenne : rien ne dépasse, rien n'est coupé", { local: MIENNE }, async ({ ouvrir }) => {
  for (const taille of [ETROIT, { width: 900, height: 900 }]) for (const adresse of Object.values(A)) {
    const page = await ouvrir(adresse, { taille });
    await page.locator(".i42-co").waitFor();
    if (adresse === A.compare) await page.locator(".i42-co-chart path").first().waitFor();
    assert.equal(await debord(page), 0, adresse);
    const coupes = await page.locator(".i42-co :is(h1, h2, a, dd, td, strong, b)").evaluateAll((liste) => liste.filter((n) => n.getClientRects().length && !n.closest(".i42-co-nav, thead, .i42-co-tip") && (n.getBoundingClientRect().right > innerWidth + 1 || n.scrollWidth > n.clientWidth + 2 && n.clientWidth)).map((n) => n.textContent));
    assert.deepEqual(coupes, [], `${adresse} en ${taille.width}`);
    await page.close();
  }
});
