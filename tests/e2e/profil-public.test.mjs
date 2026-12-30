// Tout ce qui est posé sur le profil est public ; les images et icônes des autres passent par le serveur, jamais par leur hébergeur.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const MIEN = `${PROFIL}/users/${MOI.login}`;
const carte = (id, y, o) => ({ id, x: 0, y, w: 12, h: 22, ...(o ? { o } : {}) });
const LIEN = "https://images.exemple.com/phare.gif";
const COMPTE = { token: "t", login: MOI.login, rev: 0, seen: {}, public: true, mark: true };
const noter = (page) => { const vues = []; page.on("request", (demande) => vues.push(demande.url())); return vues; };

essai("chez quelqu'un : ses notes, tâches et amis se lisent, sans pouvoir y toucher ni changer les tiens", {
  sync: { friends: ["mon-ami"] }, local: { boardNotes: { "notes-a1": "ma note à moi" } },
}, async ({ ouvrir, serveur, stockage }) => {
  serveur.partager(AUTRE.login, {
    ...PARTAGE, items: [carte("notes-a1", 0), carte("todo-a1", 22), carte("friends-a1", 44), carte("timer-a1", 66), carte("goal-a1", 88, { hours: 30 })],
    kept: { "notes-a1": "Allumer le phare", "todo-a1": [{ text: "Monter l'escalier", done: true, at: 5 }] }, friends: ["zoe-du-phare"],
  });
  const page = await ouvrir(SIEN);
  const note = page.locator(".w-notes textarea");
  await note.waitFor();
  assert.equal(await note.inputValue(), "Allumer le phare");
  assert.equal(await note.getAttribute("readonly"), "");
  const taches = page.locator(".w-todo");
  await taches.getByText("Monter l'escalier").waitFor();
  assert.ok(await taches.getByRole("checkbox").isDisabled());
  assert.equal(await taches.getByRole("button").count(), 0);
  assert.equal(await page.locator(".w-timer button").count(), 0);
  await page.locator(".w-friends").getByText("zoe-du-phare").waitFor();
  assert.equal(await page.locator(".w-friends button").count(), 0);
  assert.doesNotMatch(await texte(page.locator(".i42-board")), /mon-ami|ma note à moi/);
  assert.deepEqual((await stockage.lire("local")).boardNotes, { "notes-a1": "ma note à moi" });
  assert.deepEqual((await stockage.lire("sync")).friends, ["mon-ami"]);
});

essai("chez quelqu'un : bannière, photo et icônes sont demandées au serveur, jamais aux autres sites", async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, { ...PARTAGE, items: [carte("banner", 0), carte("links-a1", 30, { links: [["Phare", "https://github.com/phare"], ["Sans", "https://phare.exemple.com/"]] })], more: { pictures: { banner: LIEN, photo: LIEN } } });
  const page = await ouvrir();
  const vues = noter(page);
  await page.goto(SIEN);
  await jusqua(() => vues.some((url) => /42intra\.codeky\.fr\/api\/profiles\/[\w-]+\/linked\/[\da-f]{32}$/.test(url)), "l'image est demandée au serveur");
  await jusqua(() => new Set(vues.filter((url) => /42intra\.codeky\.fr\/api\/profiles\/[\w-]+\/icons\/[\da-f]{32}$/.test(url))).size === 2, "les deux icônes aussi");
  await page.waitForTimeout(500);
  assert.deepEqual(vues.filter((url) => /exemple\.com|github\.com/.test(url)), []);
  assert.deepEqual(await page.locator(".w-links a > i").allTextContents(), ["P", "S"], "sans réponse : la lettre");
});

const PERSO = { sync: { "board-profile": [carte("banner", 0), carte("notes-a1", 30)] }, local: { boardNotes: { "notes-a1": "Allumer le phare" }, account: { ...COMPTE, open: false } } };
const reponse = (open) => ({ login: MOI.login, rev: 1, values: {}, pictures: {}, public: true, mark: true, open });
const profils = (serveur) => serveur.corps.filter(([route]) => route === "PUT /api/profile").map(([, corps]) => JSON.stringify(corps));

