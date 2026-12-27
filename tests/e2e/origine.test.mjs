// Garder l'intra 42 d'origine : page par page (réglage « plain »), ou carte par carte (style « 42's own »).
import assert from "node:assert/strict";
import { isDeepStrictEqual } from "node:util";
import { META, PROFIL, PROJETS, aspect, jusqua, navigateur, sansExtension } from "./lib/index.mjs";

const { essai } = navigateur();
const PAGES = {
  home: PROFIL, profile: `${PROFIL}/users/mlunaire`, slots: `${PROFIL}/slots`, coalitions: `${PROFIL}/blocs/66/coalitions`, clusters: `${META}/clusters`, graph: `${PROJETS}/projects/graph`,
  project: `${PROJETS}/projects/libft`, shop: "https://shop.intra.42.fr/", elearning: "https://elearning.intra.42.fr/", intra: `${PROJETS}/scale_teams/1/feedbacks/new`,
};
const TOUTES = Object.fromEntries([...Object.keys(PAGES), "projects", "list"].map((page) => [page, true]));
const EFFETS = { look: "neon", fx: { bg: "courants", frame: "flammes", name: "neon", cover: "synthwave" } };

essai("page d'origine : la même que sans l'extension, partout", { sync: { ...EFFETS, plain: TOUTES }, timeout: 90000 }, async ({ ouvrir }) => {
  const liste = Object.entries(PAGES);
  while (liste.length) await Promise.all(liste.splice(0, 3).map(async ([nom, adresse]) => {
    const [page, site] = await Promise.all([ouvrir(adresse), sansExtension(adresse)]);
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("i42")), false, nom);
    // Le site raccourcit lui-même ses longs titres après coup : on lui laisse le temps de finir.
    await jusqua(async () => isDeepStrictEqual(await aspect(page), site), nom).catch(() => {});
    assert.deepEqual(await aspect(page), site, nom);
  }));
  const page = await ouvrir(`${PROJETS}/#projects`);
  await page.waitForURL(/\/projects\/list\?page=1$/);
});

essai("une page d'origine ne change rien aux autres, et l'interrupteur général garde sa valeur", { sync: { plain: { clusters: true } } }, async ({ ouvrir, stockage }) => {
  const [clusters, accueil] = [await ouvrir(PAGES.clusters), await ouvrir(PROFIL)];
  await accueil.locator("html.i42 .i42-skills").waitFor();
  assert.equal(await clusters.locator("html.i42").count(), 0);
  assert.equal(await clusters.evaluate(() => JSON.parse(localStorage.getItem("intra-refresh")).on), true);
  // En direct, sans recharger : la page redevient la nôtre, puis celle du site.
  await stockage.regler("sync", { plain: {} });
  await clusters.locator(".i42-map").waitFor();
  await stockage.regler("sync", { plain: { clusters: true, home: true } });
  await clusters.locator(".i42-map").waitFor({ state: "hidden" });
  await accueil.locator("html:not(.i42)").waitFor({ state: "attached" });
  assert.notEqual((await stockage.lire("sync")).on, false);
});

essai("My Projects d'origine : la liste des projets et le Holy Graph gardent notre version", { sync: { plain: { projects: true } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROJETS}/`);
  await page.waitForTimeout(400);
  assert.equal(await page.locator("html.i42").count(), 0, "My Projects est celle du site");
  // Sans recharger : la liste est une autre page, à la même adresse.
  await page.evaluate(() => { location.hash = "projects"; });
  await page.locator("html.i42 .i42-projects").waitFor();
  assert.match(page.url(), /#projects$/);
  await page.goBack();
  await page.locator("html:not(.i42)").waitFor({ state: "attached" });
  await page.locator("#project-show h2", { hasText: "My projects" }).waitFor();
  await page.locator(".i42-projects").waitFor({ state: "hidden" });
  const [liste, graphe] = [await ouvrir(`${PROJETS}/#projects`), await ouvrir(PAGES.graph)];
  await liste.locator("html.i42 .i42-projects").waitFor();
  await graphe.locator("html.i42 .i42-graph").waitFor();
  // Et l'inverse : la liste d'origine ne touche pas My Projects.
  await stockage.regler("sync", { plain: { list: true } });
  await page.reload();
  await page.locator("html.i42").waitFor({ state: "attached" });
  await liste.waitForURL(/\/projects\/list\?page=1$/);
});

essai("Holy Graph et page d'un projet : reviennent sans recharger", { sync: { plain: { graph: true, project: true } } }, async ({ ouvrir, stockage }) => {
  const [graphe, projet] = [await ouvrir(PAGES.graph), await ouvrir(PAGES.project)];
  await graphe.locator("canvas").first().waitFor();
  assert.equal(await projet.locator("[data-i42-built]").count(), 0);
  await stockage.regler("sync", { plain: {} });
  await graphe.locator("html.i42.i42-graphing").waitFor({ state: "attached" });
  await projet.locator("[data-i42-built]").waitFor();
});

