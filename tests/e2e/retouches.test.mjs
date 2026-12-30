// Finitions du profil : le blanc reste blanc, un effet peut rester figé, une couleur se choisit en glissant, une image se recadre.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import "../../src/shared/clean.js";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const BARRE = { name: /^Customize your/ };
const carte = (s, o) => [{ id: "banner", x: 0, y: 0, w: 24, h: 28, s, ...(o ? { o } : {}) }];
const profil = (fx, o, s = "center") => ({ sync: { profileStyle: { look: "", fx }, "board-profile": carte(s, o) } });
const barre = (page, nom) => page.getByRole("toolbar", BARRE).getByRole("button", { name: nom, exact: true });
async function regler(ouvrir, onglet) {
  const page = await ouvrir(MIEN);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.locator(".i42-view.w-banner").waitFor();
  await page.locator(".i42-customize").click();
  await page.locator('[data-i42-card="banner"] .i42-grip').press("Enter");
  await page.locator(`[data-key="part-${onglet}"]`).click();
  return page;
}
const bouge = (page, ou) => page.evaluate((ou) => [...document.querySelectorAll(ou)].flatMap((n) => n.getAnimations({ subtree: true })).filter((a) => a.effect.getComputedTiming().iterations === Infinity).length, ou);

// ---------- Blanc ----------
essai("un nom Néon en blanc est blanc, pas rose", profil({ name: "neon", nameColor: "#ffffff" }), async ({ ouvrir }) => {
  const page = await ouvrir(MIEN);
  await page.locator(".v-name .i42-nameink").waitFor();
  const teintes = await page.locator(".v-name .i42-nameink").evaluate((node) => {
    const style = getComputedStyle(node), pen = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
    const words = `${style.color} ${style.webkitTextFillColor} ${style.textShadow} ${style.filter}`;
    return (words.match(/(?:rgba?|oklch|oklab|color)\([^)]*\)/g) ?? []).map((color) => {
      pen.clearRect(0, 0, 1, 1); pen.fillStyle = color; pen.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
      return a < 40 ? 0 : Math.max(r, g, b) - Math.min(r, g, b);
    });
  });
  assert.ok(teintes.length > 1, "le néon a une lueur");
  assert.ok(Math.max(...teintes) <= 6, `aucune teinte : ${teintes}`);
});

// ---------- Figé ----------
essai("le nom : Still arrête le clignotement, et c'est gardé", profil({ name: "neon" }), async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir, "name");
  assert.ok(await bouge(page, ".v-name"), "au départ, il clignote");
  await page.locator('[data-key="fx-nameStill-true"]').click();
  assert.equal(await bouge(page, ".v-name"), 0);
  assert.equal(await page.locator(".v-name .i42-nameink").first().evaluate((n) => getComputedStyle(n).opacity), "1", "le néon reste allumé");
  await barre(page, "Undo").click();
  assert.ok(await bouge(page, ".v-name"), "Undo le ranime");
  await page.locator('[data-key="fx-nameStill-true"]').click();
  await barre(page, "Done").click();
  await jusqua(async () => (await stockage.lire("sync")).profileStyle.fx.nameStill === true, "c'est enregistré");
  await page.reload();
  await page.locator(".v-name .i42-nameink").first().waitFor();
  assert.equal(await bouge(page, ".v-name"), 0);
});

essai("la bannière et le cadre se figent chacun de son côté", profil({ cover: "vagues", frame: "flammes" }), async ({ ouvrir }) => {
  const page = await regler(ouvrir, "banner");
  await jusqua(() => bouge(page, ".i42-cover"), "la bannière bouge");
  await page.locator('[data-key="fx-coverStill-true"]').click();
  await jusqua(async () => (await bouge(page, ".i42-cover")) === 0, "la bannière est figée");
  assert.equal(await page.locator('[data-key="fx-coverSpeed"]').count(), 0, "plus de vitesse à régler");
  assert.ok(await bouge(page, ".i42-portrait"), "le cadre bouge encore");
  await page.locator('[data-key="part-photo"]').click();
  await page.locator('[data-key="fx-frameStill-true"]').click();
  await jusqua(async () => (await bouge(page, ".i42-portrait")) === 0, "le cadre est figé");
});

