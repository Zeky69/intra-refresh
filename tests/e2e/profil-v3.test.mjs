// Le profil v3 : ses blocs restent les siens, avec les styles, les cartes, les effets et « Customize » de l'ancien profil.
import assert from "node:assert/strict";
import { LARGE, aspect, debord, jusqua, navigateur, sansExtension, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const V3 = "https://profile-v3.intra.42.fr";
const VU = { v3: { stay: true } }; // la carte du tuto est déjà passée
const cartes = (...liste) => liste.map(([id, x, y, w, h, s, o]) => ({ id, x, y, w, h, ...(s && { s }), ...(o && { o }) }));
const pret = (page) => page.locator(".i42-logtime:not(.i42-asking)").waitFor({ state: "attached" });
const carte = (page, id) => page.locator(`[data-i42-card="${id}"]`);

essai("extension éteinte, ou v3 gardée d'origine : exactement la page du site", { local: VU, sync: { on: false } }, async ({ ouvrir, stockage }) => {
  const origine = await sansExtension(V3, {}, LARGE, "header h2");
  const page = await ouvrir(V3, { taille: LARGE });
  await page.locator("header h2").waitFor();
  await page.waitForTimeout(600);
  assert.deepEqual(await aspect(page), origine);
  await stockage.regler("sync", { on: true, plain: { v3: true } });
  await page.reload();
  await page.locator("header h2").waitFor();
  await page.waitForTimeout(600);
  assert.deepEqual(await aspect(page), origine);
});

essai("les blocs de la v3 restent, dans leur ordre, avec notre calendrier et notre frise", { local: VU, sync: { friends: ["abruine"] } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(V3);
  await pret(page);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const blocs = await page.locator(".i42-v3-grid > *").evaluateAll((liste) => liste.filter((n) => n.offsetWidth).map((n) => n.dataset.i42Block ?? n.className));
  assert.deepEqual(blocs, ["agenda", "evals", "logtime", "wins", "projects", "i42-friends"]);
  assert.match(await texte(page.locator(".i42-track")), /Milestone 2/);
  assert.equal(await page.locator(".i42-v3-track").isVisible(), false, "une seule frise");
  assert.equal((await stockage.lire("local")).timeline.pace, "18");
  assert.equal(await debord(page), 0);
});

const PAGE = cartes(["banner", 0, 0, 24, 26, "cover"], ["agenda", 0, 26, 8, 34, "line"], ["evals", 8, 26, 8, 34, "compact"], ["wins", 16, 26, 8, 34, "hero"], ["projects", 0, 60, 8, 20, "tiles"], ["skills", 8, 60, 8, 34], ["logtime", 0, 94, 24, 30, "weeks"]);
essai("la disposition de l'ancien profil vaut ici : mêmes cartes, mêmes styles, mêmes données", { local: { ...VU, "board-home": PAGE } }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  const dit = async (id, attendu) => jusqua(async () => attendu.test(await texte(carte(page, id))), `la carte ${id}`);
  await dit("banner", /Mina Lunaire.*Wallet 606.*Level 7\.42/);
  await dit("agenda", /Harbour exam/);
  await dit("evals", /Pebble Sort\s*pgalet evaluates you/);
  await dit("wins", /Lamp keeper/);
  await dit("projects", /Pebble Sort/);
  await dit("skills", /Lamp keeping 9\.80/);
  await dit("logtime", /This week/);
  await page.waitForTimeout(600);
  for (const { id } of PAGE) assert.ok(await carte(page, id).isVisible(), id);
});

essai("les boutons redessinés agissent sur ceux de la v3", { local: { ...VU, "board-home": PAGE } }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await carte(page, "agenda").locator(".i42-view").getByText("Map drawing").click();
  await jusqua(() => page.evaluate(() => document.documentElement.dataset.fait === "Map drawing"), "la fenêtre de la v3 est demandée");
  await carte(page, "evals").locator(".v-ev", { hasText: "Pebble Sort" }).locator("button").click();
  await jusqua(() => page.evaluate(() => document.documentElement.dataset.fait?.includes("pgalet")), "la croix de la v3 est cliquée");
});

