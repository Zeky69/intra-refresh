// La petite marque à côté du login : chez qui elle se montre, et jamais avant d'avoir informé la personne.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const MIEN = `${PROFIL}/users/${MOI.login}`;
const COMPTE = { login: MOI.login, token: "jeton-invente", at: Date.now() + 36e5, rev: 0, seen: {}, public: false }; // « at » : rien à synchroniser pendant le test
const SYNCHRO = { login: MOI.login, rev: 1, values: {}, pictures: {}, public: false };
const marque = (page) => page.getByRole("img", { name: "Uses 42 Intra Refresh" });
const carte = (s) => [{ id: "banner", x: 0, y: 0, w: 24, h: 28, s }];
const pastille = (page, texte) => jusqua(() => page.evaluate((t) => chrome.action.getBadgeText({}).then((lu) => lu === t), texte), `la pastille « ${texte} »`);

essai("chez quelqu'un de la liste : une marque, collée au login, même s'il ne partage pas son style", async ({ ouvrir, serveur }) => {
  serveur.repondre("GET /api/marks", [AUTRE.login]);
  const page = await ouvrir(SIEN);
  await marque(page).waitFor();
  assert.equal(await marque(page).count(), 1);
  const ecart = await page.locator(".profile-banner .login").evaluate((login) => {
    const [a, b] = [login, document.querySelector(".i42-uses")].map((n) => n.getBoundingClientRect());
    return { droite: b.left - a.right, dedans: b.top >= a.top - 1 && b.bottom <= a.bottom + 1, haut: b.height };
  });
  assert.ok(ecart.droite >= 0 && ecart.droite < 16, `juste après le login : ${ecart.droite}`);
  assert.ok(ecart.dedans && ecart.haut < 18, "pas plus haute que le login");
});

essai("deuxième visite : la marque est là sans attendre le serveur, et s'en va avec le compte de la personne", async ({ ouvrir, serveur, stockage }) => {
  serveur.repondre("GET /api/marks", [AUTRE.login]);
  const page = await ouvrir(SIEN);
  await marque(page).waitFor();
  serveur.enPanne = true;
  await stockage.regler("local", { marks: { list: [AUTRE.login], at: 0 } });
  await page.reload();
  await marque(page).waitFor();
  serveur.enPanne = false;
  serveur.repondre("GET /api/marks", []);
  await page.reload();
  await marque(page).waitFor({ state: "detached" });
});

essai("personne hors de la liste, serveur plus ancien, accueil ou réglage coupé : aucune marque", { local: { account: { ...COMPTE, mark: true } } }, async ({ ouvrir, serveur, stockage }) => {
  serveur.partager(AUTRE.login, PARTAGE); // partager son style ne suffit pas : cette personne n'a pas été informée
  const page = await ouvrir(SIEN);
  await page.getByText("Gardien du phare").waitFor();
  assert.equal(await marque(page).count(), 0);
  const accueil = await ouvrir(PROFIL);
  await accueil.locator(".i42-customize").waitFor();
  assert.equal(await marque(accueil).count(), 0);
  serveur.repondre("GET /api/marks", [AUTRE.login]);
  await stockage.regler("sync", { seeOthers: false });
  serveur.demandes.length = 0;
  await page.reload();
  await page.locator(".i42-skills").waitFor();
  assert.equal(await marque(page).count(), 0);
  assert.ok(!serveur.demandes.some((d) => d.includes("/api/marks")), "rien n'est demandé");
});

for (const s of ["cover", "center", "poster", "slim"]) {
  essai(`disposition « ${s} » : une seule marque, sur la ligne du login`, { local: { account: { ...COMPTE, mark: true } }, sync: { "board-profile": carte(s) } }, async ({ ouvrir }) => {
    const page = await ouvrir(MIEN);
    await page.locator(`.i42-view.s-${s} .v-title .i42-uses`).waitFor();
    assert.equal(await page.locator(".i42-uses").count(), 1);
  });
}

essai("chez toi : seulement une fois informé, et la page du site reste intacte extension éteinte", { local: { account: { ...COMPTE, mark: false } } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(MIEN);
  await page.locator(".i42-skills").waitFor();
  assert.equal(await marque(page).count(), 0);
  await stockage.regler("local", { account: { ...COMPTE, mark: true } });
  await marque(page).waitFor();
  await stockage.regler("sync", { on: false });
  await marque(page).waitFor({ state: "detached" });
});

const PETITE = { taille: { width: 320, height: 600 } };
const marques = (serveur) => serveur.corps.filter(([route]) => route === "PUT /api/mark").length;

essai("la fenêtre informe les comptes d'avant : une fois lue, la marque est active et l'encart ne revient pas", { local: { account: { ...COMPTE, mark: false } } }, async ({ ouvrir, popup, serveur, stockage }) => {
  serveur.repondre("PUT /api/mark", { mark: true });
  const page = await ouvrir(popup, PETITE);
  const encart = page.locator("#mark-card");
  await encart.waitFor();
  assert.equal(marques(serveur), 0, "rien avant d'avoir pu lire");
  assert.ok(await page.evaluate(() => document.body.scrollHeight <= 600), "tout tient dans la fenêtre");
  assert.deepEqual(await encart.getByRole("button").allTextContents(), ["Got it"]);
  await jusqua(async () => (await stockage.lire("local")).account.mark === true, "informée, la personne est dans la liste");
  await pastille(page, "");
  assert.ok(await encart.isVisible(), "l'encart reste le temps de lire");
  await encart.getByRole("button").click();
  await encart.waitFor({ state: "hidden" });
  await page.reload();
  await page.getByRole("tab", { name: "Account" }).click();
  await page.locator("#mark-text").waitFor(); // l'information reste lisible ici
  assert.equal(await encart.isVisible(), false);
});

