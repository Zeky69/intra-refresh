// Accueil et profils : ce qui est là dès l'installation, sans rien régler.
import assert from "node:assert/strict";
import { AMIS, AUTRE, ARRIVEE, ECHEANCE, MOI, cle, jour, presences } from "../fixtures/monde.mjs";
import { ETAPES } from "../fixtures/v3.mjs";
import { LARGE, PROFIL, PROJETS, aspect, debord, jusqua, navigateur, sansExtension, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const visibles = (page, selecteur) => page.locator(selecteur).filter({ visible: true }).count();

essai("accueil par défaut : toutes les cartes sont là et rien ne dépasse", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  for (const nom of ["Agenda", "Evaluations", "Logtime", "Expertises", "Projects", "Skills", "Last achievements", "Friends"]) {
    await page.getByText(nom, { exact: true }).filter({ visible: true }).first().waitFor();
  }
  assert.match(await texte(page.locator(".profile-banner")), new RegExp(MOI.nom, "i"));
  assert.equal(await debord(page), 0);
});

essai("menu de gauche : un lien direct vers les clusters", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator('.main-left-navbar a[href="https://meta.intra.42.fr/clusters"]').waitFor();
});

essai("logtime : le total de chaque mois est la somme de ses jours", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const attendus = [-3, -2, -1, 0].map((recul) => {
    const mois = cle(new Date(jour().getFullYear(), jour().getMonth() + recul, 1)).slice(0, 7);
    const minutes = Object.entries(presences(MOI.login)).filter(([date]) => date.startsWith(mois)).reduce((somme, [, duree]) => { const [h, m] = duree.split(":").map(Number); return somme + h * 60 + m; }, 0);
    return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
  });
  const totaux = () => page.locator(".i42-month").evaluateAll((liste) => liste.map((mois) => mois.innerText.match(/\d+h\d\d/)?.[0]));
  await jusqua(async () => String(await totaux()) === String(attendus), `les quatre totaux sont ${attendus.join(", ")}`);
  assert.equal(await page.locator("#user-locations").isVisible(), false, "le calendrier d'origine laisse sa place");
});

essai("niveau : la valeur exacte et ce qu'il reste à faire", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const niveau = page.locator(".i42-level");
  await niveau.waitFor();
  assert.match(await texte(niveau), /Level 6\.40 .*[\d,]+ XP to level 7/i);
  assert.equal(await niveau.getAttribute("aria-valuenow"), "40");
});

essai("frise : lue sur la V3, elle montre l'échéance et le milestone en cours", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  const frise = page.locator(".i42-track:not(.i42-wait)");
  await frise.waitFor();
  const lu = await texte(frise);
  assert.match(lu, /Milestone 2/i);
  assert.match(lu, new RegExp(`${ECHEANCE} days left`, "i"));
  assert.match(lu, new RegExp(`2 of ${ETAPES}`));
  assert.match(lu, new RegExp(jour(ARRIVEE).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), "i"));
  assert.equal(await page.locator(".i42-step").count(), ETAPES);
  assert.equal((await stockage.lire("local")).timeline.steps.length, ETAPES);
  await jusqua(async () => !(await page.locator("iframe").count()), "le cadre invisible est retiré");
});

const rouge = (cible) => cible.evaluate((noeud) => {
  const sonde = document.createElement("i");
  sonde.style.color = "var(--i-alert, #ff2b2b)";
  noeud.append(sonde);
  const voulu = getComputedStyle(sonde).color;
  sonde.remove();
  return getComputedStyle(noeud).color === voulu;
});
const CHEZ = `${PROFIL}/users/${AUTRE.login}`;
const PACE_22 = ECHEANCE + 670 - 148; // au milestone 2 du pace 22, il reste 522 jours après la deadline

essai("pace : déduit chez les autres, que la V3 ne donne pas, et rien en rouge hors du dernier", { intra: { arrivee: PACE_22 } }, async ({ ouvrir }) => {
  const page = await ouvrir(CHEZ);
  const frise = page.locator(".i42-track:not(.i42-wait)");
  await frise.waitFor();
  assert.match(await texte(frise), /Pace 22/);
  assert.equal(await rouge(frise.locator(".i42-ring strong")), false);
  // Le site remplit sa bannière après coup : la frise suit.
  await page.evaluate(() => { document.querySelector("#milestones-tab .milestone .coalition-span").innerHTML = "Milestone Ultimate Deadline"; });
  await frise.locator(".i42-ring.critical").waitFor();
  assert.match(await texte(frise), /Pace 24/);
});

