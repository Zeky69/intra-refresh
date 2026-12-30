// « Customize », morceau par morceau : la photo, le nom, le niveau, une carte, le fond et le pointeur. Et le profil qui a son propre style.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { coque } from "../fixtures/pages.mjs";
import { ETROIT, META, PROFIL, PROJETS, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const BARRE = { name: /^Customize your/ };
const bouton = (page, name) => page.getByRole("toolbar", BARRE).getByRole("button", { name, exact: true });
const porte = (page) => page.evaluate(() => [document.documentElement.dataset.i42Look ?? "", document.documentElement.dataset.i42Fx ?? ""]);
const panneau = (page) => page.locator(".i42-panel");
const carte = (page, id) => page.locator(`[data-i42-card="${id}"]`);

async function ouverte(ouvrir, adresse = MIEN, options = {}) {
  const page = await ouvrir(adresse, options);
  await page.locator(".i42-customize").waitFor({ state: "attached" });
  await page.locator(".i42-level").first().waitFor({ state: "attached" });
  await page.evaluate(() => document.querySelector(".i42-customize").click()); // caché sur un écran étroit
  await bouton(page, "Done").waitFor();
  return page;
}
const choisir = (page, name) => panneau(page).getByRole("button", { name, exact: true }).click();

essai("photo, nom et niveau : chacun s'ouvre d'un clic, avec ses seuls choix", async ({ ouvrir, stockage }) => {
  const page = await ouverte(ouvrir);
  await page.getByRole("button", { name: "Change your picture" }).click();
  await choisir(page, "Flames");
  await page.locator(".i42-portrait.f-flammes").waitFor();
  await panneau(page).getByRole("slider", { name: "Thickness" }).waitFor();
  assert.equal(await panneau(page).getByRole("group", { name: "Pointer" }).count(), 0);
  await page.getByRole("button", { name: "Change your name" }).click();
  await choisir(page, "Neon");
  await choisir(page, "Serif");
  await page.getByRole("button", { name: "Change your level" }).click();
  await choisir(page, "VU meter");
  assert.equal(await carte(page, "banner").getAttribute("data-i42-bar"), "vu");
  await bouton(page, "Undo").click();
  assert.equal(await carte(page, "banner").getAttribute("data-i42-bar"), null);
  await bouton(page, "Redo").click();
  await bouton(page, "Done").click();
  const { profileStyle } = await jusqua(async () => { const s = await stockage.lire("sync"); return s.profileStyle?.fx && s; }, "le profil est enregistré");
  assert.deepEqual(profileStyle.fx, { frame: "flammes", name: "neon", nameFont: "serif" });
  assert.equal((await stockage.lire("sync")).fx, undefined, "l'intra n'a rien reçu");
});

essai("carte : son propre style, ses détails, puis le même pour toutes", async ({ ouvrir }) => {
  const page = await ouverte(ouvrir);
  await carte(page, "skills").locator(".i42-grip").press("Enter");
  await choisir(page, "Sketch");
  await choisir(page, "Glow");
  assert.deepEqual(await carte(page, "skills").evaluate(({ dataset: d }) => [d.i42Look, d.i42Edge]), ["dessin", "glow"]);
  const fond = (id) => carte(page, id).evaluate((n) => getComputedStyle(n).getPropertyValue("--i-card"));
  assert.notEqual(await fond("skills"), await fond("marks"), "les autres cartes n'ont pas changé");
  assert.deepEqual(await porte(page), ["base", ""]);
  await choisir(page, "Give this look to every card");
  assert.equal(await page.locator("[data-i42-card]:not([data-i42-look=dessin]):not([data-i42-off])").count(), 0);
  await bouton(page, "Undo").click();
  assert.equal(await page.locator("[data-i42-card][data-i42-look=dessin]").count(), 1);
  await bouton(page, "Cancel").click();
  assert.equal(await page.locator("[data-i42-card][data-i42-look]").count(), 0);
  assert.deepEqual(await porte(page), ["", ""]);
});

essai("profil et intra : deux styles, et le profil peut suivre l'intra de nouveau", { sync: { look: "papier" } }, async ({ ouvrir, stockage }) => {
  let page = await ouverte(ouvrir);
  assert.equal((await porte(page))[0], "papier", "sans choix, le profil suit l'intra");
  await bouton(page, "Style").click();
  await choisir(page, "Neon");
  await bouton(page, "Done").click();
  await jusqua(async () => (await stockage.lire("sync")).profileStyle?.look === "neon", "le style du profil est enregistré");
  assert.equal((await stockage.lire("sync")).look, "papier");
  await page.goto(PROFIL);
  await jusqua(async () => (await porte(page))[0] === "papier", "l'accueil garde le sien");
  await page.close();
  page = await ouverte(ouvrir);
  assert.equal((await porte(page))[0], "neon");
  await bouton(page, "Style").click();
  await choisir(page, "Same as the rest of the intra");
  await bouton(page, "Done").click();
  await jusqua(async () => !Object.keys((await stockage.lire("sync")).profileStyle ?? {}).length, "le profil suit de nouveau l'intra");
});

essai("fond et pointeur : choix, couleur, et Cancel n'enregistre rien", async ({ ouvrir, stockage }) => {
  const page = await ouverte(ouvrir);
  await bouton(page, "Effects").click();
  await choisir(page, "Snow");
  await panneau(page).getByRole("slider", { name: "Speed" }).fill("200");
  await page.locator("canvas.i42-backdrop").waitFor({ state: "attached" });
  await choisir(page, "Pointer");
  await choisir(page, "Sword");
  await panneau(page).getByRole("button", { name: "Pink" }).first().click();
  assert.match(await page.evaluate(() => getComputedStyle(document.body).cursor), /data:image\/svg.*d1|209/);
  assert.match((await porte(page))[1], /bg-neige.*cursor-epee/);
  await bouton(page, "Cancel").click();
  assert.equal((await porte(page))[1], "");
  assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--cur")), "");
  const { fx, profileStyle } = await stockage.lire("sync");
  assert.deepEqual([fx, profileStyle], [undefined, undefined]);
});

const curseur = (page) => page.evaluate(() => document.documentElement.dataset.i42Fx?.match(/cursor-(\w+)/)?.[1] ?? "");
const ouvrirPointeur = async (page) => { await bouton(page, "Effects").click(); await choisir(page, "Pointer"); };

essai("pointeur choisi sur le profil : partout d'office, ou seulement là", async ({ ouvrir, stockage }) => {
  let page = await ouverte(ouvrir);
  await ouvrirPointeur(page);
  await choisir(page, "Rainbow"); // la traînée avant la forme : l'ordre ne compte pas
  await choisir(page, "Sword");
  assert.equal(await panneau(page).getByRole("button", { name: "Everywhere" }).getAttribute("aria-pressed"), "true");
  await bouton(page, "Done").click();
  await jusqua(async () => (await stockage.lire("sync")).fx?.cursor === "epee", "le pointeur est celui de l'intra");
  assert.deepEqual((await stockage.lire("sync")).profileStyle, {}, "le profil suit encore l'intra");
  for (const adresse of [PROFIL, `${PROJETS}/projects/graph`, `${META}/clusters`, MIEN]) {
    const autre = await ouvrir(adresse);
    await jusqua(async () => (await curseur(autre)) === "epee", `le pointeur est sur ${adresse}`);
    await autre.close();
  }
  await page.close();
  page = await ouverte(ouvrir);
  await ouvrirPointeur(page);
  await choisir(page, "My profile only");
  await bouton(page, "Undo").click();
  assert.equal(await panneau(page).getByRole("button", { name: "Everywhere" }).getAttribute("aria-pressed"), "true");
  await choisir(page, "My profile only");
  await bouton(page, "Done").click();
  await jusqua(async () => (await stockage.lire("sync")).profileStyle?.fx?.cursor === "epee", "le profil le garde");
  assert.deepEqual((await stockage.lire("sync")).fx, {}, "le reste de l'intra ne l'a plus");
});

essai("pointeur déjà sur le profil seul : « Everywhere » le met partout, sans toucher au reste", { sync: { look: "papier", fx: { bg: "neige" }, profileStyle: { look: "neon", shade: "", theme: "dark", accent: "auto", radius: 14, density: "1", tunes: {}, fx: { cursor: "canard", cursorColor: "#d1579b", frame: "neon" } } } }, async ({ ouvrir, stockage }) => {
  const page = await ouverte(ouvrir);
  await ouvrirPointeur(page);
  assert.equal(await panneau(page).getByRole("button", { name: "My profile only" }).getAttribute("aria-pressed"), "true");
  await choisir(page, "Everywhere");
  await bouton(page, "Done").click();
  await jusqua(async () => (await stockage.lire("sync")).fx?.cursor === "canard", "l'intra a le pointeur du profil");
  const { look, fx, profileStyle } = await stockage.lire("sync");
  assert.deepEqual([look, fx, profileStyle.look, profileStyle.fx.frame], ["papier", { bg: "neige", cursor: "canard", cursorColor: "#d1579b" }, "neon", "neon"]);
});

essai("pointeur changé depuis l'accueil : le profil qui a son style le reçoit aussi", { sync: { profileStyle: { look: "neon", shade: "", theme: "dark", accent: "auto", radius: 14, density: "1", tunes: {}, fx: { frame: "neon" } } } }, async ({ ouvrir, stockage }) => {
  const page = await ouverte(ouvrir, PROFIL);
  await ouvrirPointeur(page);
  await choisir(page, "Duck");
  await bouton(page, "Done").click();
  await jusqua(async () => (await stockage.lire("sync")).fx?.cursor === "canard", "enregistré pour l'intra");
  assert.deepEqual((await stockage.lire("sync")).profileStyle.fx, { frame: "neon", cursor: "canard" });
});

essai("chez les autres : ton pointeur, sauf s'ils ont choisi le leur", { sync: { fx: { cursor: "epee", bg: "neige" } } }, async ({ ouvrir, serveur }) => {
  const sien = `${PROFIL}/users/${AUTRE.login}`;
  let page = await ouvrir(sien);
  await jusqua(async () => (await porte(page))[1] === "cursor-epee", "ton pointeur, pas ton fond");
  await page.close();
  serveur.partager(AUTRE.login, { ...PARTAGE, skin: { ...PARTAGE.skin, fx: { cursor: "canard" } } }, 2);
  page = await ouvrir(sien);
  await jusqua(async () => (await curseur(page)) === "canard", "le sien");
});

essai("écran étroit : rien ne dépasse dans aucun panneau", async ({ ouvrir }) => {
  const page = await ouverte(ouvrir, MIEN, { taille: ETROIT });
  const tient = async (nom) => assert.ok(await panneau(page).evaluate((n) => n.scrollWidth <= n.clientWidth), nom);
  for (const nom of ["Style", "Effects", "Stickers"]) { await bouton(page, nom).click(); await tient(nom); await choisir(page, "Close"); }
  await carte(page, "banner").locator(".i42-grip").press("Enter");
  for (const nom of ["Picture", "Name", "Level", "Banner", "Style", "Layout"]) { await choisir(page, nom); await tient(nom); }
  assert.equal(await debord(page), 0);
});

essai("style partagé : la page d'aperçu cite les effets portés", { sync: { lang: "fr", look: "cahier", fx: { frame: "chat", name: "marqueur" } } }, async ({ ouvrir, popup }) => {
  const fenetre = await ouvrir(popup);
  await fenetre.locator('html[lang="fr"]').waitFor({ state: "attached" }); // elle se recharge une fois pour changer de langue
  await fenetre.evaluate(() => { navigator.clipboard.writeText = async (lien) => { window.lien = lien; }; });
  await fenetre.locator("#tab-account").click();
  await fenetre.locator("#give-link").click();
  const lien = await jusqua(() => fenetre.evaluate(() => window.lien), "le lien est copié");
  const page = await ouvrir(lien);
  await page.locator(".i42-gift li", { hasText: "Cadre de photo" }).waitFor();
  await page.locator(".i42-gift li", { hasText: "Effet du nom" }).waitFor();
});

essai("Adjust : la queue du renard reste sur une carte sans fond quand la case est cochée", { sync: { look: "kitsune", tunes: { kitsune: { cards: "clear" } } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  const fond = () => page.locator(".i42-track").evaluate((carte) => { const { backgroundImage, backgroundColor, borderImageSource } = getComputedStyle(carte); return { queue: /kitsune-queue/.test(backgroundImage), tresse: borderImageSource !== "none", backgroundColor }; });
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const VIDE = "rgba(0, 0, 0, 0)";
  assert.deepEqual(await fond(), { queue: false, tresse: false, backgroundColor: VIDE });
  await page.getByRole("button", { name: /^Customize your/ }).click();
  await page.getByRole("button", { name: "Style", exact: true }).click();
  await page.getByRole("button", { name: "Adjust", exact: true }).click();
  await page.getByLabel("Keep the style's decorations").check();
  await jusqua(async () => (await fond()).queue, "la queue revient");
  assert.deepEqual(await fond(), { queue: true, tresse: true, backgroundColor: VIDE });
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await jusqua(async () => (await stockage.lire("sync")).tunes?.kitsune?.deco === true, "le choix est enregistré");
});

essai("Adjust : sans fond, l'éclat de « Temps figé » ne passe pas sous le texte des milestones", { sync: { look: "eclats", tunes: { eclats: { cards: "clear", deco: true } } } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  assert.match(await page.locator(".i42-track").evaluate((carte) => getComputedStyle(carte).backgroundImage), /eclats-seul-c-nuit/);
});

essai("Adjust : la teinte prend aussi la recherche et les boutons du haut", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-customize").waitFor();
  const HAUT = [".search-input", ".main-navbar-user-nav .user-action", ".main-navbar-user-nav > .dropdown > a", ".i42-customize"];
  const fonds = () => page.evaluate((liste) => liste.map((un) => { const noeud = document.querySelector(un); noeud.style.transition = "none"; const { backgroundColor, backgroundImage } = getComputedStyle(noeud); return backgroundColor + backgroundImage; }), HAUT);
  for (const look of ["kitsune", "eclats", "porcelaine", "departs"]) { // fond en dégradé, en image, uni, et règle à part
    await stockage.regler("sync", { look, tunes: {} });
    await jusqua(async () => (await porte(page))[0] === look, `le style ${look} est porté`);
    const avant = await fonds();
    await stockage.regler("sync", { tunes: { [look]: { tint: 60, hue: "#00aa44" } } });
    await jusqua(async () => (await fonds()).every((fond, i) => fond !== avant[i]), `${look} : tout le haut est teinté`);
  }
});

essai("Adjust : la teinte prend les cartes dont la matière est peinte par le style", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const fonds = () => page.evaluate(() => [".i42-track", ".i42-friends", '[data-i42-block="agenda"] .boxed'].map((une) => { const { backgroundColor, backgroundImage } = getComputedStyle(document.querySelector(une)); return backgroundColor + backgroundImage; }));
  for (const look of ["kitsune", "pulsar", "sable"]) {
    await stockage.regler("sync", { look, tunes: {} });
    await jusqua(async () => (await porte(page))[0] === look, `le style ${look} est porté`);
    const avant = await fonds();
    await stockage.regler("sync", { tunes: { [look]: { tint: 60, hue: "#00aa44" } } });
    await jusqua(async () => (await fonds()).every((fond, i) => fond !== avant[i]), `${look} : les cartes sont teintées`);
  }
});

