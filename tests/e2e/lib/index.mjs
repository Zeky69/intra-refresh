// Ouvre un vrai navigateur avec l'extension, devant le faux intra. Un navigateur par fichier de test, une page neuve par test.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { fauxIntra } from "./intra.mjs";
import { fauxServeur } from "./serveur.mjs";

const RACINE = resolve(process.env.I42_EXT || join(dirname(fileURLToPath(import.meta.url)), "../../.."));
const PAQUET = ["manifest.json", "_locales", "fonts", "icons", "src"]; // ce qui part dans l'extension publiée, rien d'autre
export const PROFIL = "https://profile.intra.42.fr";
export const PROJETS = "https://projects.intra.42.fr";
export const META = "https://meta.intra.42.fr";
const ORIGINES = [PROFIL, PROJETS, META, "https://shop.intra.42.fr", "https://elearning.intra.42.fr"];
export const LARGE = { width: 1440, height: 900 };
export const ETROIT = { width: 390, height: 844 };

// Aucune adresse n'est résolue : même une demande oubliée par le faux intra ne sort pas de l'ordinateur.
// I42_SANS_GPU=1 : comme une machine sans carte graphique (celles de GitHub), où le navigateur dessine la 3D avec le processeur.
const SANS_GPU = process.env.I42_SANS_GPU ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] : [];
const SANS_RESEAU = "--host-resolver-rules=MAP * ~NOTFOUND";

async function brancher(contexte, intra, serveur) {
  await contexte.route(/^https?:/, (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname.endsWith(".intra.42.fr")) return intra.traiter(route);
    if (hostname === "42intra.codeky.fr" || hostname === "localhost") return serveur.traiter(route);
    // Les icônes des raccourcis : seul GitHub en a une. Et un hébergeur d'images, pour les photos et bannières données par un lien.
    const { pathname } = new URL(route.request().url());
    if (hostname === "images.exemple.com") return pathname.endsWith(".gif") ? route.fulfill({ contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64") }) : route.fulfill({ contentType: "text/html", body: "<title>Une page</title>" });
    if (/^\/(favicon|icon|apple-touch-icon|apple-icon)\.\w+$/.test(pathname) && !/codeky\.fr$/.test(hostname)) return (hostname === "github.com" && pathname === "/favicon.svg") || (hostname === "recent.exemple.com" && pathname === "/icon.svg") /* l'outil de test bloque /favicon.ico */ ? route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="15" fill="#24292f"/></svg>' }) : route.fulfill({ status: 404, body: "" });
    if (hostname === "github.com") return route.fulfill({ contentType: "text/html", body: "<!DOCTYPE html><title>GitHub</title>" });
    if (hostname === "api.github.com") return route.fulfill({ status: 404, body: "{}" });
    intra.inconnues.push(`${route.request().method()} ${route.request().url()}`);
    return route.abort();
  });
}

// Les designs en 3D demandent une vraie carte graphique, comme l'extension : sans elle, une arrivée ne se joue pas et un cadre devient un anneau.
export const carteGraphique = (page) => page.evaluate(() => {
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  const info = gl?.getExtension("WEBGL_debug_renderer_info");
  if (/swiftshader|llvmpipe|software/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "")) return false; // le processeur fait semblant
  return Boolean(gl?.getExtension("EXT_color_buffer_float") || gl?.getExtension("EXT_color_buffer_half_float"));
});