essai("dernier pace : le nombre et « days left » en rouge, dans chaque style de la carte", { intra: { arrivee: PACE_22, dernierPace: true } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(CHEZ);
  const anneau = page.locator(".i42-track:not(.i42-wait) .i42-ring");
  await anneau.waitFor();
  assert.match(await texte(page.locator(".i42-track")), /Pace 24/);
  for (const mot of ["strong", "span"]) assert.ok(await rouge(anneau.locator(mot)), mot);
  const accueil = await ouvrir(PROFIL);
  await accueil.locator(".i42-track:not(.i42-wait)").waitFor(); // rechargée avant la lecture de la V3, la page n'y retournerait que dix minutes plus tard
  const ROUGES = { path: ".v-head .v-critical", list: ".current .v-critical", dial: ".v-ring strong", days: ".v-big", count: ".v-big" };
  for (const [style, cible] of Object.entries(ROUGES)) {
    await stockage.regler("sync", { "board-home": [{ id: "milestone", x: 0, y: 0, w: 12, h: 40, s: style }] });
    const vue = accueil.locator(`.i42-view.s-${style}`);
    await accueil.reload();
    await vue.waitFor();
    assert.match(await texte(vue), /Pace 18/, style);
    assert.ok(await rouge(vue.locator(cible)), style);
  }
});

essai("freeze : l'anneau compte les jours de freeze en bleu glace, même quand le site l'écrit après coup, et devant le rouge", { intra: { dernierPace: true, arrivee: PACE_22 } }, async ({ ouvrir }) => {
  const page = await ouvrir(CHEZ);
  const frise = page.locator(".i42-track:not(.i42-wait)");
  await frise.waitFor();
  assert.equal(await page.locator(".frozen").count(), 0);
  const avant = await frise.locator(".i42-ring strong").evaluate((n) => getComputedStyle(n).color);
  await page.evaluate((jours) => { document.querySelector("#freeze-tab .end-goal").innerHTML = `${jours} days left`; }, ECHEANCE - 3);
  await frise.locator(".i42-ring.frozen").waitFor();
  assert.match(await texte(frise.locator(".i42-ring")), new RegExp(`^${ECHEANCE - 3} ?days frozen ?3 days left$`));
  assert.ok(await rouge(frise.locator(".i42-after")), "dernier pace : ce qui restera reste en rouge");
  assert.notEqual(await frise.locator(".i42-ring strong").evaluate((n) => getComputedStyle(n).color), avant);
});

essai("freeze : le grand chiffre dans chaque style de la carte, et la date de fin", { intra: { gel: ECHEANCE - 3 } }, async ({ ouvrir, stockage }) => {
  const accueil = await ouvrir(PROFIL);
  const frise = accueil.locator(".i42-track:not(.i42-wait)");
  await frise.waitFor();
  assert.match(await texte(frise), new RegExp(`Frozen until ${jour(ECHEANCE - 3).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`));
  const CIBLES = { path: ".v-head .v-frozen", list: ".current .v-frozen", dial: ".v-ring.frozen strong", days: ".v-big.frozen", count: ".v-big.frozen" };
  for (const [style, cible] of Object.entries(CIBLES)) {
    await stockage.regler("sync", { "board-home": [{ id: "milestone", x: 0, y: 0, w: 12, h: 40, s: style }] });
    await accueil.reload();
    const vue = accueil.locator(`.i42-view.s-${style}`);
    await vue.waitFor();
    assert.match(await texte(vue), new RegExp(`${ECHEANCE - 3} ?days frozen`), style);
    assert.match(await texte(vue), /\b3 days left/, style);
    assert.equal(await vue.locator(cible).first().evaluate((n) => getComputedStyle(n).color), "rgb(53, 220, 255)", style);
  }
});

essai("compétences : une liste triée à la place du radar", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const lignes = page.locator(".i42-skills li");
  await lignes.first().waitFor();
  assert.deepEqual((await lignes.allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim()), ["Lamp keeping 9.80", "Cartography 7.25", "Tide reading 4.60", "Knots 2.05"]);
  assert.equal(await visibles(page, "#skill-chart svg"), 0);
});

