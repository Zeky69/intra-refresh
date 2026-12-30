// Pulsar, Jardin de sable, Kintsugi et les thèmes complets (Dragon, Temps figé, Déferlante, Exo-armure, Kitsune) : leurs matières sont des images de l'extension, chargées seulement si le style est choisi.
import assert from "node:assert/strict";
import { ETROIT, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const STYLES = ["pulsar", "sable", "kintsugi", "dragon", "eclats", "deferlante", "armure", "kitsune", "anime", "manga", "baleine", "phenix", "sakura", "koi", "oni"];
const COULEURS = ["#00babc", "#d4d4d8", "#3b82e0", "#e0524b", "#43a55a", "#ffe000", "#1a1a6e"];

const porte = (page, look, clair) => jusqua(() => page.evaluate(([l, c]) => {
  const { dataset, classList } = document.documentElement;
  return (dataset.i42Look ?? "") === l && classList.contains("i42-light") === c;
}, [look, clair]), `le style « ${look} » arrive`);

// Rend les couples texte / fond trop peu contrastés (moins de 4,5).
const illisibles = (page, couleurs) => page.evaluate((liste) => {
  const toile = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const html = document.documentElement;
  const temoin = document.body.appendChild(document.createElement("i"));
  const clarte = (variable) => {
    temoin.style.setProperty("color", `var(${variable})`, "important");
    toile.fillStyle = getComputedStyle(temoin).color;
    toile.fillRect(0, 0, 1, 1);
    const [r, v, b] = [...toile.getImageData(0, 0, 1, 1).data].map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * v + 0.0722 * b;
  };
  const rates = [];
  for (const couleur of liste) {
    html.style.setProperty("--i-seed", couleur);
    for (const [texte, fond] of [["--i-ink", "--i-card"], ["--i-ink", "--i-raise"], ["--i-soft", "--i-card"], ["--i-soft", "--i-bg"], ["--i-soft", "--i-raise"], ["--i-accent", "--i-card"], ["--i-on-accent", "--i-accent"], ["--i-good", "--i-card"], ["--i-bad", "--i-card"]]) {
      const [a, b] = [clarte(texte), clarte(fond)];
      const contraste = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (contraste < 4.5) rates.push(`${couleur} : ${texte} sur ${fond} = ${contraste.toFixed(2)}`);
    }
  }
  html.style.removeProperty("--i-seed");
  temoin.remove();
  return rates;
}, couleurs);

const cartes = (page) => page.evaluate(() => [...document.querySelectorAll(".profile-banner, .i42-track, .i42-friends, .boxed")].map((carte) => {
  const { left, top, width, height } = carte.getBoundingClientRect();
  return [left, top, width, height].map(Math.round);
}));
const deborde = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
// Les images du dossier looks que la page montre, et celles qui ne se chargent pas.
const images = (page) => page.evaluate(async () => {
  const vues = new Set();
  for (const noeud of document.querySelectorAll("html, .boxed, .i42-track, .i42-friends, .profile-banner, .search-input, .i42-line, .i42-step > i, .i42-skills i, .i42-days span")) for (const part of [undefined, "::before", "::after"]) {
    const { backgroundImage, borderImageSource } = getComputedStyle(noeud, part);
    for (const [, adresse] of `${backgroundImage} ${borderImageSource}`.matchAll(/url\("([^"]+images\/looks\/[^"]+)"\)/g)) vues.add(adresse);
  }
  const ratees = [];
  await Promise.all([...vues].map((adresse) => new Promise((fini) => { const image = new Image(); image.onload = fini; image.onerror = () => { ratees.push(adresse); fini(); }; image.src = adresse; })));
  return { vues: [...vues].map((adresse) => adresse.split("/").pop()), ratees };
});

essai("texte lisible avec toutes les couleurs, en clair et en sombre ; cartes à leur place", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  const origine = await cartes(page);
  const soucis = [];
  for (const look of STYLES) for (const shade of ["dark", "light"]) {
    await stockage.regler("sync", { look, shade });
    await porte(page, look, shade === "light");
    soucis.push(...(await illisibles(page, COULEURS)).map((souci) => `${look} ${shade}, ${souci}`));
    const ici = await cartes(page);
    ici.forEach((carte, i) => carte.forEach((n, k) => { if (Math.abs(n - origine[i][k]) > 8) soucis.push(`${look} ${shade} : la carte ${i} bouge (${origine[i]} → ${carte})`); }));
    if (await deborde(page) > 0) soucis.push(`${look} ${shade} : la page déborde`);
  }
  assert.deepEqual(soucis, []);
});