// À appeler une fois en haut d'un fichier : const { essai } = navigateur();
// seconde(dossier) : prépare une deuxième copie de l'extension, installée en même temps que la première.
export function navigateur({ taille = LARGE, seconde } = {}) {
  const intra = fauxIntra();
  const serveur = fauxServeur();
  const dossier = mkdtempSync(join(tmpdir(), "i42-test-"));
  let contexte, outils, id, popup, erreurs = [];

  before(async () => {
    const extension = join(dossier, "extension");
    for (const nom of PAQUET) cpSync(join(RACINE, nom), join(extension, nom), { recursive: true });
    const copies = [extension];
    if (seconde) {
      copies.push(join(dossier, "seconde"));
      cpSync(extension, copies[1], { recursive: true });
      seconde(copies[1]);
    }
    contexte = await chromium.launchPersistentContext(join(dossier, "profil"), {
      channel: "chromium", headless: true, viewport: taille, reducedMotion: "reduce", colorScheme: "dark",
      args: [`--disable-extensions-except=${copies}`, `--load-extension=${copies}`, SANS_RESEAU, ...SANS_GPU],
    });
    await brancher(contexte, intra, serveur);
    contexte.setDefaultTimeout(8000);
    const travailleur = contexte.serviceWorkers()[0] ?? (await contexte.waitForEvent("serviceworker"));
    id = new URL(travailleur.url()).hostname;
    popup = `chrome-extension://${id}/${JSON.parse(readFileSync(join(extension, "manifest.json"), "utf8")).action.default_popup}`;
    // Relancer l'extension pendant son premier démarrage ferait échouer le chargement de ses fichiers : on attend qu'il soit fini.
    await travailleur.evaluate(async () => { while (self.registration.active?.state !== "activated") await new Promise((suite) => setTimeout(suite, 20)); });
    await collecter();
    // Une page de l'extension sans rien dedans : elle sert à lire et régler chrome.storage.
    outils = await contexte.newPage();
    await outils.goto(`chrome-extension://${id}/manifest.json`);
  });
  after(async () => {
    await contexte?.close();
    rmSync(dossier, { recursive: true, force: true, maxRetries: 3 });
  });

  const stockage = {
    lire: (zone, valeurs = null) => outils.evaluate(([z, v]) => chrome.storage[z].get(v), [zone, valeurs]),
    regler: (zone, valeurs) => outils.evaluate(([z, v]) => chrome.storage[z].set(v), [zone, valeurs]),
    vider: (zone) => outils.evaluate((z) => chrome.storage[z].clear(), zone),
    demander: (message) => outils.evaluate((m) => chrome.runtime.sendMessage(m), message), // comme le popup
  };

  function ecouter(page) {
    const noter = (texte) => { if (!/Failed to load resource|net::ERR_/.test(texte)) erreurs.push(`${new URL(page.url()).pathname} : ${texte}`); };
    page.on("pageerror", (erreur) => noter(erreur.stack || erreur.message));
    // Un fichier de l'extension qui manque : le navigateur le dit seulement ici.
    page.on("requestfailed", (demande) => { if (demande.url().startsWith("chrome-extension:") && !/ERR_ABORTED/.test(demande.failure()?.errorText)) erreurs.push(`fichier introuvable : ${new URL(demande.url()).pathname}`); });
    page.on("console", (message) => { if (message.type() === "error" || message.text().includes("Intra Refresh")) noter(message.text()); });
  }
  async function ouvrir(adresse, { taille: autre, attendre = "load" } = {}) {
    const page = await contexte.newPage();
    ecouter(page);
    if (autre) await page.setViewportSize(autre);
    if (adresse) await page.goto(adresse, { waitUntil: attendre });
    return page;
  }

  // Erreurs que le navigateur attribue à l'extension elle-même : service worker, popup, scripts de contenu.
  async function erreursExtension() {
    const page = await contexte.newPage();
    await page.goto("chrome://extensions");
    const trouvees = await page.evaluate((extension) => new Promise((fin) => {
      chrome.developerPrivate.getExtensionInfo(extension, ({ runtimeErrors = [], manifestErrors = [] }) => {
        chrome.developerPrivate.deleteExtensionErrors({ extensionId: extension }, () => fin([...manifestErrors, ...runtimeErrors].map((e) => `${e.source.split("/").slice(3).join("/")} : ${e.message}`)));
      });
    }), id);
    await page.close();
    return trouvees.filter((texte) => !/Failed to load resource/.test(texte));
  }
  // Sans ce réglage, Chrome ne garde pas les erreurs du service worker. L'extension est ensuite relancée, pour voir aussi celles de son démarrage.
  async function collecter() {
    const page = await contexte.newPage();
    await page.goto("chrome://extensions");
    await page.evaluate((extension) => new Promise((fin) => {
      chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true }, () => {
        chrome.developerPrivate.updateExtensionConfiguration({ extensionId: extension, errorCollection: true }, fin);
      });
    }), id);
    const relance = contexte.waitForEvent("serviceworker");
    await page.evaluate((extension) => chrome.developerPrivate.reload(extension, { failQuietly: true }), id);
    await relance;
    await page.close();
  }

  async function nettoyer() {
    for (const page of contexte.pages()) if (page !== outils) await page.close();
    intra.remettre();
    serveur.remettre();
    erreurs = [];
    await outils.evaluate(async () => { await chrome.storage.sync.clear(); await chrome.storage.local.clear(); });
    const cdp = await contexte.newCDPSession(outils);
    for (const origin of [...ORIGINES, `chrome-extension://${id}`]) await cdp.send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" });
    await cdp.detach();
  }

  // Un test : part d'un navigateur vide, puis échoue si l'extension a produit une erreur, écrit sur l'intra ou demandé une adresse inconnue.
  function essai(nom, options, corps) {
    if (typeof options === "function") [options, corps] = [{}, options];
    const { sync = {}, local = {}, intra: reglages = {}, ...suite } = options;
    test(nom, { timeout: 60000, ...suite }, async () => {
      await nettoyer();
      Object.assign(intra.reglages, reglages);
      await stockage.regler("sync", { lang: "en", ...sync });
      if (Object.keys(local).length) await stockage.regler("local", local);
      await corps({ ouvrir, intra, serveur, stockage, popup, contexte });
      assert.deepEqual([...new Set([...erreurs, ...(await erreursExtension())])], [], "aucune erreur ne vient de l'extension");
      assert.deepEqual(intra.envois, [], "rien n'est envoyé à l'intra");
      assert.deepEqual(intra.inconnues, [], "aucune adresse inattendue n'est demandée");
    });
  }
  return { essai };
}

