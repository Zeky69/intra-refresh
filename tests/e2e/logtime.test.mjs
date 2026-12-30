// La carte Logtime : heures par semaine, heures dans les cases, et mois rangés selon la forme de la carte.
import assert from "node:assert/strict";
import { jusqua, navigateur, PROFIL } from "./lib/index.mjs";
const { essai } = navigateur();
const carte = (w, h, s, o) => ({ sync: { "board-home": [{ id: "logtime", x: 0, y: 0, w, h, s, ...(o && { o }) }] } });
const pret = (page) => page.locator(".i42-logtime:not(.i42-asking)").waitFor({ state: "attached" });
const colonnes = (page) => page.locator(".i42-month:not(.old)").evaluateAll((liste) => [liste.length, new Set(liste.map((n) => Math.round(n.getBoundingClientRect().left))).size]);

for (const [nom, w, h, attendu] of [["large", 24, 32, [4, 4]], ["carrée", 12, 60, [4, 2]], ["étroite et haute", 6, 90, [4, 1]]]) {
  essai(`calendrier, carte ${nom} : ${attendu[0]} mois sur ${attendu[1]} colonne(s), sans défiler`, carte(w, h, "classic", { weeks: true }), async ({ ouvrir }) => {
    const page = await ouvrir(PROFIL);
    await pret(page);
    await jusqua(async () => String(await colonnes(page)) === String(attendu), "les mois sont rangés");
    assert.ok(await page.locator(".i42-logtime").evaluate((n) => n.scrollHeight <= n.clientHeight), "rien ne défile");
  });
}
essai("calendrier : le total d'une semaine est la somme de ses sept jours", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await pret(page);
  const [dit, somme] = await page.evaluate(() => {
    const minutes = (texte) => { const [, h, m] = texte.match(/(\d+)h(\d\d)/) ?? [0, 0, 0]; return h * 60 + Number(m); };
    const mois = [...document.querySelectorAll(".i42-month")].at(-2); // la deuxième semaine d'un mois est entière
    const jours = [...mois.querySelectorAll(".i42-days > span")];
    const lundi = jours.findIndex((n, i) => i > 0 && i % 7 === (8 - Number(getComputedStyle(jours[0]).gridColumnStart)) % 7);
    return [minutes(mois.querySelectorAll(".i42-week")[1].textContent), jours.slice(lundi, lundi + 7).reduce((n, jour) => n + minutes(jour.dataset.tip), 0)];
  });
  assert.ok(somme > 0);
  assert.equal(dit, somme);
});
essai("les options « Hours per week » et « Hours in each day »", carte(24, 32, "classic", { weeks: false, dayHours: true }), async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await pret(page);
  assert.equal(await page.locator(".i42-week:visible").count(), 0);
  assert.match(await page.locator(".i42-month:not(.old) .on small:visible").first().textContent(), /^\d+(h|½|m)$/);
});
for (const [w, h] of [[24, 28], [12, 28], [6, 70]]) essai(`carte de chaleur ${w} x ${h} : tout tient, avec les totaux`, carte(w, h, "mosaic", { dayHours: true, weeks: true }), async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await jusqua(() => page.locator(".v-mosaic em").count(), "les semaines ont leur total");
  await page.waitForTimeout(200);
  assert.ok(await page.locator(".v-heat").evaluate((n) => n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight), "rien ne dépasse");
  assert.equal(await page.locator(".v-heat").evaluate((n) => n.classList.contains("upright")), w === 6);
});

for (const [ou, chemin, semaines] of [["l'accueil", "/", false], ["le profil", "/users/mlunaire", true]]) for (const site of [PROFIL, "https://profile-v3.intra.42.fr"]) {
  essai(`au départ, sur ${ou} (${new URL(site).host}) : ${semaines ? "le total des semaines" : "pas de total des semaines"}, et pas de légende`, { local: { v3: { stay: true } } }, async ({ ouvrir }) => {
    const page = await ouvrir(site + chemin);
    await pret(page);
    const vu = () => page.evaluate(() => ["i42-week", "i42-log-scale"].map((c) => [...document.querySelectorAll(`.i42-logtime:not(.i42-panel *) .${c}`)].some((n) => n.offsetWidth > 0)));
    assert.deepEqual(await vu(), [semaines, false]);
    await page.locator(".i42-customize").click();
    await page.locator('[data-i42-card="logtime"] .i42-grip').press("Enter");
    await page.locator('[data-key="card-tab-view"]').click();
    const case_ = (nom) => page.getByRole("checkbox", { name: nom, exact: true });
    assert.deepEqual([await case_("Hours per week").isChecked(), await case_("Colour scale").isChecked()], [semaines, false]);
    await case_("Hours per week").click();
    await case_("Colour scale").click();
    await jusqua(async () => String(await vu()) === String([!semaines, true]), "les deux cases agissent");
  });
}