essai("chaque style ne montre que ses matières, dans la bonne teinte, et elles se chargent", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  assert.deepEqual((await images(page)).vues, [], "sans ces styles, aucune image");
  const debut = { pulsar: /^signal-/, sable: /^sable-/, kintsugi: /^(or|email)-/, dragon: /^dragon-/, eclats: /^eclats-/, deferlante: /^deferlante-/, armure: /^armure-/, kitsune: /^kitsune-/, anime: /^anime-/, manga: /^manga-/, baleine: /^baleine-/, phenix: /^phenix-/, sakura: /^sakura-/, koi: /^koi-/, oni: /^oni-/ };
  for (const look of STYLES) for (const shade of ["dark", "light"]) {
    await stockage.regler("sync", { look, shade });
    await porte(page, look, shade === "light");
    const { vues, ratees } = await images(page);
    assert.ok(vues.length > 0, `${look} ${shade} : la matière est là`);
    assert.deepEqual(ratees, [], look);
    assert.deepEqual(vues.filter((nom) => !debut[look].test(nom)), [], `${look} ne montre que ses images`);
    const autre = shade === "dark" ? /-(jour|clair)\./ : /-(nuit|sombre)\./;
    assert.deepEqual(vues.filter((nom) => autre.test(nom)), [], `${look} ${shade} ne montre pas l'autre teinte`);
  }
});

essai("les réglages passent devant le style : cartes unies, page unie", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  const aspect = () => page.evaluate(() => {
    const carte = getComputedStyle(document.querySelector(".i42-track")), fond = getComputedStyle(document.documentElement);
    return { carte: carte.backgroundImage, bord: carte.borderImageSource, crete: getComputedStyle(document.querySelector(".i42-track"), "::after").content, page: fond.backgroundImage, melange: fond.backgroundBlendMode };
  });
  for (const look of STYLES) {
    await stockage.regler("sync", { look, shade: "", tunes: {} });
    await jusqua(async () => (await page.evaluate(() => document.documentElement.dataset.i42Look)) === look, look);
    const avant = await aspect();
    assert.notEqual(avant.carte, "none", look);
    assert.notEqual(avant.page, "none", look);
    if (look === "sable") assert.match(avant.bord, /sable-(bord|mousse)/);
    if (look === "pulsar") assert.notEqual(avant.crete, "none");
    await stockage.regler("sync", { tunes: { [look]: { cards: "flat", page: "plain" } } });
    await jusqua(async () => (await aspect()).carte === "none", `${look} : cartes unies`);
    const apres = await aspect();
    assert.equal(apres.bord, "none", look);
    assert.equal(apres.crete, "none", look);
    assert.equal(apres.page, "none", look);
    assert.equal(apres.melange, "normal", look);
  }
});

essai("sur téléphone, rien ne dépasse ; et le retour à l'origine efface tout", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  await page.setViewportSize(ETROIT);
  const large = await deborde(page);
  for (const look of STYLES) {
    await stockage.regler("sync", { look });
    await jusqua(async () => (await page.evaluate(() => document.documentElement.dataset.i42Look)) === look, look);
    assert.ok(await deborde(page) <= large, `${look} ne fait pas déborder la page`);
  }
  await stockage.regler("sync", { look: "" });
  await jusqua(async () => page.evaluate(() => !document.documentElement.dataset.i42Look && getComputedStyle(document.querySelector(".i42-track")).borderImageSource === "none"), "retour à l'origine");
});
