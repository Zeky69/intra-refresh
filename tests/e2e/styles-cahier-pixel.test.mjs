// Cahier, Riso, Fenêtres, Brut, Phosphore et Pixel : texte lisible avec toutes les couleurs, cartes à leur place, réglages qui passent devant.
import assert from "node:assert/strict";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const STYLES = ["cahier", "riso", "fenetres", "brut", "phosphore", "pixel"];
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
  const { left, width } = carte.getBoundingClientRect();
  return `${Math.round(left)} ${Math.round(width)}`;
}));

essai("texte lisible avec toutes les couleurs, en clair et en sombre ; cartes à leur place", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  const origine = await cartes(page);
  const soucis = [];
  for (const look of STYLES) for (const shade of ["dark", "light"]) {
    await stockage.regler("sync", { look, shade });
    await porte(page, look, shade === "light");
    soucis.push(...(await illisibles(page, COULEURS)).map((souci) => `${look} ${shade}, ${souci}`));
    assert.deepEqual(await cartes(page), origine, `${look} déplace des cartes`);
  }
  assert.deepEqual(soucis, []);
});

essai("les réglages passent devant le style : cartes unies, police et arrondis", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track").waitFor();
  const aspect = () => page.evaluate(() => {
    const { backgroundImage, boxShadow } = getComputedStyle(document.querySelector(".i42-track"));
    return { backgroundImage, boxShadow, police: getComputedStyle(document.querySelector(".i42-title")).fontFamily };
  });
  for (const look of STYLES) {
    await stockage.regler("sync", { look, tunes: {} });
    await porte(page, look, !["phosphore", "pixel"].includes(look));
    const avant = await aspect();
    if (look !== "cahier" && look !== "brut") assert.notEqual(avant.backgroundImage, "none", `${look} : le motif de la carte est dessiné`);
    await stockage.regler("sync", { tunes: { [look]: { cards: "flat", titles: "serif" } } });
    await jusqua(async () => (await aspect()).boxShadow === "none", `${look} : cartes unies`);
    const apres = await aspect();
    assert.equal(apres.backgroundImage, "none", look);
    assert.notEqual(apres.police, avant.police, look);
  }
});
