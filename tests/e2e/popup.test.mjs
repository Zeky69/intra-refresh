// La fenêtre de l'extension : textes, réglages, compte.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur({ taille: { width: 320, height: 800 } });

essai("sept langues : tout est traduit, rien n'est coupé", async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(popup);
  const langue = page.locator("#lang");
  await page.locator("[data-look]").first().waitFor({ state: "attached" });
  await page.locator("#tab-settings").click();
  const codes = (await langue.locator("option").evaluateAll((liste) => liste.map((o) => o.value))).filter(Boolean);
  assert.deepEqual([...codes].sort(), ["de", "en", "es", "fr", "it", "pt", "tr"]);
  const textes = new Set();
  for (const code of codes) {
    if ((await langue.inputValue()) !== code) await langue.selectOption(code);
    await jusqua(() => page.evaluate((c) => document.documentElement.lang === c && document.querySelectorAll("#looks button").length > 0, code).catch(() => false), `la fenêtre passe en « ${code} »`);
    // Tout est ouvert à la fois, les trois onglets et les textes repliés.
    await page.evaluate(() => { for (const n of document.querySelectorAll("details")) n.open = true; for (const n of document.querySelectorAll("[role=tabpanel], [role=tabpanel] [hidden]")) n.hidden = false; });
    const lu = await texte(page.locator("body"));
    assert.doesNotMatch(lu, /undefined|\[object|=>/, code);
    textes.add(lu);
    const vides = await page.locator("[data-t]").evaluateAll((liste) => liste.filter((n) => !n.textContent.trim()).map((n) => n.dataset.t));
    assert.deepEqual(vides, [], `textes vides en « ${code} »`);
    const coupes = await page.evaluate(() => [...document.querySelectorAll("button, label, legend, summary, p, i, b, .seg span")].filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent.trim().slice(0, 40)));
    assert.deepEqual(coupes, [], `textes coupés en « ${code} »`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 320), `la fenêtre déborde en « ${code} »`);
  }
  assert.equal(textes.size, codes.length, "chaque langue a ses textes");
  assert.equal((await stockage.lire("sync")).lang, codes.at(-1));
});

essai("réglages : enregistrés, et suivis par une page ouverte", async ({ ouvrir, popup, stockage }) => {
  const accueil = await ouvrir(PROFIL, { taille: { width: 1440, height: 900 } });
  const page = await ouvrir(popup);
  await page.getByText("Light", { exact: true }).filter({ visible: true }).click();
  await accueil.locator("html.i42-light").waitFor({ state: "attached" });
  await page.getByRole("button", { name: "Swiss" }).click();
  await accueil.locator('html[data-i42-look="suisse"]').waitFor({ state: "attached" });
  await page.locator("#on").click();
  await accueil.locator("html:not(.i42)").waitFor({ state: "attached" });
  const { theme, look, on } = await stockage.lire("sync");
  assert.deepEqual({ theme, look, on }, { theme: "light", look: "suisse", on: false });
  await page.locator("#on").click();
  await page.getByRole("tab", { name: "Settings" }).click();
  await page.locator("summary", { hasText: "Reset" }).click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await accueil.locator("html.i42:not(.i42-light):not([data-i42-look])").waitFor({ state: "attached" });
});

essai("sans compte : la fenêtre propose de se connecter et n'envoie rien", async ({ ouvrir, popup, serveur }) => {
  const page = await ouvrir(popup);
  await page.getByRole("tab", { name: "Account" }).click();
  await page.getByRole("button", { name: "Sign in with 42" }).waitFor();
  assert.deepEqual(serveur.demandes.filter((demande) => !demande.startsWith("GET /api/update")), []);
});

essai("onglets : au clavier, un seul à la fois, et aucun ne dépasse la hauteur d'une fenêtre d'extension", { local: { account: { token: "t", login: "mlunaire", at: 1, public: true } } }, async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup);
  await page.getByRole("tab", { name: "Style" }).press("ArrowRight");
  await page.getByText("mlunaire", { exact: true }).waitFor();
  for (const nom of ["Style", "Account", "Settings"]) {
    await page.getByRole("tab", { name: nom }).click();
    assert.equal(await page.getByRole("tabpanel").count(), 1);
    assert.equal(await page.getByRole("tab", { selected: true }).textContent(), nom);
    assert.ok(await page.evaluate(() => document.body.scrollHeight <= 600), nom);
  }
});

essai("un choix en attente : la fenêtre s'ouvre sur Account", { local: { account: { token: "t", login: "mlunaire", at: 1, pending: true } } }, async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup);
  await jusqua(async () => (await page.getByRole("tab", { selected: true }).textContent()) === "Account", "l'onglet Account est ouvert");
});