essai("un autre encart passe devant : tant que celui-ci n'est pas à l'écran, la marque attend", { local: { account: { ...COMPTE, mark: false }, update: { version: "99.0.0", store: "99.0.0", checkedAt: Date.now() } } }, async ({ ouvrir, popup, serveur }) => {
  serveur.repondre("PUT /api/mark", { mark: true });
  const page = await ouvrir(popup, PETITE);
  await page.locator("#move-card").waitFor();
  await page.waitForTimeout(1500);
  assert.equal(await page.locator("#mark-card").isVisible(), false);
  assert.equal(marques(serveur), 0);
  await page.locator("#move-later").click();
  await page.locator("#update-dismiss").click();
  await page.locator("#mark-card").waitFor();
  await jusqua(() => marques(serveur) === 1, "à l'écran, il compte");
});

essai("serveur en panne ou plus ancien : rien n'est noté à tort", { local: { account: { ...COMPTE, mark: false } } }, async ({ ouvrir, popup, serveur, stockage }) => {
  serveur.enPanne = true;
  const page = await ouvrir(popup);
  await page.locator("#mark-ok").click();
  await page.waitForTimeout(300);
  assert.equal((await stockage.lire("local")).account.mark, false);
  await page.reload();
  await page.locator("#mark-card").waitFor(); // il revient
  await stockage.regler("local", { account: COMPTE }); // ce serveur-là ne connaît pas la marque
  await page.locator("#mark-card").waitFor({ state: "hidden" });
});

essai("sans compte : c'est dit avant de se connecter", async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup, PETITE);
  await page.locator("#join.big").getByText("A mark next to your login will say that you use the extension.").waitFor();
  assert.ok(await page.evaluate(() => document.body.offsetHeight <= 600));
});

for (const [nom, mark, fois] of [["informée tout de suite", false, 1], ["déjà informée", true, 0], ["devant un ancien serveur", undefined, 0]]) {
  essai(`après la connexion avec 42 : une personne ${nom}`, { local: { signing: { verifier: "v", at: Date.now() } } }, async ({ ouvrir, serveur }) => {
    serveur.repondre("POST /api/claim", { token: "t", login: MOI.login, saved: false });
    serveur.repondre("POST /api/sync", { ...SYNCHRO, mark });
    serveur.repondre("PUT /api/mark", { mark: true });
    const page = await ouvrir();
    const adresse = "https://42intra.codeky.fr/auth/callback?code=x";
    await page.route(adresse, (route) => route.fulfill({ contentType: "text/html", body: '<!DOCTYPE html><title>Signed in</title><div id="i42-connect" data-code="c"></div>' }));
    await page.goto(adresse);
    await page.getByRole("button", { name: "Open the intra", exact: true }).waitFor();
    assert.equal(await page.getByText("mark next to your login").count(), fois);
    await jusqua(() => marques(serveur) === fois, "le serveur le sait");
    await page.getByRole("button", { name: "Open the intra", exact: true }).click();
    await page.waitForURL(`${PROFIL}/`);
  });
}

// ---------- Le partage, actif par défaut ----------
const CONNEXION = "https://42intra.codeky.fr/auth/callback?code=x";
async function connecter(ouvrir, serveur, saved) {
  serveur.repondre("POST /api/claim", { token: "t", login: MOI.login, saved });
  serveur.repondre("POST /api/sync", { ...SYNCHRO, mark: true });
  serveur.repondre("PUT /api/profile", { public: true });
  const page = await ouvrir();
  await page.route(CONNEXION, (route) => route.fulfill({ contentType: "text/html", body: '<!DOCTYPE html><title>Signed in</title><div id="i42-connect" data-code="c"></div>' }));
  await page.goto(CONNEXION);
  await page.getByRole("button", { name: "Open the intra", exact: true }).waitFor();
  return page;
}
const SIGNE = { local: { signing: { verifier: "v", at: Date.now() } } };
const partages = (serveur) => serveur.demandes.filter((demande) => demande === "PUT /api/profile").length;

essai("nouveau compte : le style est partagé, et se coupe dans l'onglet Compte", SIGNE, async ({ ouvrir, popup, serveur, stockage }) => {
  await connecter(ouvrir, serveur, false);
  assert.equal((await stockage.lire("local")).account.public, true);
  assert.equal(partages(serveur), 1);
  serveur.repondre("DELETE /api/profile", { public: false });
  const page = await ouvrir(popup);
  await page.locator("#tab-account").click();
  assert.equal(await page.locator("#share").isChecked(), true);
  await page.locator("#share").click();
  await jusqua(async () => (await stockage.lire("local")).account.public === false, "le partage est coupé");
});

essai("compte qui existait déjà : son choix de partage ne change pas", SIGNE, async ({ ouvrir, serveur, stockage }) => {
  await connecter(ouvrir, serveur, true);
  assert.equal(partages(serveur), 0);
  assert.notEqual((await stockage.lire("local")).account.public, true);
});