essai("« Customize » : déplacer, ajouter, enregistrer", { local: VU }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(V3);
  await pret(page);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  const places = () => page.locator(".i42-v3-grid > [data-i42-block]:visible, .profile-banner, .i42-track").evaluateAll((liste) => liste.map((n) => { const b = n.getBoundingClientRect(); return [b.left, b.width].map(Math.round); }));
  const origine = await places();
  await page.locator(".i42-customize").click();
  await page.locator(".i42-toolbar").waitFor();
  (await places()).forEach(([x, l], i) => assert.ok(Math.abs(x - origine[i][0]) < 14 && Math.abs(l - origine[i][1]) < 24, `rien ne bouge en ouvrant : ${[x, l]} au lieu de ${origine[i]}`));
  const avant = await carte(page, "logtime").boundingBox();
  await page.getByRole("button", { name: "Add a card" }).click();
  await page.locator('[data-key="add-skills"]').click();
  await carte(page, "skills").waitFor();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  const garde = await jusqua(async () => (await stockage.lire("sync"))["board-home"], "la page est enregistrée");
  assert.deepEqual(garde.map(({ id }) => id).sort(), ["agenda", "banner", "evals", "friends", "logtime", "milestone", "projects", "skills", "wins"]);
  const apres = await carte(page, "logtime").boundingBox();
  assert.ok(Math.abs(avant.x - apres.x) < 3 && Math.abs(avant.width - apres.width) < 12, "la vue de départ est celle de la v3");
  await page.reload();
  await carte(page, "skills").waitFor();
});

essai("profil de quelqu'un : ses notes, le bouton d'ami, et rien à personnaliser", { local: VU }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${V3}/users/ocomete`);
  await pret(page);
  assert.equal(await page.locator(".i42-customize").count(), 0);
  assert.equal(await page.locator(".main-project-item").count(), 3);
  await page.getByRole("button", { name: "Add friend" }).click();
  await jusqua(async () => (await stockage.lire("sync")).friends?.includes("ocomete"), "l'ami est ajouté");
  await page.getByText("Achievements", { exact: true }).click();
  await jusqua(async () => (await page.locator(".main-project-item").count()) === 0, "l'autre onglet s'ouvre");
  await page.locator("#marks").getByText("Lamp keeper").waitFor();
});

const PROFIL_A_MOI = cartes(["banner", 0, 0, 24, 28, "poster"], ["marks", 0, 28, 12, 40, "tiles"], ["skills", 12, 28, 12, 40, "radar"]);
essai("ton propre profil v3 prend ta disposition", { local: { ...VU, "board-profile": PROFIL_A_MOI } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${V3}/users/mlunaire`);
  await jusqua(async () => /Paper Boat/.test(await texte(carte(page, "marks").locator(".i42-view"))), "les notes en tuiles");
  await carte(page, "skills").locator(".v-radar").waitFor();
});

essai("bannière, cadre et pseudo animés, avec un style de page", { local: VU, sync: { look: "manga", fx: { cover: "astres", frame: "orbite", name: "neon" } } }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  for (const quoi of [".profile-banner > .i42-cover svg", ".user-image > .i42-portrait"]) await page.locator(quoi).first().waitFor({ state: "attached" });
  assert.equal(await page.evaluate(() => document.documentElement.dataset.i42Look), "manga");
});

for (const width of [390, 800, 1100, 1700]) essai(`fenêtre de ${width} px : rien ne dépasse`, { local: VU }, async ({ ouvrir }) => {
  const page = await ouvrir(V3, { taille: { width, height: 900 } });
  await pret(page);
  await page.waitForTimeout(300);
  assert.equal(await debord(page), 0);
});

essai("la recherche rapide s'ouvre sur la v3", { local: VU }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await pret(page);
  await page.keyboard.press("ControlOrMeta+k");
  await page.locator(".i42-palette, [class*='i42-palette']").first().waitFor();
});

