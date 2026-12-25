// Carte des clusters : plan, zoom, déplacement, bulle, lien vers une place.
import assert from "node:assert/strict";
import { AUTRE, CONNECTES, MOI } from "../fixtures/monde.mjs";
import { PLACES, profil } from "../fixtures/pages.mjs";
import { META, PROFIL, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const CARTE = `${META}/clusters`;
const personne = (page, login) => page.locator(".i42-map").getByRole("link", { name: new RegExp(`^${login}`) });
const largeur = async (lieu) => (await lieu.boundingBox()).width;

essai("plan : qui est là, combien de places libres", async ({ ouvrir }) => {
  const page = await ouvrir(CARTE);
  await personne(page, "abruine").waitFor();
  assert.match(await texte(page.locator(".i42-map")), new RegExp(`2 connected, ${PLACES - 2} free seats`));
  assert.ok(await personne(page, "pgalet").isVisible());
  assert.equal(await personne(page, "sfougere").count(), 0, "à l'autre étage");
  assert.match(await personne(page, "abruine").getAttribute("href"), /profile\.intra\.42\.fr\/users\/abruine$/);
  assert.equal(await debord(page), 0);
});

essai("zoom : boutons, molette, clavier, et retour à la vue de départ", async ({ ouvrir }) => {
  const page = await ouvrir(CARTE);
  const place = personne(page, "abruine");
  await place.waitFor();
  const depart = await largeur(place);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByText("160%").waitFor();
  assert.ok((await largeur(place)) > depart * 1.5);
  await page.getByRole("button", { name: "Back to the main rows" }).click();
  await page.getByText("100%").waitFor();
  assert.ok(Math.abs((await largeur(place)) - depart) < 1);
  await place.hover();
  await page.mouse.wheel(0, -120);
  await jusqua(async () => (await largeur(place)) > depart * 1.1, "la molette agrandit");
  await page.getByRole("group", { name: /Cluster map/ }).press("0");
  await page.getByText("100%").waitFor();
});

essai("déplacement : la carte suit la souris sans ouvrir de profil", async ({ ouvrir }) => {
  const page = await ouvrir(CARTE);
  const place = personne(page, "pgalet");
  await place.waitFor();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await page.getByText("160%").waitFor();
  const avant = await place.boundingBox();
  const [x, y] = [avant.x + avant.width / 2, avant.y + avant.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 40, { steps: 4 });
  await page.mouse.up();
  await jusqua(async () => Math.abs((await place.boundingBox()).y - avant.y - 40) < 6, "la carte a suivi de 40 px");
  assert.equal(page.url(), CARTE);
});

essai("bulle : le profil de la personne au survol", async ({ ouvrir }) => {
  const page = await ouvrir(CARTE);
  await personne(page, "pgalet").hover();
  const bulle = page.locator(".i42-card.on");
  await jusqua(async () => /Level 6\.40/.test(await texte(bulle)), "le niveau arrive dans la bulle");
  assert.match(await texte(bulle), /pgalet.*z1r2p3.*Les Lanternes, rank 7.*24 days left.*4[2-4] min/);
  await page.mouse.move(2, 400);
  await page.locator(".i42-card.on").waitFor({ state: "detached" });
});

essai("lien vers une place : ouvre le bon étage et la montre", async ({ ouvrir }) => {
  const page = await ouvrir(`${CARTE}#z2r1p1`);
  await personne(page, "sfougere").waitFor();
  assert.equal(await page.getByRole("tab", { name: /z2/ }).getAttribute("aria-selected"), "true");
  const cible = await page.locator(".i42-target").boundingBox();
  const cadre = await page.locator(".i42-frame").boundingBox();
  assert.ok(cible.x > cadre.x && cible.x + cible.width < cadre.x + cadre.width && cible.y > cadre.y && cible.y + cible.height < cadre.y + cadre.height, "la place est dans le cadre");
});

// Le clic sur la place, puis la carte : bon étage, bonne personne, place mise en valeur.
async function suivre(page, lien, login) {
  await lien.click();
  await page.waitForURL(`${CARTE}#z2r1p1`);
  await personne(page, login).waitFor();
  assert.equal(await page.getByRole("tab", { name: /z2/ }).getAttribute("aria-selected"), "true");
  await page.locator(".i42-target").waitFor();
}

essai("profil : un clic sur la place de quelqu'un la montre sur la carte", { intra: { place: "z2r1p1" } }, async ({ ouvrir, intra }) => {
  intra.repondre("/clusters.json", { contentType: "application/json", body: JSON.stringify([{ ...CONNECTES[2], login: AUTRE.login }]) });
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await suivre(page, page.getByRole("link", { name: "Show z2r1p1 on the cluster map" }), AUTRE.login);
});

for (const s of ["cover", "center", "poster", "slim"]) {
  essai(`bannière « ${s} » : la place est aussi un lien vers la carte`, { intra: { place: "z2r1p1" }, sync: { "board-home": [{ id: "banner", x: 0, y: 0, w: 24, h: 30, s }] } }, async ({ ouvrir, intra }) => {
    intra.repondre("/clusters.json", { contentType: "application/json", body: JSON.stringify([{ ...CONNECTES[2], login: MOI.login }]) });
    const page = await ouvrir(PROFIL);
    await suivre(page, page.locator(`.s-${s}`).getByRole("link", { name: /^z2r1p1/ }), MOI.login);
  });
}

essai("profil : la place d'une personne d'un autre campus ouvre la carte de ce campus", { intra: { place: "z2r1p1" }, local: { campus: "Paris" } }, async ({ ouvrir, intra }) => {
  intra.repondre(`/users/${AUTRE.login}`, { contentType: "text/html; charset=utf-8", body: profil({ ...AUTRE, campus: "Lyon" }, { place: "z2r1p1" }) });
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  assert.equal(await page.getByRole("link", { name: "Show z2r1p1" }).getAttribute("href"), `${META}/campus/9/clusters#z2r1p1`);
});

essai("profil : pas de lien quand la personne est absente ou son campus inconnu", { local: { campus: "Paris" } }, async ({ ouvrir, intra }) => {
  const lien = (page) => page.locator('.profile-banner a[href*="/clusters#"]');
  let page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await page.getByText("Unavailable").first().waitFor();
  assert.equal(await lien(page).count(), 0);
  intra.reglages.place = "z2r1p1";
  page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`);
  await page.locator(".location.i42-here:not(.i42-asking)").waitFor();
  assert.equal(await lien(page).count(), 0);
});
