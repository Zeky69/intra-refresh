// Passer du .zip à la version du Chrome Web Store sans rien perdre, et sans que les deux versions se gênent.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur({ taille: { width: 320, height: 800 } });
const { version } = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8"));
const SORTIE = { version, tag: `v${version}`, url: "https://github.com/Zeky69/intra-refresh/releases", download: "", crx: "", notes: "", at: "" };
const annonce = (plus) => ({ local: { update: { ...SORTIE, etag: "", dismissed: "", checkedAt: Date.now(), ...plus } } });
const COMPTE = { token: "jeton", login: "jdupont", at: 1, rev: 3, seen: {}, public: false };

essai("le Store a cette version : la fenêtre propose d'y passer, et « Plus tard » suffit à la faire taire", annonce({ store: version }), async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(popup);
  await page.getByText("Switch to the Store version").filter({ visible: true }).waitFor();
  assert.ok(await page.evaluate(() => document.body.offsetHeight <= 600), "la fenêtre tient dans la hauteur permise");
  await page.locator("#move-later").click();
  await page.locator("#move-card").waitFor({ state: "hidden" });
  assert.equal((await stockage.lire("local")).update.storeLater, version);
});

essai("le Store est en retard sur cette version : rien n'est proposé", annonce({ store: "1.0.0" }), async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup);
  await page.locator("#looks button").first().waitFor();
  assert.equal(await page.locator("#move-card").isVisible(), false);
});

essai("une version plus récente existe : un seul encart, celui du Store", annonce({ version: "99.0.0", store: "99.0.0" }), async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup);
  await page.locator("#move-card").waitFor();
  assert.equal(await page.locator("#update").isVisible(), false);
  await page.locator("#move-later").click();
  await page.locator("#update").waitFor(); // le .zip reste possible
});

essai("la version du Store vient du serveur", async ({ ouvrir, popup, serveur, stockage }) => {
  serveur.repondre("GET /api/update", { ...SORTIE, store: version });
  await stockage.demander({ i42: "checkUpdate", force: true });
  assert.equal((await stockage.lire("local")).update.store, version);
  const page = await ouvrir(popup);
  await page.locator("#move-card").waitFor();
});

essai("sans compte : retirer cette version attend que le fichier soit enregistré", { sync: { look: "papier" }, local: { boardNotes: { "notes-moi": "du lait" } } }, async ({ ouvrir, popup }) => {
  const page = await ouvrir(`${popup}?store`, { taille: { width: 1000, height: 900 } });
  const retirer = page.getByRole("button", { name: "Remove this version" });
  await page.getByText("Sign in with 42 to keep them").waitFor();
  assert.equal(await retirer.isDisabled(), true);
  const [fichier] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Back up everything" }).click()]);
  assert.match(readFileSync(await fichier.path(), "utf8"), /du lait/);
  await page.getByText("File saved").waitFor();
  assert.equal(await retirer.isDisabled(), false);
  assert.match(await texte(page.locator("#move-steps")), /Settings › Backup › Open a file/);
  // Le navigateur de test ne peut pas ouvrir le vrai Store ni se retirer l'extension : on regarde ce qui est demandé.
  await page.evaluate(() => {
    window.demandes = [];
    chrome.tabs.create = async ({ url }) => { window.demandes.push(url); };
    chrome.management.uninstallSelf = async (options) => { window.demandes.push(options); };
  });
  await page.getByRole("button", { name: "Open the Chrome Web Store" }).click();
  await retirer.click();
  assert.deepEqual(await page.evaluate(() => window.demandes), ["https://chromewebstore.google.com/detail/intra-refresh/kghacgoengjdfhnpkjieeemmeelpokjl", { showConfirmDialog: true }]);
});

