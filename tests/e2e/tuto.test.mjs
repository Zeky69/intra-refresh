// Le tuto : trois cartes à la première installation, et le retour à l'ancien profil pour qui est sur la v3.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { ETROIT, PROFIL, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const V3 = "https://profile-v3.intra.42.fr/";
const REGLAGE = `${PROFIL}/v3_early_access`;
const NEUF = { tour: { shown: 0, step: 0 } };
const carte = (page) => page.locator(".i42-tour");
const bouton = (page, nom) => carte(page).getByRole("button", { name: nom, exact: true });
const absente = async (page) => { await page.waitForTimeout(1500); assert.equal(await carte(page).count(), 0); };
// I42_PHOTOS=dossier : garde une image de chaque carte, pour la regarder.
const photo = async (page, nom) => {
  if (!process.env.I42_PHOTOS) return;
  mkdirSync(process.env.I42_PHOTOS, { recursive: true });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${process.env.I42_PHOTOS}/${nom}.png` });
};
// La carte est entière dans la fenêtre et ne couvre pas ce qu'elle montre.
async function bienPlacee(page, cible) {
  const { width, height } = page.viewportSize();
  const a = await carte(page).boundingBox();
  assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.width <= width && a.y + a.height <= height, `dans la fenêtre : ${JSON.stringify(a)}`);
  if (!cible) return;
  const b = await page.locator(cible).boundingBox();
  assert.ok(a.y >= b.y + b.height || a.y + a.height <= b.y, "à côté de ce qu'elle montre");
  const c = await page.locator(".i42-tour-ring").boundingBox();
  assert.ok(Math.abs(b.x - c.x) < 2 && Math.abs(b.y - c.y) < 2 && Math.abs(b.width - c.width) < 2, "le contour suit la cible");
}

essai("tuto : trois cartes, puis plus jamais", { local: NEUF }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await carte(page).waitFor();
  assert.match(await texte(carte(page)), /Search everything.*1 \/ 3/);
  await bienPlacee(page, ".main-navbar-search .search-input");
  await photo(page, "1-recherche");
  await bouton(page, "Next").click();
  assert.match(await texte(carte(page)), /icon.*2 \/ 3/);
  await bienPlacee(page);
  await photo(page, "2-icone");
  await bouton(page, "Next").click();
  assert.match(await texte(carte(page)), /home is yours.*3 \/ 3/);
  await bienPlacee(page, ".i42-customize");
  await photo(page, "3-personnaliser");
  assert.equal(await debord(page), 0);
  await bouton(page, "Done").click();
  await jusqua(async () => !(await stockage.lire("local")).tour, "le tuto est oublié");
  await page.reload();
  await absente(page);
});

essai("tuto : « Skip » le ferme pour de bon, et dans tous les onglets", { local: NEUF }, async ({ ouvrir, stockage }) => {
  const un = await ouvrir(PROFIL);
  await carte(un).waitFor();
  const deux = await ouvrir(PROFIL);
  await carte(deux).waitFor();
  await bouton(deux, "Skip").click();
  await carte(un).waitFor({ state: "detached" });
  assert.equal((await stockage.lire("local")).tour, undefined);
});

essai("tuto : ignoré, il reprend où il en était, trois fois au plus", { local: NEUF }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await bouton(page, "Next").click();
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await carte(page).waitFor();
    assert.match(await texte(carte(page)), /2 \/ 3/);
  }
  await page.reload();
  await absente(page);
});

essai("tuto : la dernière carte ouvre « Customize »", { local: { tour: { shown: 0, step: 2 } } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await bouton(page, "Customize").click();
  await page.locator(".i42-toolbar").waitFor();
  assert.equal(await carte(page).count(), 0);
});

essai("tuto : rien après une mise à jour, sauf si on le redemande", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await absente(page);
  await page.evaluate(() => { location.hash = "#tour"; });
  await carte(page).waitFor();
  assert.equal(new URL(page.url()).hash, "");
});

essai("tuto : sur téléphone, il tient dans l'écran", { local: NEUF, sync: { lang: "de" } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL, { taille: ETROIT });
  await carte(page).waitFor();
  assert.match(await texte(carte(page)), /Symbol.*1 \/ 2/, "pas de barre de recherche : pas d'étape pour elle");
  await bienPlacee(page);
  await photo(page, "4-telephone");
  assert.equal(await debord(page), 0);
});

essai("v3 : la carte mène au réglage de l'intra", async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await carte(page).waitFor();
  assert.match(await texte(carte(page)), /You are on profile v3/);
  await bienPlacee(page);
  await photo(page, "5-v3");
  await bouton(page, "Show me").click();
  await page.waitForURL(REGLAGE);
});

essai("v3 : « Stay on v3 » n'est demandé qu'une fois", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(V3);
  await bouton(page, "Stay on v3").click();
  await jusqua(async () => (await stockage.lire("local")).v3?.stay, "le choix est gardé");
  await page.reload();
  await absente(page);
  await page.goto("about:blank");
  await page.goto(`${V3}#tour`); // redemandé depuis la fenêtre
  await carte(page).waitFor();
  await jusqua(async () => (await stockage.lire("local")).v3?.stay === false, "le « rester » est oublié");
  await page.reload();
  await carte(page).waitFor();
});