// La page « Settings » de l'intra, réduite à ce que styles/pages/settings.css vise.
const REGLAGES = coque(`<div class="container-item"><div class="row"><div class="col-sm-2"><ul class="nav nav-pills nav-stacked"><li>SETTINGS</li><hr><li class="active"><a href="#">Information</a></li></ul></div>
  <div class="col-sm-10"><form class="edit_user"><div class="col-sm-4"><a data-toggle="collapse"><h4>Contact</h4></a><div class="collapse in"><div class="form-group"><label class="control-label">Email</label><input class="form-control" value="a@exemple.invalid"></div></div><input type="submit" class="btn btn-primary" value="Save"></div></form></div></div></div>`);
essai("page « Settings » : la couleur et la teinte choisies colorent le bloc, les champs et le bouton", { local: { coalition: "rgb(32, 163, 158)" }, sync: { accent: "#d1579b", tunes: { base: { tint: 80 } } } }, async ({ ouvrir, intra }) => {
  intra.repondre(`/${MOI.login}/edit`, { contentType: "text/html", body: REGLAGES });
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}/edit`);
  const teintes = () => page.evaluate(() => [".edit_user .collapse", ".form-control", ".btn-primary"].map((s) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = getComputedStyle(document.querySelector(s)).backgroundColor; c.fillRect(0, 0, 1, 1); const [r, g] = c.getImageData(0, 0, 1, 1).data; return r - g; }));
  await jusqua(async () => (await teintes()).every((ecart) => ecart > 12), "partout, plus de rouge que de vert");
});
