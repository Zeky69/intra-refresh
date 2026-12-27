// Accueil et profils : ce qui est là dès l'installation, sans rien régler.
import assert from "node:assert/strict";
import { AMIS, AUTRE, ARRIVEE, ECHEANCE, MOI, cle, jour, presences } from "../fixtures/monde.mjs";
import { ETAPES } from "../fixtures/pages.mjs";
import { PROFIL, aspect, debord, jusqua, navigateur, sansExtension, texte } from "./lib/index.mjs";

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
