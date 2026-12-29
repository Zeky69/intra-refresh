// Arrivée sur un profil : jouée une fois, elle laisse passer la souris, s'arrête au premier geste et ne laisse rien derrière elle.
import assert from "node:assert/strict";
import { AUTRE, MOI } from "../fixtures/monde.mjs";
import { PROFIL, carteGraphique, jusqua, navigateur, vignettes } from "./lib/index.mjs";

const { essai: essayer } = navigateur();
// Sans carte graphique, aucune arrivée ne se joue : il n'y a alors rien à vérifier ici.
const essai = (nom, reglages, fn) => essayer(nom, reglages, async (outils) => { if (await carteGraphique(await outils.ouvrir("about:blank"))) await fn(outils); });
essayer("sans carte graphique : la page s'affiche tout de suite, sans arrivée", { sync: { fx: { arrive: "reacteur" } } }, async ({ ouvrir }) => {
  if (await carteGraphique(await ouvrir("about:blank"))) return;
  const page = await ouvrirAnime(ouvrir, MIEN);
  await page.waitForLoadState("load");
  await page.waitForTimeout(700);
  assert.deepEqual(await page.evaluate(() => [document.querySelectorAll(".i42-arrive").length, "i42Arriving" in document.documentElement.dataset, "i42Signature" in document.documentElement.dataset]), [0, false, false]);
});
const CHOIX = ["papier", "kintsugi", "papillons", "dragon", "eclats", "deferlante", "armure", "kitsune", "anime", "manga", "baleine", "phenix", "sakura", "koi", "oni", "singularite", "mercure", "brasier", "cristal", "reacteur"];
const MIEN = `${PROFIL}/users/${MOI.login}`;
const couche = (page) => page.locator(".i42-arrive");
const CARTES = ".container-item.profile-item, .boxed, .i42-track";
// Ce qui resterait sur la page une fois l'arrivée finie.
const reste = (page) => page.evaluate((cartes) => {
  const nodes = [...document.querySelectorAll(cartes)];
  return {
    couche: document.querySelectorAll(".i42-arrive, [data-i42-arriving]").length,
    cartes: nodes.map((n) => { const s = getComputedStyle(n); return `${s.opacity} ${s.transform}`; }).filter((t) => t !== "1 none"),
    styles: nodes.filter((n) => /opacity|transform/.test(n.getAttribute("style") ?? "")).length,
    bouge: nodes.flatMap((n) => n.getAnimations()).filter((a) => a.constructor.name === "Animation").length,
  };
}, CARTES);
const RIEN = { couche: 0, cartes: [], styles: 0, bouge: 0 };
const anime = (page) => page.emulateMedia({ reducedMotion: "no-preference" });
async function ouvrirAnime(ouvrir, adresse, jouee = false) {
  const page = await ouvrir();
  await anime(page);
  // Note toute couche posée, même très courte.
  await page.addInitScript(() => { window.vues = []; new MutationObserver((list) => { for (const { addedNodes } of list) for (const n of addedNodes) if (n.classList?.contains("i42-arrive")) { window.vues.push(n.className); console.log("arrivée posée"); } }).observe(document, { childList: true, subtree: true }); });
  await Promise.all([jouee && attendre(page), page.goto(adresse, { waitUntil: "commit" })]);
  return page;
}
// Sans rien demander à la page : pour le navigateur, l'interroger compte comme un geste de la personne, et un geste annule l'arrivée.
const attendre = (page) => page.waitForEvent("console", { predicate: (m) => m.text() === "arrivée posée", timeout: 6000 });
const vues = (page) => page.evaluate(() => window.vues);