essai("une barre et un bord de carte se figent", profil({}, { bar: "feu", edge: "feu" }), async ({ ouvrir }) => {
  const page = await regler(ouvrir, "level");
  assert.ok(await bouge(page, ".v-bar"));
  await page.locator('[data-key="field-barStill-true"], [data-key="barStill-true"]').first().click();
  assert.equal(await bouge(page, ".v-bar"), 0);
  assert.ok(await bouge(page, ".i42-edge"), "le bord bouge encore");
});

essai("un effet qui ne bouge pas n'a pas de choix", profil({ name: "evide", cover: "cretes" }), async ({ ouvrir }) => {
  const page = await regler(ouvrir, "banner");
  assert.equal(await page.locator('[data-key="fx-coverStill-true"]').count(), 0);
});

// ---------- Palette ----------
essai("glisser dans la palette : la page suit, une seule annulation, la dernière couleur reste", profil({ name: "neon", nameColor: "#3b82e0" }), async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir, "name");
  const vues = await page.locator('[data-key="fx-nameColor-custom"]').evaluate(async (input) => {
    const seen = new Set();
    for (let i = 0; i < 40; i++) {
      input.value = `#${(0x20 + i * 4).toString(16)}8040`;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await new Promise(requestAnimationFrame);
      seen.add(getComputedStyle(document.querySelector(".v-name")).getPropertyValue("--n-color"));
    }
    input.value = "#112233";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return seen.size;
  });
  // Sans carte graphique (GitHub), une image coûte cher et l'aperçu en saute exprès (gentle.js) : il doit suivre, pas tout montrer.
  assert.ok(vues > 4, `la couleur suit la main (${vues} vues)`);
  assert.equal(await page.locator(".v-name").evaluate((n) => n.style.getPropertyValue("--n-color")), "", "l'aperçu est retiré");
  await barre(page, "Undo").click();
  assert.equal(await page.locator('[data-key="fx-nameColor-custom"]').inputValue(), "#3b82e0", "un seul Undo");
  await barre(page, "Redo").click();
  assert.equal(await page.locator('[data-key="fx-nameColor-custom"]').inputValue(), "#112233");
  await page.locator('[data-key="fx-nameColor-custom"]').evaluate((input) => { input.value = "#445566"; input.dispatchEvent(new Event("input", { bubbles: true })); input.value = "#665544"; input.dispatchEvent(new Event("input", { bubbles: true })); });
  await barre(page, "Done").click(); // sans attendre la pause
  await jusqua(async () => (await stockage.lire("sync")).profileStyle.fx.nameColor === "#665544", "la dernière couleur est gardée");
});

// ---------- Recadrer ----------
// Quatre quarts de couleurs différentes : on lit sur la page lequel se voit.
const quarts = async (page) => Buffer.from(await page.evaluate(() => {
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d");
  Object.assign(canvas, { width: 1600, height: 1600 });
  for (const [i, color] of ["#ff0000", "#00ff00", "#0000ff", "#ffff00"].entries()) { pen.fillStyle = color; pen.fillRect((i % 2) * 800, (i >> 1) * 800, 800, 800); }
  return canvas.toDataURL("image/png").split(",")[1];
}), "base64");
const milieu = (page) => page.locator('[data-i42-card="banner"] .v-photo img').evaluate(async (img) => {
  await img.decode();
  const pen = new OffscreenCanvas(1, 1).getContext("2d");
  const [w, h] = [img.naturalWidth, img.naturalHeight];
  pen.drawImage(img, w / 2, h / 2, 1, 1, 0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => (v > 128 ? 1 : 0)).join("");
});
const place = (page) => page.locator('[data-i42-card="banner"] .v-photo img').evaluate((n) => getComputedStyle(n).objectPosition);
async function glisser(page, dx, dy) {
  const { x, y, width, height } = await page.locator(".i42-crop .window").boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + dx, y + height / 2 + dy, { steps: 4 });
  await page.mouse.up();
}
const zoomer = (page, valeur) => page.getByRole("slider", { name: "Zoom" }).evaluate((n, v) => { n.value = v; for (const type of ["input", "change"]) n.dispatchEvent(new Event(type, { bubbles: true })); }, valeur);