essai("une carte gardée d'origine garde tous ses mots", { local: { ...VU, "board-home": cartes(["banner", 0, 0, 24, 30, "classic", { skin: "plain" }], ["logtime", 0, 30, 24, 40, "classic", { skin: "plain" }]) }, intra: { place: "z1r3p4" } }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await carte(page, "logtime").waitFor();
  await page.waitForTimeout(400);
  const dit = (await page.locator("header").innerText()).replace(/\s+/g, " ");
  assert.match(dit, /z1r3p4 Mina Lunaire mlunaire 07 42% Cadet at 42cursus/);
  assert.match(dit, /Pace 18 Milestone Deadline :/);
  assert.match(await texte(carte(page, "logtime")), /^LOGTIME Sep|^LOGTIME [A-Z]/i);
  assert.equal(await page.locator(".i42-log-months").isVisible(), false, "le calendrier est celui de la v3");
});

essai("dernier pace : l'alerte de la v3 est comprise", { local: VU, intra: { dernierPace: true } }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await page.locator(".i42-track .critical").first().waitFor({ state: "attached" });
});

const DISPOSITION = cartes(["banner", 0, 0, 24, 27], ["logtime", 0, 27, 24, 30]);
essai("carte de profil choisie sur l'ancien profil : elle reste, et les deux sont au choix", { local: { ...VU, "board-home": DISPOSITION, "board-profile": DISPOSITION } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${V3}/users/mlunaire`);
  const banniere = carte(page, "banner");
  await banniere.locator(".i42-view.s-classic").waitFor();
  assert.match(await texte(banniere.locator(".i42-view")), /Mina Lunaire.*Wallet 606.*mlunaire@exemple\.invalid.*Level 7\.42/);
  assert.equal(await page.locator(".i42-v3-panels").isVisible(), false);
  await page.locator(".i42-customize").click();
  await banniere.locator(".i42-grip").press("Enter");
  const choix = page.locator(".i42-panel [data-key^='style-']");
  await choix.first().waitFor();
  assert.deepEqual(await choix.evaluateAll((liste) => liste.map((n) => n.lastChild.textContent)), ["Profile v3", "Classic", "Cover", "Centered", "Poster", "Slim bar"]);
  await page.locator("[data-key='style-panels']").click();
  await page.locator(".i42-v3-panels").first().waitFor();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await jusqua(async () => { const z = { ...(await stockage.lire("local")), ...(await stockage.lire("sync")) }; return z["board-profile"]?.find(({ id }) => id === "banner").s === "panels"; }, "le choix est gardé");
  await page.reload();
  await page.locator(".i42-v3-panels").waitFor();
});

essai("menu : les clusters sous les projets", { local: VU }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await pret(page);
  assert.deepEqual(await page.locator(".sidebar-animation a").evaluateAll((liste) => liste.slice(0, 3).map((n) => n.href)), ["https://profile-v3.intra.42.fr/", "https://projects.intra.42.fr/", "https://meta.intra.42.fr/clusters"]);
  await page.locator(".sidebar-animation a[title='Clusters']").click();
  await page.waitForURL("https://meta.intra.42.fr/clusters");
});

essai("notifications : les mêmes lignes que sur l'ancien profil, avec la date des évènements", { local: VU }, async ({ ouvrir }) => {
  const page = await ouvrir(V3);
  await pret(page);
  await page.locator("[data-cloche]").click();
  const lignes = page.locator(".i42-notif");
  await lignes.nth(2).waitFor();
  await jusqua(async () => /Quay hall/.test(await texte(lignes.first())), "l'heure et le lieu de l'évènement");
  assert.match(await texte(lignes.first()), /Lighthouse evening .*18:30, Quay hall 1 d/);
  assert.match(await texte(lignes.nth(2)), /^Glass Kite New project/);
});

essai("compte passé en v3 : ajouter un ami marche encore", { local: VU, intra: { compteV3: true } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${V3}/users/marivage`);
  await page.getByRole("button", { name: "Add friend" }).click();
  await jusqua(async () => (await stockage.lire("sync")).friends?.includes("marivage"), "l'ami est ajouté");
  assert.match((await stockage.lire("local")).friendInfos.marivage.photo, /photo\.svg/);
});