essai("poste occupé : la place et depuis combien de temps", { intra: { place: "z1r3p4" } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator('[data-i42-since^="1 h 2"]').waitFor();
  assert.match(await texte(page.locator(".profile-banner .location")), /z1r3p4/);
});

essai("agenda : un titre coupé par le site est affiché en entier", async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".event-subname", { hasText: "Lighthouse evening" }).waitFor();
});

for (const [nom, sync] of [["d'origine", {}], ["choisi", { look: "suisse" }]]) {
  essai(`agenda, style ${nom} : rien ne passe sur le texte au survol, et toute la ligne ouvre l'événement`, { sync }, async ({ ouvrir }) => {
    const page = await ouvrir(PROFIL);
    const ligne = page.locator(".event-item").first();
    const copier = ligne.locator(".event-button.copy");
    await page.locator('[data-i42-block="agenda"]').waitFor();
    assert.equal(await copier.evaluate((n) => getComputedStyle(n).opacity), "0");
    await ligne.hover();
    await jusqua(() => copier.evaluate((n) => getComputedStyle(n).opacity === "1"), "le bouton qui copie l'adresse apparaît");
    const vu = await ligne.evaluate((n) => ({
      cache: getComputedStyle(n.querySelector(".event-metadata")).backgroundColor, lien: getComputedStyle(n.querySelector("a.event-button")).color,
      large: n.querySelector("a.event-button").getBoundingClientRect().width / n.getBoundingClientRect().width, petit: n.querySelector(".copy").getBoundingClientRect().width,
    }));
    assert.deepEqual({ ...vu, large: Math.round(vu.large) }, { cache: "rgba(0, 0, 0, 0)", lien: "rgba(0, 0, 0, 0)", large: 1, petit: 32 });
    await ligne.click({ position: { x: 20, y: 25 } }); // même la date, à gauche, ouvre
    const fenetre = page.locator(".event-modal");
    await fenetre.waitFor();
    const fonds = await page.evaluate(() => [".modal-backdrop", ".event-modal .head", ".event-modal aside.details"].map((q) => getComputedStyle(document.querySelector(q)).backgroundColor));
    assert.deepEqual(fonds, ["rgb(0, 0, 0)", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)"], "ni voile blanc, ni bandeaux de couleur");
    assert.match(await texte(fenetre), /Event Lighthouse evening In 3 days at 18:30 for 2 hours Quay hall Come and see .* Subscribe/);
  });
}

const INDEX = { local: { projectIndex: { at: 1, list: [{ slug: "fx-paper-boat", name: "Paper Boat", state: "finished" }] } } };
essai("évaluations : l'heure, le temps restant, et toute la ligne ouvre le projet", INDEX, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const [mienne, autre] = [0, 1].map((n) => page.locator("#collapseEvaluations > .project-item").nth(n));
  await jusqua(async () => /In 40 min/.test(await texte(mienne)), "le temps restant est écrit");
  assert.match(await texte(mienne), /You will be evaluated on Pebble Sort (Today|Tomorrow) at \d\d:\d\d/);
  assert.match(await texte(autre), /You will evaluate pgalet on Paper Boat .* at \d\d:\d\d .*In 3 days .*Cancel/);
  // Au milieu de la ligne comme sur la tuile : le projet. Sur la personne ou un bouton du site : eux.
  const sous = (ligne, cible) => ligne.locator(cible).evaluate((n) => { const r = n.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest("a")?.href; });
  assert.equal(await sous(mienne, ".i42-eval-at"), `${PROJETS}/42next-push_swap/${MOI.login}`, "la page de ton équipe, comme dans Projects");
  await jusqua(async () => (await sous(autre, ".i42-eval-at")) === `${PROJETS}/projects/fx-paper-boat`, "la page du projet");
  assert.match(await sous(autre, ".i42-eval-say a[href*=pgalet]"), /\/users\/pgalet$/);
  assert.match(await sous(autre, ".project-item-actions a"), /#$/);
});

essai("évaluations : le projet est aussi un lien dans les autres styles, et la phrase du site revient sans l'extension", INDEX, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  for (const style of ["next", "tiles", "line"]) {
    await stockage.regler("sync", { "board-home": [{ id: "evals", x: 0, y: 0, w: 12, h: 40, s: style }] });
    await page.locator(`.i42-view.s-${style} a[href="${PROJETS}/projects/fx-paper-boat"]`, { hasText: "Paper Boat" }).waitFor();
  }
  await stockage.regler("sync", { on: false });
  await page.locator(".project-item-text", { hasText: "You will be evaluated" }).waitFor();
  assert.equal(await page.locator(".i42-eval").count(), 0);
});

