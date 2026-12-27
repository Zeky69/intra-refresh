// Carte de profil dans « Customize » : la disposition d'abord, la photo réglable partout où elle se voit.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, LARGE, PROFIL, jusqua, navigateur } from "./lib/index.mjs";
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

// La photo arrive après le premier dessin, à n'importe quel moment : la carte ne se refait pas sous le doigt.
for (const s of ["cover", "center", "poster", "slim"]) {
  essai(`${s} : la photo arrive pendant un clic, le clic aboutit et le clavier garde sa place`, { sync: { "board-home": avec(s).sync["board-profile"] } }, async ({ ouvrir }) => {
    let arriver;
    const attente = new Promise((suite) => { arriver = suite; });
    const page = await ouvrir();
    await page.route(/ams=true/, async (route) => { await attente; await route.fulfill({ json: { login: MOI.login, image: { versions: { medium: "https://cdn.intra.42.fr/faux/photo.svg" } } } }); });
    await page.goto(PROFIL);
    const lien = page.locator("a.v-coalition");
    await lien.focus();
    await lien.locator("b").hover();
    await page.mouse.down();
    arriver();
    await jusqua(() => page.evaluate(() => localStorage.getItem("intra-refresh-photo")?.includes("photo.svg")), "la photo est connue");
    if (s !== "cover") await page.locator(".v-photo img").waitFor({ state: "attached" }); // cette disposition n'a pas de photo
    await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
    assert.ok(await lien.evaluate((n) => n === document.activeElement), "le lien a toujours le clavier");
    const ouverte = page.waitForRequest((demande) => demande.isNavigationRequest() && demande.url().endsWith("/blocs/66/coalitions/335"));
    await page.mouse.up();
    await ouverte;
  });
}

// Le site donne à son menu la largeur d'un texte témoin placé à côté, plus 30 px. Dans nos dispositions ce texte est caché : il mesure 0.
const mesurer = (page) => page.evaluate(() => {
  const menus = [...document.querySelectorAll(".cursus-user-select")];
  const temoin = document.createElement("span");
  temoin.textContent = "42cursus";
  menus.find((n) => !n.closest(".i42-view")).after(temoin);
  const { width } = temoin.getBoundingClientRect();
  temoin.remove();
  for (const menu of menus) menu.style.width = `${width + 30}px`;
});
// Place que prend le menu à l'écran, et celle qu'il lui faut pour montrer son texte en entier.
const placeDuMenu = (page, lequel) => page.evaluate((selecteur) => {
  const menu = [...document.querySelectorAll(`[data-i42-card="banner"] ${selecteur}`)].find((n) => n.getBoundingClientRect().width);
  const libre = menu.cloneNode(true);
  libre.style.cssText = "width: max-content !important; min-width: 0 !important; max-width: none !important; position: absolute;";
  menu.after(libre);
  const [a, b] = [menu, libre].map((n) => n.getBoundingClientRect().width);
  libre.remove();
  return { place: Math.round(a), besoin: Math.round(b) };
}, lequel);

for (const [nom, adresse, reglage] of [["le profil", MIEN, "board-profile"], ["l'accueil", PROFIL, "board-home"]]) {
  essai(`le cursus se lit en entier dans chaque disposition, sur ${nom}`, async ({ ouvrir, stockage }) => {
    const page = await ouvrir(adresse);
    for (const taille of [LARGE, { width: 1024, height: 800 }, ETROIT]) {
      await page.setViewportSize(taille);
      for (const s of [...Object.keys(HAUTEURS), "classic"]) { // « classic » en dernier : le menu du site garde la largeur reçue pendant qu'il était caché
        await stockage.regler("sync", { [reglage]: avec(s).sync["board-profile"].map((c) => ({ ...c, h: HAUTEURS[s] ?? 27 })) });
        await (s === "classic" ? page.locator(".i42-view.w-banner").waitFor({ state: "detached" }) : page.locator(`.i42-view.s-${s}`).waitFor());
        if (s !== "classic") await mesurer(page);
        const { place, besoin } = await placeDuMenu(page, ":is(.v-stat, .user-inline-stat) select");
        assert.ok(place >= besoin, `${s}, ${taille.width} px : ${place} px pour un texte de ${besoin} px`);
      }
    }
  });
}