// Ce que montre une carte, sans sa taille ni nos poignées.
const contenu = (page, choix) => page.locator(choix).evaluate((carte) => [...carte.querySelectorAll("*")].filter((n) => !n.closest("[class^='i42-'], script, style")).map((n) => {
  const s = getComputedStyle(n);
  return [n.tagName, n.textContent.trim(), s.color, s.backgroundColor, s.fontFamily, s.fontSize, s.visibility].join(" | ");
}));

essai("carte d'origine : choisie dans Customize, gardée après rechargement, le reste de la page ne bouge pas", { sync: EFFETS }, async ({ ouvrir, stockage }) => {
  const site = await ouvrir(PROFIL);
  await stockage.regler("sync", { on: false });
  await site.locator("html:not(.i42)").waitFor({ state: "attached" });
  const attendu = await contenu(site, '[data-i42-block="projects"]');
  await stockage.regler("sync", { on: true });
  await site.close();

  const page = await ouvrir(PROFIL);
  await page.locator(".i42-skills").waitFor();
  await page.getByRole("button", { name: "Customize this page", exact: true }).click();
  await page.locator('[data-i42-card="projects"] .i42-grip').click();
  await page.getByRole("button", { name: "42's own", exact: true }).click();
  const carte = page.locator('[data-i42-card="projects"]');
  await page.locator('[data-i42-card="projects"].i42-plain').waitFor();
  assert.equal(await page.getByRole("button", { name: "42's own", exact: true }).getAttribute("aria-pressed"), "true");
  assert.equal(await page.locator(".i42-panel").getByText("Border", { exact: true }).count(), 0, "rien d'autre à régler sur cette carte");
  await page.getByRole("toolbar").getByRole("button", { name: "Done", exact: true }).click();
  assert.deepEqual(await contenu(page, '[data-i42-card="projects"]'), attendu);
  await page.reload();
  await carte.and(page.locator(".i42-plain")).waitFor();
  assert.deepEqual(await contenu(page, '[data-i42-card="projects"]'), attendu);
  assert.equal(await page.locator(".i42-plain").count(), 1);
  assert.equal(await page.locator("html.i42[data-i42-look=neon]").count(), 1);
});

essai("carte ajoutée par l'extension : pas de version d'origine, et la bannière du site revient avec sa photo", async ({ ouvrir }) => {
  const page = await ouvrir(PAGES.profile);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  await page.getByRole("button", { name: "Customize this page", exact: true }).click();
  await page.locator('[data-i42-card="milestone"] .i42-grip').click();
  await page.locator('.i42-panel [data-key="skin-base"]').waitFor();
  assert.equal(await page.locator('.i42-panel [data-key="skin-plain"]').count(), 0);
  await page.locator('[data-i42-card="banner"] .i42-grip').click();
  await page.locator('.i42-panel [data-key="part-look"]').click();
  await page.locator('.i42-panel [data-key="skin-plain"]').click();
  await page.locator('[data-i42-card="banner"].i42-plain .on-progress').first().waitFor();
  assert.equal(await page.locator('[data-i42-card="banner"] .i42-level').evaluateAll((l) => l.some((n) => n.getClientRects().length)), false);
  assert.equal(await page.locator('[data-i42-card="banner"] .i42-zone').count(), 0, "plus de morceaux à régler");
  // Toute la bannière du site est visible : sa carte a grandi avec elle.
  await jusqua(() => page.locator('[data-i42-card="banner"] .profile-banner').evaluate((n) => n.scrollHeight <= n.clientHeight + 1), "la bannière tient dans sa carte");
  await page.locator('.i42-panel [data-key="skin-neon"]').click();
  await page.locator('[data-i42-card="banner"].i42-skin:not(.i42-plain)').waitFor();
});

essai("fenêtre de l'extension : la page ouverte, puis la liste complète", async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir("");
  await page.addInitScript(() => { globalThis.chrome.tabs.sendMessage = async () => "clusters"; });
  await page.goto(popup);
  const ici = page.getByLabel("Keep this page original");
  await ici.check();
  assert.deepEqual((await stockage.lire("sync")).plain, { clusters: true });
  assert.equal(await page.getByRole("button", { name: "Customize page" }).isEnabled().catch(() => true), true);
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.locator("summary", { hasText: "Original pages" }).click();
  assert.equal(await page.locator("#plain-list").getByLabel("clusters").isChecked(), true);
  await page.locator("#plain-list").getByLabel("home").check();
  assert.equal(await page.locator("#customize").isDisabled(), true, "l'accueil d'origine ne se personnalise pas");
  await page.locator("#plain-list").getByLabel("home").uncheck();
  await ici.uncheck();
  assert.deepEqual((await stockage.lire("sync")).plain, {});
  assert.ok(await page.evaluate(() => document.body.scrollHeight <= 600));
});
