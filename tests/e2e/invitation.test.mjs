// L'invitation à se connecter : bien visible dans la fenêtre et sur l'icône, jamais obligatoire.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adresseDemandee, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur({ taille: { width: 320, height: 600 } });
const COMPTE = { token: "t", login: "mlunaire", at: 1 };
const { version: VERSION } = JSON.parse(readFileSync(new URL("../../manifest.json", import.meta.url), "utf8"));
const JOUR = 24 * 36e5;
const pastille = (page, texte) => jusqua(() => page.evaluate((t) => chrome.action.getBadgeText({}).then((lu) => lu === t), texte), `la pastille « ${texte} »`);
const enGrand = (page) => page.locator("#join.big").waitFor();
const enLigne = (page) => page.locator("#join:not(.big)").waitFor();

essai("sans compte : la grande invitation en haut, un « 1 » sur l'icône, et tout reste utilisable", async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(popup);
  await enGrand(page);
  await pastille(page, "1");
  assert.equal(await page.getByRole("button", { name: "Sign in with 42" }).count(), 1);
  assert.ok(await page.evaluate(() => document.body.offsetHeight <= 600));
  await page.getByRole("button", { name: "Swiss" }).click();
  await jusqua(async () => (await stockage.lire("sync")).look === "suisse", "le style se choisit sans compte");
  for (const nom of ["Account", "Settings"]) {
    await page.getByRole("tab", { name: nom }).click();
    assert.equal(await page.getByRole("button", { name: "Sign in with 42" }).count(), 1, `un seul bouton dans ${nom}`);
    assert.ok(await page.evaluate(() => document.body.scrollHeight <= 600), nom);
  }
});

essai("« Continuer sans compte » : une ligne reste, et la grande revient trois jours plus tard", async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(popup);
  await page.getByRole("button", { name: "Continue without an account" }).click();
  await enLigne(page);
  await page.getByText("Not signed in").waitFor();
  await pastille(page, "");
  await page.reload();
  await enLigne(page);
  await stockage.regler("local", { joinLater: Date.now() - 3 * JOUR - 1000 });
  await enGrand(page);
  await pastille(page, "1");
});

essai("connecté : plus rien ; connexion expirée : une ligne et la pastille", { local: { account: COMPTE } }, async ({ ouvrir, popup, stockage }) => {
  const page = await ouvrir(popup);
  await page.locator("#who").waitFor({ state: "attached" });
  await pastille(page, "");
  assert.equal(await page.locator("#join").isVisible(), false);
  await stockage.regler("local", { account: { expired: true } });
  await enLigne(page);
  await pastille(page, "1");
});

essai("avec l'encart du Store : une ligne, et tout tient dans la fenêtre", { local: { update: { version: VERSION, store: VERSION, checkedAt: Date.now() } } }, async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup);
  await page.locator("#move-card").waitFor();
  await enLigne(page);
  await page.locator("#looks button").first().waitFor({ state: "attached" });
  assert.ok(await page.evaluate(() => document.body.scrollHeight <= 600 && document.querySelector("#style").getBoundingClientRect().bottom <= 600));
});

essai("le bouton ouvre la connexion avec 42", async ({ ouvrir, popup }) => {
  const page = await ouvrir(popup);
  await enGrand(page);
  const [onglet] = await Promise.all([page.context().waitForEvent("page"), page.locator("#join-go").click()]);
  await adresseDemandee(onglet, /\/auth\/start\?c=/, "la page de connexion");
});
