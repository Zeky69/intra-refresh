// Profil d'une personne qui partage son style.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { PROFIL, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const look = (page) => page.evaluate(() => document.documentElement.dataset.i42Look ?? "");

essai("son style et sa disposition s'affichent, tes réglages ne changent pas", { sync: { look: "relief" } }, async ({ ouvrir, serveur, stockage }) => {
  serveur.partager(AUTRE.login, PARTAGE);
  const page = await ouvrir(SIEN);
  await jusqua(async () => (await look(page)) === PARTAGE.skin.look, "le style de la personne arrive");
  await page.getByText("Gardien du phare").waitFor();
  assert.equal((await stockage.lire("sync")).look, "relief");
  await page.getByRole("button", { name: `${AUTRE.login}'s style` }).click(); // repasse au tien
  await jusqua(async () => (await look(page)) === "relief", "ton style revient");
  await page.getByText("Gardien du phare").waitFor({ state: "detached" });
  const accueil = await ouvrir(PROFIL);
  assert.equal(await look(accueil), "relief");
});

essai("deuxième visite : son style est là avant la réponse du serveur", async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, PARTAGE);
  const page = await ouvrir(SIEN);
  await jusqua(async () => (await look(page)) === PARTAGE.skin.look, "le style de la personne arrive");
  serveur.enPanne = true;
  await page.reload();
  assert.equal(await look(page), PARTAGE.skin.look);
});

essai("ce qui est privé ou dangereux n'est jamais affiché", async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, {
    skin: { ...PARTAGE.skin, look: 'x"><img src=x>' },
    items: [...PARTAGE.items, { id: "notes-fx1", x: 0, y: 60, w: 12, h: 10, o: { label: "Journal secret" } }, { id: "links-fx1", x: 0, y: 70, w: 12, h: 10, o: { links: [["Piège", "javascript:alert(1)"], ["Phare", "https://phare.invalid/"]] } }],
  });
  const page = await ouvrir(SIEN);
  await page.getByText("Gardien du phare").waitFor();
  assert.doesNotMatch(await texte(page.locator("body")), /Journal secret|Piège/);
  assert.equal(await page.locator('[href^="javascript:"]').count(), 0);
  assert.equal(await look(page), "");
});

essai("réglage coupé : le profil garde ton style, rien n'est demandé au serveur", { sync: { look: "relief", seeOthers: false } }, async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, PARTAGE);
  const page = await ouvrir(SIEN);
  await page.locator(".i42-skills").waitFor();
  assert.equal(await look(page), "relief");
  assert.equal(serveur.demandes.some((demande) => demande.includes("/api/profiles")), false);
});

essai("ton propre profil garde toujours ton style", { sync: { look: "relief" } }, async ({ ouvrir, serveur }) => {
  serveur.partager(MOI.login, PARTAGE);
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  await page.locator(".i42-skills").waitFor();
  assert.equal(await look(page), "relief");
});