// Le même intra, dans un navigateur sans l'extension : la page d'origine, pour comparer.
// attendre : un élément que la page pose après coup.
export async function sansExtension(adresse, reglages = {}, taille = LARGE, attendre = "") {
  const nu = await chromium.launch({ channel: "chromium", headless: true, args: [SANS_RESEAU] });
  try {
    const contexte = await nu.newContext({ viewport: taille, reducedMotion: "reduce", colorScheme: "dark" });
    const intra = fauxIntra();
    Object.assign(intra.reglages, reglages);
    await brancher(contexte, intra, fauxServeur());
    const page = await contexte.newPage();
    await page.goto(adresse);
    if (attendre) await page.locator(attendre).waitFor();
    return await aspect(page);
  } finally {
    await nu.close();
  }
}

// ---------- Ce que voit la personne ----------
// Chaque élément visible : son texte propre, sa place et ses couleurs.
export const aspect = (page) => page.evaluate(() => [...document.body.querySelectorAll("*")].flatMap((noeud) => {
  const boite = noeud.getBoundingClientRect();
  const style = getComputedStyle(noeud);
  if (!boite.width || !boite.height || style.visibility === "hidden" || noeud.matches("script, style")) return [];
  const texte = [...noeud.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join(" ").trim();
  return [[noeud.tagName, texte, ...[boite.x, boite.y, boite.width, boite.height].map(Math.round), style.color, style.backgroundColor, style.fontFamily].join(" | ")];
}));
// Pixels qui dépassent à droite de la fenêtre.
export const debord = (page) => page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth);
// L'adresse demandée par un onglet que l'extension vient d'ouvrir. Sa première demande part avant que le test puisse y répondre : l'onglet
// montre alors une page d'erreur, et « url() » ne dit la vraie adresse que si Chrome la recharge de lui-même. L'historique la donne toujours.
export async function adresseDemandee(onglet, attendue, quoi) {
  const cdp = await onglet.context().newCDPSession(onglet);
  return jusqua(async () => {
    const { entries, currentIndex } = await cdp.send("Page.getNavigationHistory");
    return attendue.test(entries[currentIndex]?.url) && entries[currentIndex].url;
  }, quoi);
}
// Attend qu'une condition devienne vraie, et dit laquelle n'est jamais arrivée.
export async function jusqua(condition, quoi, delai = 6000) {
  const fin = Date.now() + delai;
  let dernier;
  while (Date.now() < fin) {
    dernier = await condition();
    if (dernier) return dernier;
    await new Promise((suite) => setTimeout(suite, 50));
  }
  return assert.fail(`${quoi} (attendu ${delai} ms, dernière valeur : ${JSON.stringify(dernier)})`);
}
// Une vignette du panneau n'est dessinée qu'en approchant de l'écran (board/ui.js, lazy). Rend le dessin de chaque choix, après y avoir défilé.
export async function vignettes(page, choix) {
  const dessins = [];
  for (const lieu of await page.locator(choix).all()) {
    await lieu.evaluate((noeud) => noeud.scrollIntoView({ block: "center" }));
    dessins.push(await lieu.locator("svg").first().evaluate((noeud) => noeud.innerHTML));
  }
  return dessins;
}
export const texte = async (lieu) => (await lieu.innerText()).replace(/\s+/g, " ").trim();