essai("un compte d'avant : ses notes ne partent qu'après son accord", PERSO, async ({ ouvrir, popup, serveur, stockage }) => {
  let open = false;
  serveur.repondre("POST /api/sync", () => reponse(open));
  serveur.repondre("PUT /api/profile", { public: true });
  serveur.repondre("PUT /api/open", () => { open = true; return { open }; });
  const page = await ouvrir(popup);
  await page.locator("#open-card").waitFor();
  await stockage.demander({ i42: "now" });
  await jusqua(() => profils(serveur).length > 0, "le profil est envoyé");
  assert.doesNotMatch(profils(serveur).join(), /phare|notes/);
  await page.locator("#open-ok").click();
  await page.locator("#open-card").waitFor({ state: "hidden" });
  await jusqua(() => /Allumer le phare/.test(profils(serveur).at(-1)), "la note est publiée");
  await stockage.regler("sync", { "board-profile": [carte("banner", 0)] });
  await jusqua(() => !/phare|notes/.test(profils(serveur).at(-1)), "la carte retirée, la note aussi");
});
essai("« Garder pour moi » : l'encart ne revient pas, et l'éditeur dit qui voit la carte", PERSO, async ({ ouvrir, popup, serveur }) => {
  serveur.repondre("POST /api/sync", reponse(false));
  serveur.repondre("PUT /api/profile", { public: true });
  const fenetre = await ouvrir(popup);
  await fenetre.locator("#open-later").click();
  await fenetre.reload();
  await fenetre.waitForTimeout(400);
  assert.equal(await fenetre.locator("#open-card").isVisible(), false);
  const page = await ouvrir(`${MIEN}#customize`);
  await page.locator(".i42-toolbar").waitFor();
  await page.locator('[data-i42-card="notes-a1"]').click();
  await page.getByText("Only you see this card for now").waitFor();
  await page.getByRole("button", { name: "Show them to others" }).waitFor();
});
essai("la carte des amis s'ajoute au profil", async ({ ouvrir }) => {
  const page = await ouvrir(`${MIEN}#customize`);
  await page.locator(".i42-toolbar").getByRole("button", { name: /Add/ }).first().click();
  await page.locator('[data-key="add-friends"]').click();
  await page.locator('[data-i42-card^="friends-"]').waitFor();
});
essai("se déconnecter partout", { local: { account: COMPTE } }, async ({ ouvrir, popup, serveur, stockage }) => {
  serveur.repondre("POST /api/logout/all", { ok: true });
  serveur.repondre("POST /api/sync", reponse(true));
  const page = await ouvrir(popup);
  await page.getByRole("tab", { name: "Account" }).click();
  await page.getByRole("button", { name: "Sign out everywhere" }).click();
  await jusqua(async () => (await stockage.lire("local")).account === null, "ce navigateur oublie le compte");
  assert.ok(serveur.corps.some(([route, , connecte]) => route === "POST /api/logout/all" && connecte));
});
essai("nouveau compte : prévenu à la connexion que tout ce qu'il pose est public", { local: { signing: { verifier: "v", at: Date.now() } } }, async ({ ouvrir, serveur, stockage }) => {
  let open = false;
  serveur.repondre("POST /api/claim", { token: "t", login: MOI.login, saved: false });
  serveur.repondre("POST /api/sync", () => reponse(open));
  serveur.repondre("PUT /api/profile", { public: true });
  serveur.repondre("PUT /api/open", () => { open = true; return { open }; });
  const page = await ouvrir();
  const adresse = "https://42intra.codeky.fr/auth/callback?code=x";
  await page.route(adresse, (route) => route.fulfill({ contentType: "text/html", body: '<!DOCTYPE html><title>Signed in</title><div id="i42-connect" data-code="c"></div>' }));
  await page.goto(adresse);
  await page.getByText("everything you put on it, even notes, tasks and friends").waitFor();
  await jusqua(async () => (await stockage.lire("local")).account.open === true, "c'est noté sur le compte");
});