essai("photo : zoomer et déplacer, Undo, rechargement, et recadrer encore à partir de l'originale", profil({}), async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir, "photo");
  await page.locator('input[data-picture="photo"]').setInputFiles({ name: "q.png", mimeType: "image/png", buffer: await quarts(page) });
  await page.locator(".i42-crop").waitFor();
  await zoomer(page, 300);
  await jusqua(async () => /blob:/.test(await page.locator(".v-photo img").getAttribute("src")) && page.locator('[data-key="crop-reset-photo"]').isEnabled(), "le zoom est posé");
  await glisser(page, 600, 600); // tout en haut à gauche
  await jusqua(async () => (await milieu(page)) === "100" && (await place(page)) === "0% 0%", "le quart rouge");
  await glisser(page, -900, -900); // tout en bas à droite
  await jusqua(async () => (await milieu(page)) === "110" && (await place(page)) === "100% 100%", "le quart jaune");
  await barre(page, "Undo").click();
  await jusqua(async () => (await milieu(page)) === "100", "Undo revient au rouge");
  await barre(page, "Redo").click();
  await barre(page, "Done").click();
  const { deco, pictureFiles, pictureSources } = await jusqua(async () => { const s = await stockage.lire("local"); return s.pictureSources && s; }, "c'est enregistré");
  assert.deepEqual(deco.crop, { photo: [1000, 1000] });
  assert.deepEqual(Object.keys(pictureFiles), [deco.pictures.photo]);
  assert.equal(pictureSources[deco.pictures.photo].zoom, 3);
  await page.reload();
  await jusqua(async () => (await milieu(page)) === "110", "toujours là");
  await page.locator(".i42-customize").click();
  await page.locator('.i42-zone[data-part="photo"]').click();
  await page.locator(".i42-crop").waitFor();
  assert.equal(await page.getByRole("slider", { name: "Zoom" }).inputValue(), "300");
  await page.locator('[data-key="crop-reset-photo"]').click();
  await jusqua(async () => page.locator('[data-key="crop-reset-photo"]').isDisabled(), "remise entière");
  await barre(page, "Done").click();
  await jusqua(async () => !(await stockage.lire("local")).deco.crop, "plus de recadrage");
});

essai("bannière : les flèches la déplacent, et Done juste après garde le dernier mouvement", profil({}), async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir, "banner");
  await page.locator('input[data-picture="banner"]').setInputFiles({ name: "q.png", mimeType: "image/png", buffer: await quarts(page) });
  await page.locator(".i42-crop").waitFor();
  assert.equal(await page.locator('[data-key="field-position-top"]').count(), 0, "un seul endroit pour la placer");
  await page.locator(".i42-crop").focus();
  for (let i = 0; i < 40; i++) await page.keyboard.press("Shift+ArrowDown");
  await barre(page, "Done").click();
  await jusqua(async () => (await stockage.lire("local")).deco?.crop?.banner?.[1] === 0, "tout en haut de l'image");
  assert.equal(await page.locator(".profile-item > .profile-banner").evaluate((n) => getComputedStyle(n).backgroundPosition.split(" ")[1]), "0%");
});

const GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
const ID = await globalThis.I42_CLEAN.pictureId(GIF);
essai("un GIF se déplace mais ne se zoome pas ; une bannière cachée par un dessin ne se recadre pas", { ...profil({}), local: { deco: { pictures: { photo: ID, banner: ID } }, pictureFiles: { [ID]: GIF } } }, async ({ ouvrir }) => {
  const page = await regler(ouvrir, "photo");
  await page.locator(".i42-crop").waitFor();
  assert.equal(await page.getByRole("slider", { name: "Zoom" }).count(), 0);
  await page.locator('[data-key="part-banner"]').click();
  await page.locator(".i42-crop.banner").waitFor();
  await page.locator('[data-key="fx-cover-vagues"]').click();
  await jusqua(async () => (await page.locator(".i42-crop").count()) === 0, "plus rien à recadrer");
});

essai("chez quelqu'un qui partage : son image est à la place qu'il a choisie", {}, async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, { ...PARTAGE, more: { pictures: { banner: ID }, crop: { banner: [200, 900], photo: "x" } } });
  serveur.repondre(`GET /api/profiles/${AUTRE.login}/pictures/${ID}`, { data: GIF });
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await jusqua(() => page.locator(".profile-item > .profile-banner").evaluate((n) => getComputedStyle(n).backgroundPosition === "20% 90%"), "placée comme chez lui");
});