const RETARD = { intra: { retard: 21.2 } };
const photographier = async (page, cible, nom) => { if (process.env.I42_PHOTOS) await page.locator(cible).first().screenshot({ path: `${process.env.I42_PHOTOS}/${nom}.png` }); };
essai("évaluations : une fois l'heure passée, le retard, et la croix du site reste cliquable", RETARD, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  const ligne = page.locator("#collapseEvaluations > .project-item").first();
  await jusqua(async () => /by Mastermind pgalet on Glass Harbor.*21 min late/.test(await texte(ligne)), "le retard est écrit");
  const croix = ligne.locator("a.missing-user");
  await croix.evaluate((n) => n.addEventListener("click", () => { n.dataset.vu = "1"; }));
  await croix.click();
  assert.equal(await croix.getAttribute("data-vu"), "1");
  await photographier(page, '[data-i42-block="evals"]', "ligne-classic");
});

essai("évaluations : la bulle des clusters au survol du login, sans celle du site", RETARD, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.evaluate(() => document.body.addEventListener("mouseover", (e) => { if (e.target.closest("[data-tooltip-login]")) document.body.dataset.bulleDuSite = "1"; }));
  const login = page.locator(".i42-eval-say a[data-tooltip-login]").first();
  await login.hover();
  const bulle = page.locator(".i42-card.on");
  await jusqua(async () => /Level 6\.40/.test(await texte(bulle)), "le niveau arrive dans la bulle");
  assert.match(await texte(bulle), /pgalet.*Not connected.*Les Lanternes, rank 7.*24 days left/);
  assert.equal(await page.evaluate(() => document.body.dataset.bulleDuSite), undefined);
  if (process.env.I42_PHOTOS) await page.screenshot({ path: `${process.env.I42_PHOTOS}/bulle.png` });
  await page.mouse.move(2, 500);
  await page.locator(".i42-card.on").waitFor({ state: "detached" });
});

essai("évaluations : la bulle dit aussi la place et depuis quand", RETARD, async ({ ouvrir, intra }) => {
  intra.repondre("/users/pgalet?ams", { contentType: "application/json", body: JSON.stringify({ login: "pgalet", usual_full_name: "Paul Galet", location: "z1r2p3", image: { versions: { small: "https://cdn.intra.42.fr/faux/photo.svg" } }, cursus: [{ "42cursus": { level: 6.4 } }], groups: [] }) });
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-eval-say a[data-tooltip-login]").first().hover();
  const bulle = page.locator(".i42-card.on");
  await jusqua(async () => /Paul Galet pgalet z1r2p3 .*rank 7.*Connected for 4[2-4] min/.test(await texte(bulle)), "la place et la durée arrivent");
  const photo = await bulle.locator(".i42-card-photo").boundingBox();
  assert.deepEqual([photo.width, photo.height], [76, 76], "la photo garde sa taille à côté du nom");
  if (process.env.I42_PHOTOS) await page.screenshot({ path: `${process.env.I42_PHOTOS}/bulle-place.png` });
});

essai("évaluations : les variantes de la ligne disent la même chose", { ...INDEX, ...RETARD }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  for (const style of ["compact", "faces", "countdown", "roles", "next", "tiles", "line"]) {
    await stockage.regler("sync", { "board-home": [{ id: "evals", x: 0, y: 0, w: 9, h: 40, s: style }] });
    const vue = page.locator(`.i42-view.s-${style}`);
    await vue.waitFor();
    const dit = await texte(vue);
    assert.match(dit, /Glass Harbor/, style);
    if (!["tiles", "line"].includes(style)) assert.match(dit, /21 min late/, style); // ces deux-là n'écrivent que l'heure
    assert.doesNotMatch(dit, /set the user as missing/, `${style} : la fenêtre du site n'est pas une évaluation`);
    await vue.locator(`a[href="${PROJETS}/projects/fx-paper-boat"]`, { hasText: "Paper Boat" }).waitFor();
    assert.equal(await vue.locator("a.missing-user").count(), 1, style);
    assert.equal(await debord(page), 0, style);
    await photographier(page, '[data-i42-card="evals"]', `ligne-${style}`);
  }
});

