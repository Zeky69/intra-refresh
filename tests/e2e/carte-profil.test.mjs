// Carte de profil dans « Customize » : la disposition d'abord, la photo réglable partout où elle se voit.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";
import "../../src/shared/looks.js";

const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const HAUTEURS = { cover: 26, center: 44, poster: 28, slim: 12 };
const avec = (s, o, fx) => ({ sync: { ...(fx ? { fx } : {}), "board-profile": [{ id: "banner", x: 0, y: 0, w: 24, h: HAUTEURS[s], s, ...(o ? { o } : {}) }] } });
const onglets = (page) => page.getByRole("group", { name: "Part of the profile card" });
const noms = (page) => onglets(page).getByRole("button").allTextContents();
const onglet = (page, nom) => onglets(page).getByRole("button", { name: nom, exact: true }).click();
const photo = (page) => page.locator('[data-i42-card="banner"] .v-photo');
const taille = (page) => photo(page).evaluate((n) => { const { width, height } = n.getBoundingClientRect(); return [Math.round(width), Math.round(height)]; });
async function ouverte(ouvrir) {
  const page = await ouvrir(MIEN);
  await page.locator(".i42-view.w-banner").waitFor();
  await page.locator(".i42-customize").click();
  await page.locator('[data-i42-card="banner"] .i42-grip').waitFor();
  return page;
}

essai("un clic sur la carte ouvre sa disposition ; sur la photo, la photo", avec("poster"), async ({ ouvrir }) => {
  const page = await ouverte(ouvrir);
  const { x, y, width } = await page.locator('[data-i42-card="banner"]').boundingBox();
  await page.mouse.click(x + width * 0.6, y + 20); // le fond de la carte, là où il n'y a rien d'autre
  await onglets(page).waitFor();
  assert.equal(await onglets(page).locator('[aria-pressed="true"]').textContent(), "Layout");
  await page.locator('.i42-zone[data-part="photo"]').click();
  assert.equal(await onglets(page).locator('[aria-pressed="true"]').textContent(), "Picture");
  await onglet(page, "Layout");
  await page.locator('[data-key="style-center"]').click();
  await page.locator('[data-i42-card="banner"] .i42-view.s-center').waitFor();
});

essai("sans photo à l'écran, rien à régler dessus", avec("poster"), async ({ ouvrir }) => {
  const page = await ouverte(ouvrir);
  await page.locator('[data-i42-card="banner"] .i42-grip').press("Enter");
  assert.deepEqual(await noms(page), ["Layout", "Banner", "Picture", "Name", "Level", "Style"]);
  await page.locator('[data-key="style-cover"]').click(); // cette disposition n'a pas de photo
  assert.deepEqual(await noms(page), ["Layout", "Banner", "Name", "Level", "Style"]);
  assert.equal(await page.locator('.i42-zone[data-part="photo"]').count(), 0);
  assert.equal(await page.locator('[data-key="field-hide-photo"]').count(), 0, "ni case pour la montrer");
  await page.locator('[data-key="style-slim"]').click();
  assert.ok((await noms(page)).includes("Picture"));
  await page.locator('[data-key="field-hide-photo"]').uncheck();
  assert.ok(!(await noms(page)).includes("Picture"), "masquée : l'onglet s'en va");
});

essai("forme et taille : choisies, gardées après rechargement, et la carte grandit avec la photo", avec("poster"), async ({ ouvrir, stockage }) => {
  const page = await ouverte(ouvrir);
  const [large, haute] = await taille(page);
  assert.ok(haute > large, "au départ, elle remplit la hauteur de la carte");
  await page.locator('.i42-zone[data-part="photo"]').click();
  await page.locator('[data-key="shape-circle"]').click();
  const [l, h] = await taille(page);
  assert.equal(l, h);
  assert.equal(await photo(page).evaluate((n) => getComputedStyle(n).borderRadius), "50%");
  await page.getByRole("slider", { name: "Size", exact: true }).fill("200");
  await jusqua(async () => (await taille(page))[0] === l * 2, "deux fois plus grande");
  const tient = () => page.locator('[data-i42-card="banner"]').evaluate((carte) => { const [a, b] = [carte, carte.querySelector(".v-photo")].map((n) => n.getBoundingClientRect()); return b.top >= a.top && b.bottom <= a.bottom; });
  assert.ok(await tient(), "elle tient dans la carte");
  await page.getByRole("toolbar").getByRole("button", { name: "Done", exact: true }).click();
  const { "board-profile": [{ o }] } = await jusqua(async () => { const s = await stockage.lire("sync"); return s["board-profile"][0].o && s; }, "enregistré");
  assert.deepEqual(o, { shape: "circle", photoSize: 200 });
  await page.reload();
  await jusqua(async () => (await taille(page).catch(() => []))[0] === l * 2, "toujours là");
  assert.ok(await tient());
});