for (const s of Object.keys(HAUTEURS)) {
  essai(`${s} : on choisit comment son login s'écrit, comme sur l'intra`, { sync: { "board-home": avec(s).sync["board-profile"] }, intra: { titres: [`Sorcerer ${MOI.login}`, MOI.login] } }, async ({ ouvrir }) => {
    const page = await ouvrir(PROFIL);
    const menu = page.getByRole("combobox", { name: "Login and title" });
    await menu.waitFor();
    assert.equal(await menu.inputValue(), `Sorcerer ${MOI.login}`);
    assert.deepEqual(await menu.locator("option").allTextContents(), [`Sorcerer ${MOI.login}`, MOI.login]);
    await menu.selectOption(MOI.login);
    await jusqua(() => page.evaluate(() => document.documentElement.dataset.titre === "/titles_users/1"), "le site reçoit le choix");
    assert.equal(await menu.inputValue(), MOI.login);
    await menu.selectOption(`Sorcerer ${MOI.login}`);
    await jusqua(() => page.evaluate(() => document.documentElement.dataset.titre === "/titles_users/0"), "et le choix suivant aussi");
  });
}

essai("sans titre gagné, ou chez quelqu'un d'autre, le login reste un simple texte", { sync: { "board-home": avec("cover").sync["board-profile"] } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-view.s-cover .v-title").waitFor();
  assert.equal(await page.locator(".v-title select").count(), 0);
  assert.match(await page.locator(".v-title").innerText(), new RegExp(MOI.login));
});

// Improved Intra 42, souvent installée à côté, habille tous les menus sauf celui du site.
const AUTRE_THEME = "select:not(.cursus-user-select) { background-color: #123 !important; color: #f0f !important; border-color: #f0f !important; } select { border-radius: 3px !important; }";
for (const s of Object.keys(HAUTEURS)) {
  essai(`${s} : les menus s'écrivent comme le texte voisin, sans fond, même avec le thème d'une autre extension`, { sync: { "board-home": avec(s).sync["board-profile"] }, intra: { titres: [`Sorcerer ${MOI.login}`, MOI.login] } }, async ({ ouvrir }) => {
    const page = await ouvrir(PROFIL);
    await page.addStyleTag({ content: AUTRE_THEME });
    const vus = await page.locator(`.i42-view.s-${s}`).evaluate((vue) => {
      const ecriture = (n) => { const c = getComputedStyle(n); return [c.color, c.fontFamily, c.fontSize, c.fontWeight, c.letterSpacing].join(" | "); };
      const nu = (n) => { const c = getComputedStyle(n); return `${c.backgroundColor} ${c.backgroundImage} ${c.borderTopWidth} ${c.boxShadow}`; };
      const [cursus, titre] = [".v-stat select", ".v-title select"].map((q) => vue.querySelector(q));
      return { cursus: ecriture(cursus), chiffre: ecriture(vue.querySelector(".v-stat strong")), titre: ecriture(titre), ligne: ecriture(vue.querySelector(".v-title")), fonds: [nu(cursus), nu(titre)],
        hauteurs: [cursus, vue.querySelector(".v-stat strong")].map((n) => n.closest(".v-stat").getBoundingClientRect().height) };
    });
    assert.equal(vus.cursus, vus.chiffre);
    assert.equal(vus.titre, vus.ligne);
    assert.equal(vus.hauteurs[0], vus.hauteurs[1], "sur la même ligne");
    for (const taille of [ETROIT, LARGE]) {
      await page.setViewportSize(taille);
      const { place, besoin } = await placeDuMenu(page, ".v-title select");
      assert.ok(place >= besoin, `titre, ${taille.width} px : ${place} px pour un texte de ${besoin} px`);
    }
    assert.deepEqual(vus.fonds, Array(2).fill("rgba(0, 0, 0, 0) none 0px none"));
    if (process.env.I42_PHOTOS) for (const [nom, taille] of [["large", LARGE], ["etroit", ETROIT]]) {
      await page.setViewportSize(taille);
      await page.waitForTimeout(300);
      await page.locator('[data-i42-card="banner"]').screenshot({ path: `${process.env.I42_PHOTOS}/${s}-${nom}.png` });
    }
  });
}