essai("évaluation à donner maintenant : ni parenthèses vides, ni bouton rejeté sous la ligne", { ...INDEX, intra: { prete: 26.2 } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  for (const style of ["classic", "compact", "faces", "countdown", "roles", "next", "tiles", "line"]) {
    await stockage.regler("sync", { "board-home": [{ id: "evals", x: 0, y: 0, w: 9, h: 40, s: style }] });
    if (style !== "classic") await page.locator(`.i42-view.s-${style}`).waitFor();
    const ligne = style === "classic" ? page.locator("#collapseEvaluations > .project-item").first() : page.locator(`.i42-view.s-${style}`);
    await jusqua(async () => /Glass Harbor/.test(await texte(ligne)), style);
    assert.doesNotMatch(await texte(ligne), /[()]/, style);
    const bouton = ligne.getByText("Begin evaluation");
    await photographier(page, '[data-i42-card="evals"]', `prete-${style}`);
    assert.ok((await bouton.boundingBox()).height < 32, `${style} : le bouton tient sur une ligne`);
    if (["next", "tiles", "line"].includes(style)) continue;
    const [quoi, cote] = [await ligne.locator(".i42-eval-what, .v-ev-what").first().boundingBox(), await bouton.boundingBox()];
    assert.ok(cote.x >= quoi.x + quoi.width && cote.y < quoi.y + quoi.height, `${style} : le bouton est à droite du texte`);
    assert.equal(await debord(page), 0, style);
  }
});

essai("évaluations : la croix ouvre la fenêtre du site, visible et cliquable dans chaque style", { ...INDEX, ...RETARD }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  for (const style of ["classic", "compact", "faces", "countdown", "roles", "next", "tiles", "line"]) {
    await stockage.regler("sync", { "board-home": [{ id: "evals", x: 0, y: 0, w: 9, h: 40, s: style }] });
    if (style !== "classic") await page.locator(`.i42-view.s-${style}`).waitFor();
    await page.locator("a.missing-user").filter({ visible: true }).click();
    const fenetre = page.locator("#missingModalContainer_2");
    await fenetre.getByText("set the user as missing").waitFor({ timeout: 5000 });
    await photographier(page, "body", `fenetre-${style}`);
    await fenetre.getByRole("button", { name: "Close" }).click({ timeout: 5000 }); // échoue si le voile ou une carte passe devant
    await fenetre.waitFor({ state: "hidden" });
  }
});

essai("amis : les personnes connectées d'abord, avec leur place", { sync: { friends: [...AMIS].reverse() } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.getByText("1 online").waitFor();
  const lignes = (await page.locator(".i42-friends li").allInnerTexts()).map((t) => t.replace(/\s+/g, " "));
  assert.equal(lignes.length, 3);
  assert.match(lignes[0], /abruine.*z1r1p2 2 h 1/);
  assert.match(lignes[1], /vtalus.*Offline since yesterday/);
  assert.match(lignes[2], /yfalaise.*Offline for 12 days/);
  assert.equal(await page.locator(".i42-friends a", { hasText: "z1r1p2" }).getAttribute("href"), "https://meta.intra.42.fr/clusters#z1r1p2");
});

essai("amis dans le coin : la bulle reste à l'écran, s'ouvre et se referme au clic", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  const bulle = page.locator(".v-dock"), liste = page.locator(".v-dock-list"), carte = page.locator("[data-i42-float]");
  // Sans style, puis avec un style qui place et décore ses cartes.
  for (const look of ["", "cosmos", "couture"]) for (const side of ["right", "left"]) {
    await stockage.regler("sync", { look, friends: AMIS, "board-home": [{ id: "friends", x: 0, y: 0, w: 6, h: 31, s: "corner", ...(side === "left" ? { o: { side } } : {}) }] });
    await page.reload();
    await bulle.getByText("1 online").waitFor(); // la carte est redessinée quand les présences arrivent
    const place = await bulle.boundingBox();
    assert.ok(place.y + place.height <= LARGE.height, `${look} ${side} : la bulle est entière à l'écran`);
    await bulle.click();
    await liste.getByText("abruine").waitFor();
    assert.deepEqual(await bulle.boundingBox(), place, `${look} ${side} : la bulle ne bouge pas en s'ouvrant`);
    const ouverte = await liste.boundingBox();
    assert.ok(ouverte.y >= 0 && ouverte.height > 100 && ouverte.y + ouverte.height <= place.y, `${look} ${side} : la liste s'ouvre au-dessus`);
    assert.equal(await carte.evaluate((n) => getComputedStyle(n).backgroundImage + getComputedStyle(n, "::after").content + getComputedStyle(n).outlineStyle), "nonenonenone", `${look} ${side} : pas de fond derrière`);
    await bulle.click();
    await liste.waitFor({ state: "hidden" });
  }
});

