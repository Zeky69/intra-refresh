// Visuels des README, images de partage et icônes de l'extension, dessinés avec la même marque que le site (server/marque.js).
//   node scripts/visuels.mjs
// Les PNG (icons/*.png, server/public/icon.png, server/public/partage*.png) sont des rendus de icons/icon.svg et de docs/assets/partage*.svg.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LANGS, textsOf } from "../server/langues.js";
import { ICONS, MARK, REST, SEAM, SIGNATURE, TONES, still } from "../server/marque.js";

const root = new URL("../", import.meta.url);
const write = (path, text) => writeFileSync(new URL(path, root), text);
const [N0, N1, N2, N3] = TONES;
const MIST = "#a9d6d5";
const font = readFileSync(new URL("server/public/fonts/host-grotesk-latin.woff2", root)).toString("base64");
const FACE = `@font-face{font-family:"Host Grotesk";font-weight:300 800;src:url(data:font/woff2;base64,${font}) format("woff2")}text{font-family:"Host Grotesk",system-ui,-apple-system,"Segoe UI",sans-serif}`;

// ---------- Logo et pictos ----------
const LOGO = still(MARK, { rest: REST, line: 54, label: "Intra Refresh" });
for (const path of ["icons/icon.svg", "server/public/icon.svg"]) write(path, LOGO);
mkdirSync(new URL("docs/assets/pictos/", root), { recursive: true });
for (const name of ["styles", "board", "clusters", "graph", "sync", "play"]) write(`docs/assets/pictos/${name}.svg`, still(ICONS[name], { label: "" }));

// ---------- Bannière : le trait traverse l'image et écrit 42 ----------
function banner({ width, height, scale, x, y, corner, words, label = textsOf("fr").title }) {
  const far = [1500, 1220, 970, 750, 560, 400, 280].map((w, i) => `<use href="#m" stroke="${N1}" stroke-opacity="${(0.07 + i * 0.035).toFixed(3)}" stroke-width="${w}"/>`).join("");
  const lines = [[N1, 190], [N2, 146], [N3, 102], ["#fff", 54]];
  const drawn = lines.map(([color, w], i) => `${i === 3 ? `<path d="${REST}" stroke="${N3}" stroke-width="70"/><path d="${SEAM}" stroke="${N3}" stroke-width="36"/>` : ""}<use href="#s" stroke="${color}" stroke-width="${w}"/>`).join("");
  // Le trait va d'un bord à l'autre de l'image.
  const left = Math.round(-x / scale - 120), right = Math.round((width - x) / scale + 120);
  const line = SIGNATURE.replace(/^M-?\d+/, `M${left}`).replace(/H\d+$/, `H${right}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}"><style>${FACE}</style><defs><clipPath id="c"><rect width="${width}" height="${height}" rx="${corner}"/></clipPath><path id="m" d="${MARK}"/><path id="s" d="${line}"/></defs><g clip-path="url(#c)"><rect width="${width}" height="${height}" fill="${N0}"/><g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke-linecap="round" stroke-linejoin="round">${far}${drawn}</g>${words}</g></svg>\n`;
}
const words = (x, y, size, sub, phrase = textsOf("fr").heroTitle) => `<text x="${x}" y="${y}" fill="#fff" font-size="${size}" font-weight="750" letter-spacing="${(-size * 0.028).toFixed(1)}">Intra Refresh</text><text x="${x + 3}" y="${y + size * 0.62}" fill="${MIST}" font-size="${sub}" font-weight="500" letter-spacing="-.3">${phrase}</text>`;
// Le français n'a pas de suffixe ; les autres langues ont le leur (partage-en.svg).
for (const lang of LANGS) {
  const { title: label, heroTitle } = textsOf(lang);
  const end = lang === "fr" ? "" : `-${lang}`;
  if (lang === "fr" || lang === "en") write(`docs/assets/banniere${end}.svg`, banner({ width: 1280, height: 440, scale: 0.72, x: 830, y: 34, corner: 36, words: words(72, 164, 98, 31, heroTitle), label }));
  write(`docs/assets/partage${end}.svg`, banner({ width: 1200, height: 630, scale: 0.98, x: 640, y: 92, corner: 0, words: words(72, 200, 92, 34, heroTitle), label }));
}
// Image promo du Chrome Web Store (440 × 280), à exporter en PNG.
write("docs/assets/promo.svg", banner({ width: 440, height: 280, scale: 0.36, x: 236, y: 62, corner: 0, words: words(28, 84, 34, 14) }));

// ---------- Séparation ----------
const wave = "M-40 52C160 52 260 26 480 30S880 66 1060 62S1260 38 1320 36";
write("docs/assets/trait.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="92" viewBox="0 0 1280 92" aria-hidden="true"><g fill="none">${[[N1, 46], [N2, 34], [N3, 22], ["#fff", 9]].map(([color, w]) => `<path d="${wave}" stroke="${color}" stroke-width="${w}"/>`).join("")}</g></svg>\n`);

// ---------- Boutons : une pastille et ses halos ----------
const DOWN = "M12 3v12M6.500 9.500 12 15l5.500-5.500M4 21h16";
const button = (file, width, title, sub, icon, main) => {
  const [ground, ink, soft, rings] = main ? ["#fff", N0, "#35595b", [N1, N2, N3]] : [N0, "#fff", MIST, [N1, N2, N1]];
  write(`docs/assets/${file}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="76" viewBox="0 0 ${width} 76" role="img" aria-label="${title}"><style>${FACE}</style>${rings.map((color, i) => `<rect x="${i * 4}" y="${i * 4}" width="${width - i * 8}" height="${76 - i * 8}" rx="${38 - i * 4}" fill="${color}"/>`).join("")}<rect x="12" y="12" width="${width - 24}" height="52" rx="26" fill="${ground}"/><path transform="translate(32 26)" d="${icon}" fill="none" stroke="${main ? N0 : N3}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="70" y="36" fill="${ink}" font-size="17" font-weight="750" letter-spacing="-.3">${title}</text><text x="70" y="53" fill="${soft}" font-size="12.500" font-weight="550">${sub}</text></svg>\n`);
};
button("btn-download-zip", 300, "Télécharger l'extension", "Chrome, Brave, Edge, Opera (.zip)", DOWN, true);
button("btn-download-firefox", 294, "Télécharger pour Firefox", "Firefox 146 ou plus récent (.zip)", DOWN, true);
button("btn-chrome-web-store", 300, "Ajouter à Chrome", "Aussi pour Brave, Edge et Opera", DOWN, true);
button("btn-download-crx", 276, "Paquet auto-MAJ (.crx)", "Linux / Chromium (postes 42)", "M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10", false);
button("btn-releases", 256, "Toutes les versions", "Notes de version et archives", "M4 5h16M4 12h16M4 19h10", false);
// Les mêmes pour README.en.md.
button("btn-chrome-web-store-en", 300, "Add to Chrome", "Also for Brave, Edge and Opera", DOWN, true);
button("btn-download-zip-en", 300, "Download the extension", "Chrome, Brave, Edge, Opera (.zip)", DOWN, true);
button("btn-download-firefox-en", 294, "Download for Firefox", "Firefox 146 or newer (.zip)", DOWN, true);
button("btn-download-crx-en", 276, "Auto-updating (.crx)", "Linux / Chromium (42 campus)", "M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10", false);
button("btn-releases-en", 256, "All versions", "Release notes and archives", "M4 5h16M4 12h16M4 19h10", false);