essai("« Personnaliser » depuis la fenêtre : l'adresse ouvre « Customize » sur la v3", { local: VU }, async ({ ouvrir }) => {
  const page = await ouvrir(`${V3}/#customize`);
  await page.locator(".i42-toolbar").waitFor();
});

for (const [ou, chemin, noms] of [["accueil", "/", ["agenda", "evals", "projects", "wins", "logtime"]], ["profil", "/users/mlunaire", ["logtime", "marks", "projects"]]]) {
  essai(`« Customize », ${ou} : chaque carte reste elle-même, se déplace et s'agrandit`, { local: VU }, async ({ ouvrir }) => {
    const page = await ouvrir(V3 + chemin);
    await pret(page);
    const blocs = () => page.locator(".i42-v3-grid > [data-i42-block][data-i42-card]").evaluateAll((liste) => liste.map((n) => [n.dataset.i42Block, n.dataset.i42Card]));
    await page.locator(".i42-customize").click();
    await page.locator('[data-i42-card="projects"] .i42-grip').waitFor();
    await page.waitForTimeout(300);
    for (const nom of noms) {
      const avant = await page.evaluate((id) => document.querySelector(`[data-i42-card="${id}"]`).style.gridArea, nom);
      const bord = page.locator(`[data-i42-card="${nom}"] .i42-handle.s`);
      await bord.evaluate((n) => n.scrollIntoView({ block: "center" })); // pas sous la barre du bas
      const { x, y, width, height } = await bord.boundingBox();
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      await page.mouse.move(x + width / 2, y + height / 2 + 45, { steps: 4 });
      await page.mouse.up();
      const apres = await page.evaluate((id) => document.querySelector(`[data-i42-card="${id}"]`).style.gridArea, nom);
      assert.notEqual(apres, avant, `${nom} s'agrandit`);
    }
    const prise = page.locator('[data-i42-card="projects"] .i42-grip');
    await prise.evaluate((n) => n.scrollIntoView({ block: "center" }));
    const b = await prise.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 40, b.y + b.height / 2 - 60, { steps: 5 });
    await page.locator(".i42-lifted[data-i42-card='projects']").waitFor();
    await page.mouse.up();
    for (const [bloc, id] of await blocs()) assert.equal(bloc, id);
  });
}