const SYNCHRO = () => ({ login: "jdupont", rev: 4, values: {}, public: false, pictures: {} });
essai("avec un compte : rien à sauvegarder, tout est déjà sur le serveur", { local: { account: COMPTE } }, async ({ ouvrir, popup, serveur }) => {
  serveur.repondre("POST /api/sync", SYNCHRO);
  const page = await ouvrir(`${popup}?store`, { taille: { width: 1000, height: 900 } });
  await page.getByText("already on your 42 account (jdupont)").waitFor();
  assert.ok(serveur.demandes.includes("POST /api/sync"), "les derniers changements sont partis");
  assert.equal(await page.locator("#move-steps li").count(), 3);
  assert.equal(await page.getByRole("button", { name: "Back up everything" }).filter({ visible: true }).count(), 0);
  assert.equal(await page.getByRole("button", { name: "Remove this version" }).isDisabled(), false);
  assert.match(await texte(page.locator("#move-steps")), /sign in with 42/);
});

essai("connecté depuis le guide : l'étape des réglages disparaît", async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(`${popup}?store`, { taille: { width: 1000, height: 900 } });
  await page.getByText("Sign in with 42 to keep them").waitFor();
  await stockage.regler("local", { account: { token: "jeton", login: "jdupont", rev: 0, seen: {}, pending: false } });
  await page.waitForTimeout(200);
  assert.equal(await page.locator("#move-steps li").count(), 4, "la première synchronisation n'est pas finie");
  await stockage.regler("local", { account: { ...COMPTE, at: Date.now(), error: "" } });
  await page.getByText("already on your 42 account (jdupont)").waitFor();
  assert.equal(await page.locator("#move-steps li").count(), 3);
});

essai("avec un compte mais sans serveur : le fichier devient nécessaire", { local: { account: COMPTE } }, async ({ ouvrir, popup, serveur }) => {
  serveur.enPanne = true;
  const page = await ouvrir(`${popup}?store`, { taille: { width: 1000, height: 900 } });
  await page.getByText("Sign in with 42 to keep them").waitFor();
  assert.equal(await page.getByRole("button", { name: "Remove this version" }).isDisabled(), true);
});

essai("sept langues : le guide est traduit et rien ne déborde, même sur un écran étroit", annonce({ store: version }), async ({ ouvrir, popup, stockage }) => {
  const vus = new Set();
  for (const lang of ["fr", "en", "es", "pt", "de", "it", "tr"]) {
    await stockage.regler("sync", { lang });
    for (const adresse of [`${popup}?store`, popup]) {
      const page = await ouvrir(adresse);
      await jusqua(() => page.evaluate((l) => document.documentElement.lang === l && (location.search !== "?store" || document.querySelectorAll("#move-steps button").length === 4), lang).catch(() => false), `guide en « ${lang} »`);
      const lu = await texte(page.locator(adresse === popup ? "#move-card" : "#move"));
      assert.doesNotMatch(lu, /undefined|=>|\$\{/, lang);
      vus.add(lu);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#move *, #move-card *")].filter((n) => n.clientWidth && n.scrollWidth > n.clientWidth + 1).map((n) => n.textContent.trim().slice(0, 40))), [], lang);
      await page.close();
    }
  }
  assert.equal(vus.size, 14);
});

// La page affichée après la connexion : l'ancienne version, qui n'a rien demandé, laisse son tour à la nouvelle.
const PAGE = '<!DOCTYPE html><div id="i42-connect" data-code="abc"><h1>Hello</h1></div>';
essai("connexion : une version qui n'a rien demandé ne prend pas le code tout de suite", async ({ ouvrir, contexte }) => {
  await contexte.route("https://42intra.codeky.fr/auth/callback*", (route) => route.fulfill({ contentType: "text/html", body: PAGE }));
  const page = await ouvrir("https://42intra.codeky.fr/auth/callback?code=x");
  await page.waitForTimeout(500);
  assert.equal(await page.locator("#i42-connect").getAttribute("data-code"), "abc", "le code est encore là pour l'autre version");
  await page.getByText("This sign-in has expired").waitFor(); // seule, elle finit par expliquer
});