essai("chaque arrivée se joue une fois, laisse passer la souris et ne laisse rien", { sync: { fx: { arrive: "mercure", arriveSpeed: 200 } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrirAnime(ouvrir, "about:blank");
  for (const [i, nom] of CHOIX.entries()) {
    await stockage.regler("sync", { fx: { arrive: nom, arriveSpeed: 200 } });
    await Promise.all([attendre(page), page.goto(MIEN, { waitUntil: "commit" })]);
    await page.locator(`.i42-arrive.a-${nom} canvas`).waitFor({ state: "attached" });
    const devant = await page.evaluate(() => document.elementsFromPoint(innerWidth / 2, innerHeight / 2).some((n) => n.closest(".i42-arrive")));
    assert.equal(devant, false, `${nom} ne prend pas la souris`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nom} : pas de défilement horizontal`);
    if (i % 2) { await page.waitForTimeout(150); await page.keyboard.press("j"); } // une fois sur deux, coupée en route
    await couche(page).waitFor({ state: "detached", timeout: 4500 });
    assert.deepEqual(await reste(page), RIEN, `${nom} ne laisse rien`);
  }
});

essai("cachée avant le premier affichage, un clic la termine et atteint son lien", { sync: { fx: { arrive: "mercure", arriveSpeed: 40 } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrirAnime(ouvrir, MIEN, true);
  await page.locator(".i42-arrive canvas").waitFor({ state: "attached" });
  await page.waitForLoadState("load");
  await page.evaluate(() => { const a = document.createElement("a"); a.href = "#ici"; a.textContent = "lien"; a.id = "essai"; a.style.cssText = "position:absolute;left:40px;top:300px;z-index:9"; document.querySelector(".container-item.profile-item").append(a); });
  await page.mouse.click(50, 310); // sa place une fois la carte posée
  await jusqua(() => new URL(page.url()).hash === "#ici", "le clic atteint le lien");
  assert.deepEqual(await reste(page), RIEN);
  // Changer la couleur ou le choix ne la rejoue pas.
  await stockage.regler("sync", { fx: { arrive: "cristal", arriveColor: "#e0574f" } });
  await page.waitForTimeout(400);
  assert.equal((await vues(page)).length, 1, "une seule fois par ouverture");
  // Une touche et la molette aussi.
  for (const geste of [() => page.keyboard.press("j"), () => page.mouse.wheel(0, 60)]) {
    await Promise.all([attendre(page), page.goto(`${MIEN}?${Math.random()}`, { waitUntil: "load" })]);
    await page.locator(".i42-arrive canvas").waitFor({ state: "attached" });
    await page.waitForTimeout(200); // l'élan d'avant le chargement ne compte pas
    await geste();
    await couche(page).waitFor({ state: "detached", timeout: 400 });
  }
});

essai("elle part dès l'affichage, dure moins de 2 secondes, et ⌘ seule ne la coupe pas", { sync: { fx: { arrive: "mercure" } } }, async ({ ouvrir }) => {
  const page = await ouvrirAnime(ouvrir, MIEN, true);
  await couche(page).waitFor({ state: "attached" });
  const debut = Date.now();
  await page.keyboard.press("Meta");
  await page.waitForTimeout(300);
  assert.equal(await couche(page).count(), 1, "toujours là après ⌘");
  await couche(page).waitFor({ state: "detached" });
  assert.ok(Date.now() - debut < 2600, `${Date.now() - debut} ms`); // 1,5 s, plus la marge d'une machine chargée
  assert.deepEqual(await reste(page), RIEN);
});

essai("page lente : elle attend la fin des gros calculs, cachée, puis se joue en entier", { sync: { fx: { arrive: "mercure" } } }, async ({ ouvrir }) => {
  const page = await ouvrir();
  await anime(page);
  // Comme le vrai intra : la page se bloque plusieurs fois en se chargeant.
  await page.addInitScript(() => {
    window.temps = {};
    document.addEventListener("DOMContentLoaded", () => {
      let n = 0;
      const bloc = () => { const fin = performance.now() + 140; while (performance.now() < fin); window.temps.calme = performance.now(); if (++n < 8) setTimeout(bloc, 25); };
      setTimeout(bloc, 30);
    });
    const suivre = () => {
      const scene = document.querySelector(".i42-arrive");
      if (scene) window.temps.pose ??= performance.now();
      if (scene?.style.background === "none") window.temps.debut ??= performance.now(); // le fond uni s'en va à la première image
      if (!scene && window.temps.pose) window.temps.fin ??= performance.now();
      requestAnimationFrame(suivre);
    };
    suivre();
  });
  await page.goto(MIEN, { waitUntil: "commit" });
  await page.waitForTimeout(6000);
  const { pose, calme, debut, fin } = await page.evaluate(() => window.temps);
  assert.ok(pose < calme && debut > calme, `posée à ${pose}, page calme à ${calme}, partie à ${debut}`);
  assert.ok(fin - debut > 1200, `jouée en entier : ${fin - debut} ms`);
  assert.deepEqual(await reste(page), RIEN);
});

essai("choisie bien après l'affichage, elle ne passe pas par-dessus la page", { sync: {} }, async ({ ouvrir, stockage }) => {
  const page = await ouvrirAnime(ouvrir, MIEN);
  await page.waitForLoadState("load");
  await page.waitForTimeout(900);
  await stockage.regler("sync", { fx: { arrive: "mercure" } });
  await page.waitForTimeout(500);
  assert.deepEqual(await vues(page), []);
});

essai("au plus lent, la page est libre 4 secondes après son départ, au plus", { sync: { fx: { arrive: "reacteur", arriveSpeed: 40 } } }, async ({ ouvrir }) => {
  const page = await ouvrirAnime(ouvrir, MIEN, true);
  await couche(page).waitFor({ state: "attached" });
  await page.waitForFunction(() => document.querySelector(".i42-arrive")?.style.background === "none");
  const debut = Date.now();
  await couche(page).waitFor({ state: "detached" });
  assert.ok(Date.now() - debut < 4000, `${Date.now() - debut} ms`);
  assert.deepEqual(await reste(page), RIEN);
});

essai("mouvement réduit, accueil ou profil de quelqu'un qui n'a rien choisi : jamais jouée", { sync: { fx: { arrive: "mercure" } } }, async ({ ouvrir }) => {
  for (const [adresse, calme] of [[MIEN, true], [`${PROFIL}/`, false], [`${PROFIL}/users/${AUTRE.login}`, false]]) {
    const page = await ouvrirAnime(ouvrir, "about:blank");
    if (calme) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(adresse);
    await page.waitForTimeout(700);
    assert.deepEqual(await vues(page), [], adresse);
  }
});

essai("chez quelqu'un qui partage son profil : la sienne, une fois, dès que sa réponse arrive", { sync: { fx: { arrive: "mercure" } } }, async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, { v: 1, skin: { look: "", fx: { arrive: "cristal", arriveSpeed: 200 } } });
  for (const visite of ["première", "deuxième"]) {
    const page = await ouvrirAnime(ouvrir, `${PROFIL}/users/${AUTRE.login}`, true);
    await couche(page).waitFor({ state: "detached", timeout: 4500 });
    await page.waitForTimeout(400);
    const jouees = await vues(page);
    assert.ok(jouees.length === 1 && jouees[0].includes("a-cristal"), `${visite} visite : ${jouees}`);
    assert.deepEqual(await reste(page), RIEN);
    await page.close();
  }
});

essai("chez quelqu'un qui partage : une réponse qui tarde un peu ne la fait pas manquer", { sync: {} }, async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, { v: 1, skin: { look: "", fx: { arrive: "cristal", arriveSpeed: 200 } } });
  serveur.retard = 450; // deux demandes à la suite : la liste, puis le profil
  const page = await ouvrirAnime(ouvrir, `${PROFIL}/users/${AUTRE.login}`, true);
  await couche(page).waitFor({ state: "detached", timeout: 4500 });
  assert.deepEqual(await reste(page), RIEN);
});

essai("dans « Customize » : choisir la joue, « Play it again » la rejoue", { sync: {} }, async ({ ouvrir }) => {
  const page = await ouvrirAnime(ouvrir, MIEN);
  await page.locator(".i42-customize").click();
  await page.locator(".i42-toolbar").getByRole("button", { name: "Effects" }).click();
  await page.locator('[data-key="fx-tab-arrive"]').click();
  assert.equal((await vignettes(page, '[data-key^="fx-arrive-"]')).length, CHOIX.length + 1);
  await page.locator('[data-key="fx-arrive-reacteur"]').click();
  await jusqua(async () => (await vues(page)).length === 1, "un aperçu");
  await couche(page).waitFor({ state: "detached", timeout: 4500 });
  await page.waitForTimeout(300);
  assert.equal((await vues(page)).length, 1, "pas en boucle");
  await page.locator('[data-key="arrive-again"]').click();
  await jusqua(async () => (await vues(page)).length === 2, "rejouée");
  assert.deepEqual((await vues(page)).map((c) => c.includes("a-reacteur")), [true, true]);
});