const notes = (page) => page.locator("#marks .main-project-item .pull-right").evaluateAll((liste) => liste.map((n) => getComputedStyle(n, "::before").content.match(/★+/)?.[0].length ?? 0));
essai("« Marks » : onglets en puces au-dessus, étoiles dans la liste, et onglets à gauche au choix", { local: VU, intra: { etoiles: { 1: [3], 2: [0, 1], 3: [2] } } }, async ({ ouvrir, stockage, intra }) => {
  const page = await ouvrir(`${V3}/users/mlunaire`);
  await jusqua(async () => String(await notes(page)) === "3,1,0", "les étoiles arrivent");
  const places = () => page.evaluate(() => { const [menu, liste] = [".i42-v3-menu", "#marks"].map((s) => document.querySelector(s).getBoundingClientRect()); return { dessus: menu.bottom <= liste.top, gauche: menu.right <= liste.left }; });
  assert.deepEqual(await places(), { dessus: true, gauche: false });
  await page.locator(".i42-customize").click();
  await carte(page, "marks").locator(".i42-grip").press("Enter");
  await page.locator('[data-key="card-tab-view"]').click();
  await page.locator(".i42-panel").getByRole("button", { name: "On the left" }).click();
  await jusqua(async () => (await places()).gauche, "les onglets passent à gauche");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await jusqua(async () => { const z = { ...(await stockage.lire("local")), ...(await stockage.lire("sync")) }; return z["board-profile"]?.find(({ id }) => id === "marks").o?.tabs === "left"; }, "le choix est gardé");
  const lues = intra.combien("scale_teams?team_id=");
  await page.reload();
  await jusqua(async () => String(await notes(page)) === "3,1,0", "elles sont gardées");
  await page.waitForTimeout(1500);
  assert.equal(intra.combien("scale_teams?team_id="), lues, "et pas redemandées");
});
essai("les étoiles restent pour soi : aucune chez les autres", { local: { ...VU, stars: { 1: 3 } } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${V3}/users/ocomete`);
  await page.locator("#marks .main-project-item").first().waitFor();
  await page.waitForTimeout(400);
  assert.deepEqual(await notes(page), [0, 0, 0]);
});

// Le centre de chaque entrée du menu, d'après son adresse, puis la hauteur des boutons du haut.
const reperes = (page) => page.evaluate(() => {
  const menu = [...document.querySelectorAll(".main-left-navbar a, .sidebar-animation a")].map((n) => { const b = n.getBoundingClientRect(); return [new URL(n.href).host.replace("-v3", "") + new URL(n.href).pathname, Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2), Math.round(b.height)]; });
  const haut = ["input", ".i42-customize"].map((s) => { const b = [...document.querySelectorAll(s)].find((n) => n.offsetWidth && n.closest(".main-navbar, .App > .fixed"))?.getBoundingClientRect(); return b && [Math.round(b.height), Math.round(b.top + b.height / 2)]; });
  return { menu: Object.fromEntries(menu.map(([lieu, ...place]) => [lieu, place])), haut };
});
for (const [nom, height] of [["grande", 1100], ["petite", 560]]) {
  essai(`menu et barre du haut : les mêmes tailles et places que sur l'ancien intra, fenêtre ${nom}`, { local: VU }, async ({ ouvrir }) => {
    const taille = { width: 1440, height };
    const [ancien, neuf] = [await ouvrir("https://profile.intra.42.fr/", { taille }), await ouvrir(V3, { taille })];
    for (const page of [ancien, neuf]) { await pret(page); await page.locator(".i42-customize").waitFor(); await page.locator(".i42-nav-icon").waitFor(); }
    const [a, b] = [await reperes(ancien), await reperes(neuf)];
    for (const lieu of ["profile.intra.42.fr/", "projects.intra.42.fr/", "meta.intra.42.fr/clusters"]) assert.deepEqual(b.menu[lieu], a.menu[lieu], lieu);
    assert.deepEqual(b.haut, a.haut, "la recherche et les boutons");
    const dessin = (page) => page.locator(".i42-nav-icon").getAttribute("data-glyph");
    assert.ok(await neuf.evaluate(() => [...document.fonts].some((f) => /streamline/.test(f.family) && f.status === "loaded")), "la police d'icônes de 42 est chargée");
    assert.equal(await dessin(neuf), await dessin(ancien), "le même dessin pour Clusters");
  });
}
essai("la loupe, la recherche et la cloche prennent les couleurs du thème", { local: VU }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(V3);
  await pret(page);
  const traits = () => page.evaluate(() => {
    const clair = (couleur) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = couleur; c.fillRect(0, 0, 1, 1); const [r, g, b] = c.getImageData(0, 0, 1, 1).data; return (r + g + b) / 765; };
    const de = (s) => { const n = document.querySelector(s); return clair(getComputedStyle(n.querySelector("path") ?? n).stroke); };
    return { loupe: de(".App > .fixed.w-full .relative svg"), cloche: de("[data-cloche] svg"), champ: clair(getComputedStyle(document.querySelector(".App input")).backgroundColor) };
  });
  const sombre = await traits();
  assert.ok(sombre.loupe > .5 && sombre.cloche > .7 && sombre.champ < .3, JSON.stringify(sombre));
  await stockage.regler("sync", { theme: "light" });
  await jusqua(async () => { const t = await traits(); return t.loupe < .5 && t.cloche < .3 && t.champ > .8; }, "clair : les traits passent au foncé");
});