essai("v3 : rien pour qui se sert de l'ancien profil, ni extension éteinte", async ({ ouvrir, stockage }) => {
  const accueil = await ouvrir(PROFIL);
  await jusqua(async () => (await stockage.lire("local")).v3?.old, "l'ancien accueil est noté");
  await accueil.goto(V3);
  await absente(accueil);
  await stockage.regler("local", { v3: {} });
  await stockage.regler("sync", { on: false });
  await accueil.reload();
  await absente(accueil);
});

essai("réglage v3 : les deux boutons montrés l'un après l'autre, sans jamais cliquer", { intra: { surV3: true } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(REGLAGE);
  await carte(page).waitFor();
  assert.match(await texte(carte(page)), /Click this button.*1 \/ 2/);
  await bienPlacee(page, "#pv3-early-access-button-1");
  await photo(page, "6-reglage");
  await page.locator("#pv3-early-access-button-1").click();
  await page.waitForFunction(() => /2 \/ 2/.test(document.querySelector(".i42-tour")?.textContent));
  await page.waitForTimeout(500);
  await bienPlacee(page, "#pv3-early-access-button-2");
  await photo(page, "7-confirmation");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.confirme), undefined, "la personne confirme elle-même");
  await page.locator("#pv3-early-access-button-2").click();
  await jusqua(async () => (await stockage.lire("local")).v3?.left, "le départ est noté");
  await page.goto(V3); // le site met quelques minutes : on ne redemande pas de partir
  await carte(page).waitFor();
  assert.match(await texte(carte(page)), /old profile is coming back/);
  await photo(page, "8-attente");
});

essai("réglage v3 : rien si l'ancien profil est déjà là", async ({ ouvrir }) => absente(await ouvrir(REGLAGE)));

essai("fenêtre : la rubrique « Tour » des Réglages rouvre le tuto ou mène au réglage v3", async ({ ouvrir, contexte, stockage, popup }) => {
  const reglages = async (lang) => {
    await stockage.regler("sync", { lang });
    const page = await ouvrir(popup, { taille: { width: 320, height: 600 } });
    await page.locator("#tab-settings").click();
    await page.locator("#tour summary").click();
    return page;
  };
  for (const lang of ["de", "fr", "es", "pt", "it", "tr"]) {
    const page = await reglages(lang);
    assert.equal(await debord(page), 0, lang);
    for (const id of ["#tour-home", "#tour-v3"]) assert.ok(await page.locator(id).evaluate((n) => n.scrollWidth <= n.clientWidth && n.scrollHeight <= n.clientHeight + 1), `${lang} : ${id} tient dans son bouton`);
    await page.locator("#tour").scrollIntoViewIfNeeded();
    await photo(page, `9-fenetre-${lang}`);
    await page.close();
  }
  for (const [id, attendu] of [["#tour-home", /Search everything/], ["#tour-v3", /already on the old profile/]]) {
    const page = await reglages("en");
    const nouvel = contexte.waitForEvent("page");
    await page.locator(id).click();
    const onglet = await nouvel;
    await carte(onglet).waitFor();
    assert.match(await texte(carte(onglet)), attendu);
  }
});