essai("amis : la carte peut être mise deux fois, chacune son style", { sync: { friends: AMIS } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  await page.getByText("1 online").waitFor();
  await page.getByRole("button", { name: /^Customize your/ }).click();
  await page.getByRole("button", { name: "Add a card", exact: true }).click();
  await page.getByRole("button", { name: "Add Friends", exact: true }).click();
  const double = page.locator('[data-i42-card^="friends-"]');
  await double.locator("li").nth(2).waitFor();
  assert.equal(await page.locator('[data-i42-card="friends"] li').count(), 3, "la première reste");
  await photographier(page, "body", "amis-deux-fois");
  const postes = await page.locator(".i42-board .i42-friend-state a").evaluateAll((liste) => liste.map((lien) => getComputedStyle(lien)).map(({ color, fontSize }) => color + fontSize));
  assert.equal(postes.length, 2);
  assert.equal(postes[0], postes[1], "le double ressemble à l'original");
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await double.locator(".i42-tools").waitFor({ state: "detached" });
  await double.getByText("z1r1p2").waitFor();
  const liste = (await stockage.lire("sync"))["board-home"];
  assert.equal(liste.filter(({ id }) => id.startsWith("friends")).length, 2);
  await stockage.regler("sync", { "board-home": liste.map((item) => (item.id.startsWith("friends-") ? { ...item, s: "faces" } : item)) });
  await page.reload();
  await double.locator(".v-faces a").nth(2).waitFor();
  assert.equal(await page.locator(".i42-friends li").count(), 3);
  // Dupliquer une bulle : l'autre va dans le coin d'en face.
  await stockage.regler("sync", { "board-home": [{ id: "friends", x: 0, y: 0, w: 6, h: 31, s: "corner" }] });
  await page.reload();
  await page.locator(".v-dock").waitFor();
  await page.getByRole("button", { name: /^Customize your/ }).click();
  await page.locator('[data-i42-card="friends"] .i42-grip').focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Place", exact: true }).click();
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  await page.locator('[data-i42-float="left"] .v-dock').waitFor();
  assert.equal(await page.locator('[data-i42-float="right"] .v-dock').count(), 1);
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await stockage.regler("sync", { friendsCard: false });
  await double.waitFor({ state: "detached" });
});

essai("amis : ajouter puis retirer depuis un profil", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await page.getByRole("button", { name: "Add friend" }).click();
  await page.getByRole("button", { name: "Remove friend" }).waitFor();
  assert.deepEqual((await stockage.lire("sync")).friends, [AUTRE.login]);
  await page.getByRole("button", { name: "Remove friend" }).click();
  await page.getByRole("button", { name: "Add friend" }).waitFor();
  assert.deepEqual((await stockage.lire("sync")).friends, []);
});

essai("profil par défaut : notes, projets, compétences et frise de la personne", async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await page.locator(".i42-track:not(.i42-wait)").waitFor();
  await page.locator(".i42-skills li").first().waitFor();
  const lu = await texte(page.locator("body"));
  for (const attendu of [AUTRE.nom, "Paper Boat", "112", "Copper Orchard", "Pebble Sort"]) assert.ok(lu.toLowerCase().includes(attendu.toLowerCase()), attendu);
  assert.equal(await debord(page), 0);
  const { timeline, timelines } = await stockage.lire("local");
  assert.ok(timelines[AUTRE.login], "sa frise est rangée à son nom");
  assert.equal(timeline, undefined, "et ne remplace pas la tienne");
});

for (const [nom, chemin] of [["accueil", "/"], ["profil", `/users/${AUTRE.login}`]]) {
  essai(`extension coupée : ${nom} exactement comme sur le site`, { sync: { on: false } }, async ({ ouvrir }) => {
    await (await ouvrir(PROFIL + chemin)).close(); // première visite : le réglage est retenu
    const page = await ouvrir(PROFIL + chemin);
    await page.waitForTimeout(600);
    assert.deepEqual(await aspect(page), await sansExtension(PROFIL + chemin));
  });
}
