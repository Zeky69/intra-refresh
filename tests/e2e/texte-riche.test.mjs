// « About me » : le texte se met en forme avec les boutons, se règle, et arrive pareil chez les autres.
import assert from "node:assert/strict";
import { AUTRE, MOI } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, debord, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const carte = (o) => ({ id: "about-a1", x: 0, y: 28, w: 12, h: 24, o });
const planche = (o) => ({ "board-profile": [{ id: "banner", x: 0, y: 0, w: 24, h: 28 }, carte(o)] });
const TEXTE = '[data-i42-card="about-a1"] .v-about';

async function regler(page) {
  await page.locator(".i42-customize").click();
  await page.locator('[data-i42-card="about-a1"] .i42-grip').click();
  await page.locator('[data-key="card-tab-view"]').click();
  return page.locator('[data-key="field-text"]');
}

essai("les boutons mettent en forme les mots choisis, et un second clic l'enlève", { sync: planche({ text: "Bonjour le phare" }) }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(MIEN);
  const champ = await regler(page);
  const choisir = (de, a) => champ.evaluate((n, [x, y]) => { n.focus(); n.setSelectionRange(x, y); }, [de, a]);
  const clic = (nom) => page.locator(`[data-key="rich-${nom}"]`).click();
  await choisir(8, 16);
  await clic("bold");
  assert.equal(await champ.inputValue(), "Bonjour **le phare**");
  await clic("italic"); // les mêmes mots sont encore choisis
  assert.equal(await champ.inputValue(), "Bonjour ***le phare***");
  await clic("bold");
  assert.equal(await champ.inputValue(), "Bonjour *le phare*");
  await page.keyboard.press("ControlOrMeta+i");
  assert.equal(await champ.inputValue(), "Bonjour le phare");
  await clic("title");
  assert.equal(await champ.inputValue(), "# Bonjour le phare");
  await clic("title");
  await clic("mark");
  await choisir(0, 0);
  await clic("list");
  await jusqua(() => page.locator(`${TEXTE} li`).count(), "la carte suit pendant qu'on écrit");
  await choisir(0, 0);
  await page.keyboard.press("End");
  await page.keyboard.type("\n");
  await clic("link");
  await page.keyboard.type("https://exemple.invalid/moi"); // l'adresse est déjà choisie
  await jusqua(() => page.locator(`${TEXTE} a`).count(), "le lien est là");
  assert.equal(await page.locator(`${TEXTE} a`).getAttribute("href"), "https://exemple.invalid/moi");
  await page.locator(".i42-toolbar").getByRole("button", { name: "Done" }).click();
  await jusqua(async () => /exemple\.invalid/.test((await stockage.lire("sync"))["board-profile"]?.find(({ id }) => id === "about-a1")?.o.text), "enregistré");
});

essai("taille, épaisseur, alignement et couleur : la carte suit, et revient à l'origine", { sync: planche({ text: "Bonjour le phare" }) }, async ({ ouvrir }) => {
  const page = await ouvrir(MIEN);
  await regler(page);
  const style = () => page.locator(TEXTE).evaluate((n) => { const { fontSize, fontWeight, textAlign } = getComputedStyle(n); return [fontSize, fontWeight, textAlign]; });
  const origine = await style();
  const taille = page.locator('[data-key="field-tsize"]');
  await taille.fill("36");
  await jusqua(async () => (await style())[0] === "36px", "36 px");
  await page.getByRole("button", { name: "Bold", exact: true }).last().click();
  await page.getByRole("button", { name: "Right", exact: true }).click();
  await jusqua(async () => (await style()).join() === "36px,700,right", "épaisseur et alignement");
  await page.locator('[data-key="field-tsize"]').fill("14");
  await jusqua(async () => (await style())[0] === origine[0], "la taille d'origine revient");
});

essai("chez les autres : même mise en forme, aucun code, et rien ne dépasse sur téléphone", async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, { v: 1, items: [{ id: "banner", x: 0, y: 0, w: 24, h: 28 }, carte({ text: '# Bonjour\n**gras** <img src=x onerror="document.title=1"> [x](javascript:alert(1))\n- un', tsize: 80, tcolor: "#e0574f", tweight: "black" })], skin: { look: "" } });
  const page = await ouvrir(`${PROFIL}/users/${AUTRE.login}`, { taille: ETROIT });
  await page.locator(`${TEXTE} li`).waitFor();
  assert.deepEqual(await page.locator(TEXTE).evaluate((n) => [n.querySelectorAll("img, a, script").length, n.querySelector("p").textContent.includes("<img"), getComputedStyle(n).color, n.querySelector(".title").textContent]), [0, true, "rgb(224, 87, 79)", "Bonjour"]);
  assert.ok(await debord(page) <= 0);
});

for (const [s, titre] of [["text", ".v-head"], ["center", ".v-title"]]) essai(`titre, disposition « ${s} » : masqué par la case, et vide s'il est vidé`, { sync: { "board-profile": [{ id: "about-a1", x: 0, y: 0, w: 12, h: 20, s, o: { text: "Hello there" } }] } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(`${PROFIL}/users/${MOI.login}`);
  const vu = page.locator(`[data-i42-card="about-a1"] ${titre}`);
  await vu.waitFor();
  assert.equal(await vu.innerText(), "About me", "jamais touché");
  await page.locator(".i42-customize").click();
  await page.locator('[data-i42-card="about-a1"] .i42-grip').press("Enter");
  await page.locator('[data-key="card-tab-view"]').click();
  const montrer = page.getByRole("checkbox", { name: "Show the title", exact: true });
  await montrer.click();
  await vu.waitFor({ state: "hidden" });
  await montrer.click();
  await vu.waitFor();
  await page.locator('[data-key="field-label"]').fill("");
  await vu.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await jusqua(async () => (await stockage.lire("sync"))["board-profile"]?.[0].o.label === "", "le titre vide est gardé");
  await page.reload();
  await page.locator('[data-i42-card="about-a1"]').getByText("Hello there").waitFor();
  assert.equal(await vu.count(), 0, "« About me » ne revient pas");
});