essai("chaque forme se voit dans chaque disposition, même avec un style qui a la sienne", avec("center", { skin: "nuances" }), async ({ ouvrir, stockage }) => {
  const page = await ouvrir(MIEN);
  for (const s of ["center", "poster", "slim"]) {
    const vues = new Set();
    for (const shape of ["circle", "soft", "square", "portrait", "arch", "hexagon", "leaf"]) {
      await stockage.regler("sync", avec(s, { skin: "nuances", shape }).sync);
      await page.locator(`[data-i42-shape="${shape}"] .s-${s} .v-photo`).waitFor();
      vues.add(await photo(page).evaluate((n) => { const c = getComputedStyle(n); return `${c.borderRadius} ${c.clipPath} ${(n.offsetHeight / n.offsetWidth).toFixed(1)}`; }));
    }
    assert.equal(vues.size, 7, s);
  }
});

essai("avec un cadre : sa forme passe devant, et on peut l'enlever d'ici", avec("center", { shape: "hexagon" }, { frame: "neon" }), async ({ ouvrir }) => {
  const page = await ouverte(ouvrir);
  await page.locator(".v-photo.i42-framed").waitFor();
  assert.equal(await photo(page).evaluate((n) => getComputedStyle(n).clipPath), "none", "le cadre n'est pas coupé");
  await page.locator('.i42-zone[data-part="photo"]').click();
  assert.equal(await page.locator('[data-key="shape-circle"]').count(), 0);
  await page.locator('[data-key="frame-off"]').click();
  await page.locator('[data-key="shape-circle"]').waitFor();
  assert.match(await photo(page).evaluate((n) => getComputedStyle(n).clipPath), /polygon/);
});

essai("la bannière du site aussi : photo agrandie, la carte grandit autour", avec("poster"), async ({ ouvrir, stockage }) => {
  const page = await ouvrir(MIEN);
  const item = { id: "banner", x: 0, y: 0, w: 24, h: 27, s: "classic" };
  await stockage.regler("sync", { "board-profile": [{ ...item, o: { shape: "circle", photoSize: 200 } }] });
  const image = page.locator('[data-i42-sized="own"] .profile-banner .user-image');
  await image.waitFor();
  assert.deepEqual(await image.evaluate((n) => [n.offsetWidth, n.offsetHeight]), [336, 336]);
  await jusqua(() => image.evaluate((n) => { const [a, b] = [n.closest(".profile-banner"), n].map((x) => x.getBoundingClientRect()); return b.top >= a.top && b.bottom <= a.bottom; }), "elle tient dans la carte");
});

for (const s of ["classic", "cover", "center", "poster", "slim"]) {
  essai(`${s} : la coalition et le niveau mènent à leur page, comme sur le site`, s === "classic" ? {} : avec(s), async ({ ouvrir }) => {
    const page = await ouvrir(MIEN);
    const carte = page.locator(".profile-banner");
    if (s !== "classic") await page.locator(".i42-view.w-banner").waitFor();
    const [coalition, niveau] = s === "classic" ? [".coalition-name a", ".progress-container:not(.hidden)"] : ["a.v-coalition b", "a.v-level"];
    // Ce que la souris touche vraiment, sous chaque style.
    const touche = (cible) => carte.locator(cible).first().evaluate((n) => {
      const { x, y, width, height } = n.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2)?.closest("a")?.pathname ?? "";
    });
    for (const style of Object.keys(globalThis.I42_LOOKS)) {
      await page.evaluate((nom) => { document.documentElement.dataset.i42Look = nom; }, style);
      assert.equal(await touche(coalition), "/blocs/66/coalitions/335", `coalition, style « ${style} »`);
      assert.equal(await touche(niveau), `/users/${MOI.login}/experiences/cursus_id/21`, `niveau, style « ${style} »`);
    }
    await page.evaluate(() => { document.documentElement.dataset.i42Look = ""; });
    const ouverte = page.waitForRequest((demande) => demande.isNavigationRequest() && demande.url().endsWith("/blocs/66/coalitions/335"));
    await carte.locator(coalition).first().click({ noWaitAfter: true });
    await ouverte;
  });
}
