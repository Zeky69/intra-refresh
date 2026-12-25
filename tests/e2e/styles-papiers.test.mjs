// Aquarelle, Journal, BD, Origami et Bonbon : texte lisible avec toutes les couleurs, cartes à leur place, réglages et cartes seules.
import assert from "node:assert/strict";
import { LARGE, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const STYLES = ["aquarelle", "journal", "bd", "origami", "bonbon"];
const COULEURS = ["#00babc", "#d4d4d8", "#3b82e0", "#e0524b", "#43a55a", "#ffe000", "#1a1a6e"];
const PAIRES = [["--i-ink", "--i-card"], ["--i-ink", "--i-raise"], ["--i-ink", "--i-bg"], ["--i-soft", "--i-card"], ["--i-soft", "--i-bg"], ["--i-soft", "--i-raise"], ["--i-accent", "--i-card"],
  ["--i-accent", "--i-bg"], ["--i-on-accent", "--i-accent"], ["--i-good", "--i-card"], ["--i-bad", "--i-card"]];

const porte = (page, look, clair) => jusqua(() => page.evaluate(([l, c]) => {
  const { dataset, classList } = document.documentElement;
  return dataset.i42Look === l && classList.contains("i42-light") === c;
}, [look, clair]), `le style « ${look} » arrive`);

// Rend les couples texte / fond trop peu contrastés (moins de 4,5).
const illisibles = (page) => page.evaluate(([couleurs, paires]) => {
  const toile = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const temoin = document.body.appendChild(document.createElement("i"));
  const clarte = (variable) => {
    temoin.style.setProperty("color", `var(${variable})`, "important");
    toile.fillStyle = getComputedStyle(temoin).color;
    toile.fillRect(0, 0, 1, 1);
    const [r, v, b] = [...toile.getImageData(0, 0, 1, 1).data].map((n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * v + 0.0722 * b;
  };
  const rates = [];
  for (const couleur of couleurs) {
    document.documentElement.style.setProperty("--i-seed", couleur);
    for (const [texte, fond] of paires) {
      const [a, b] = [clarte(texte), clarte(fond)];
      const contraste = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (contraste < 4.5) rates.push(`${couleur} : ${texte} sur ${fond} = ${contraste.toFixed(2)}`);
    }
  }
  document.documentElement.style.removeProperty("--i-seed");
  temoin.remove();
  return rates;
}, [COULEURS, PAIRES]);

const cartes = (page) => page.locator(".profile-banner, .i42-track, .boxed, .i42-friends").evaluateAll((liste) => liste.map((carte) => {
  const { x, y, width, height } = carte.getBoundingClientRect();
  return [x, y, width, height];
}));

essai("texte lisible avec toutes les couleurs, en clair et en sombre ; cartes à leur place, sans défilement de côté", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL, { taille: LARGE });
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const origine = await cartes(page);
  const soucis = [];
  for (const look of STYLES) for (const shade of ["dark", "light"]) {
    await stockage.regler("sync", { look, shade });
    await porte(page, look, shade === "light");
    soucis.push(...(await illisibles(page)).map((souci) => `${look} ${shade}, ${souci}`));
    const place = await cartes(page);
    assert.equal(place.length, origine.length);
    place.forEach((carte, i) => carte.forEach((valeur, j) => assert.ok(Math.abs(valeur - origine[i][j]) <= 8, `${look}, carte ${i} : ${origine[i]} puis ${carte}`)));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${look} : défilement de côté`);
  }
  assert.deepEqual(soucis, []);
});

essai("un fond de page choisi remplace celui du style, sans garder son mélange de couleurs", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  for (const look of ["aquarelle", "bd"]) {
    await stockage.regler("sync", { look, shade: "light", tunes: {} });
    await porte(page, look, true);
    const melange = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundBlendMode.split(", ").every((mode) => mode === "normal"));
    if (look === "aquarelle") assert.equal(await melange(), false, "les lavis se mélangent au papier");
    await stockage.regler("sync", { tunes: { [look]: { page: "dots" } } });
    await jusqua(() => page.evaluate(() => document.documentElement.dataset.i42Tune?.includes("page-dots")), "le réglage arrive");
    assert.ok(await melange(), look);
  }
});

const BLOCS = ["logtime", "marks", "milestone", "projects", "skills"];
essai("une carte peut porter le style seule : la page garde le sien", {
  sync: { look: "topo", "board-profile": BLOCS.map((id, i) => ({ id, x: (i % 2) * 12, y: Math.floor(i / 2) * 24, w: 12, h: 24, s: "classic", o: { skin: STYLES[i] } })) },
}, async ({ ouvrir }) => {
  const page = await ouvrir(`${PROFIL}/users/mlunaire`, { taille: LARGE });
  // Un détail propre à chaque style, repris dans skins.css pour la seule carte qui le porte.
  const DETAILS = { aquarelle: "difference|multiply", journal: "100% 5px", bd: "3px inset", origami: "23px 23px", bonbon: "100% 30px" };
  for (const [skin, detail] of Object.entries(DETAILS)) {
    await page.locator(`.i42-skin[data-i42-look="${skin}"]`).first().waitFor();
    const vu = await page.evaluate((nom) => {
      const carte = document.querySelector(`.i42-skin[data-i42-look="${nom}"]`);
      const { backgroundBlendMode, backgroundSize, boxShadow } = getComputedStyle(carte.querySelector(".boxed") ?? carte);
      return [backgroundBlendMode, backgroundSize, boxShadow].join(" ");
    }, skin);
    assert.match(vu, new RegExp(detail), skin);
  }
  assert.equal(await page.evaluate(() => document.documentElement.dataset.i42Look), "topo");
});