for (const theme of ["dark", "light"]) essai(`« Marks », essais dépliés (${theme}) : lisibles, même au survol`, { local: VU, sync: { theme } }, async ({ ouvrir }) => {
  const page = await ouvrir(`${V3}/users/mlunaire`);
  await page.locator(`html${theme === "light" ? ".i42-light" : ":not(.i42-light)"}`).waitFor();
  await page.locator(".main-project-item", { hasText: "River Reader" }).locator("..").click();
  const lignes = page.locator(".i42-v3-try");
  await lignes.nth(1).waitFor();
  assert.deepEqual((await lignes.allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()), ["River Reader #1 about 1 year ago 100", "River Reader #0 about 1 year ago 0"]);
  await lignes.first().hover();
  await page.waitForTimeout(250);
  // Le contraste entre chaque texte (nom, date, note) et le fond de sa ligne.
  const contrastes = await lignes.first().evaluate((ligne) => {
    const lire = (couleur) => { const c = document.createElement("canvas").getContext("2d"); c.fillStyle = couleur; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0); };
    const fond = lire(getComputedStyle(ligne).backgroundColor);
    return [ligne.querySelector("a"), ligne.firstElementChild, ligne.lastElementChild].map((n) => { const t = lire(getComputedStyle(n).color); return (Math.max(t, fond) + .05) / (Math.min(t, fond) + .05); });
  });
  assert.ok(contrastes.every((n) => n >= 4.5), contrastes.map((n) => n.toFixed(1)).join(", "));
  assert.equal(await page.locator(".main-project-item").count(), 3, "un essai n'est pas un projet de plus");
});

for (const [nom, sync, disposition] of [["page de départ", {}, null], ["style et effets", { look: "kitsune", fx: { bg: "aurore", cover: "astres", hover: "lift" } }, null], ["page arrangée", { look: "verre" }, PAGE]]) {
  essai(`recherche, ${nom} : les résultats s'affichent devant la page et se cliquent`, { local: { ...VU, ...(disposition && { "board-home": disposition }) }, sync }, async ({ ouvrir }) => {
    const page = await ouvrir(V3);
    await pret(page);
    await page.locator('.App input[placeholder="Search"]').fill("mar");
    const lignes = page.locator(".App .max-w-lg a");
    await lignes.nth(2).waitFor();
    await page.waitForTimeout(300);
    const devant = await lignes.evaluateAll((liste) => liste.map((n) => { const b = n.getBoundingClientRect(); return b.height > 20 && b.top > 50 && n.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); }));
    assert.deepEqual(devant, [true, true, true]);
    const fond = await page.locator(".App .max-w-lg").evaluate((n) => { const c = document.createElement("canvas").getContext("2d"); c.clearRect(0, 0, 1, 1); c.fillStyle = getComputedStyle(n).backgroundColor; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data[3]; });
    assert.equal(fond, 255, "rien de la page ne se voit au travers");
    await lignes.nth(1).click();
    await page.waitForURL(/users\/marivage/);
  });
}

for (const [nom, disposition] of [["page de départ", null], ["page arrangée", PAGE]]) for (const defile of [0, 40, 400]) {
  essai(`ouvrir un menu ne fait rien bouger, ${nom}, défilée de ${defile} px`, { local: { ...VU, ...(disposition && { "board-home": disposition }) } }, async ({ ouvrir }) => {
    const page = await ouvrir(V3);
    await pret(page);
    await page.waitForTimeout(400);
    await page.evaluate((y) => scrollTo(0, y), defile);
    const places = () => page.evaluate(() => [".App > .fixed.w-full", ".App input", "[data-cloche]", ".App > .fixed.w-20", ".profile-banner", ".i42-v3-grid > [data-i42-block]"].map((s) => { const b = document.querySelector(s).getBoundingClientRect(); return [s, Math.round(b.left), Math.round(b.top)]; }));
    const avant = await places();
    await page.locator("[data-cloche]").evaluate((n) => n.click()); // sans l'outil de test, qui ferait défiler la page pour cliquer
    await page.locator(".i42-notif").first().waitFor();
    assert.deepEqual(await places(), avant);
  });
}
