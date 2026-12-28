// Décoration du profil : autocollants et dessin. Chez soi, dans « Customize », et chez quelqu'un qui partage.
import assert from "node:assert/strict";
import { AUTRE, MOI, PARTAGE } from "../fixtures/monde.mjs";
import { ETROIT, PROFIL, debord, jusqua, navigateur, texte } from "./lib/index.mjs";

const { essai } = navigateur();
const MIEN = `${PROFIL}/users/${MOI.login}`;
const SIEN = `${PROFIL}/users/${AUTRE.login}`;
const BARRE = { name: /^Customize your/ };
const place = (noeud) => noeud.evaluate((n) => { const b = n.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2 + scrollY].map(Math.round); });

async function regler(ouvrir) {
  const page = await ouvrir(MIEN);
  await page.locator(".i42-skills").waitFor();
  await page.getByRole("button", BARRE).click();
  await page.getByRole("toolbar", BARRE).getByRole("button", { name: "Stickers", exact: true }).click();
  await page.getByRole("button", { name: "Add Coffee" }).waitFor();
  return page;
}
const finir = (page, nom = "Done") => page.getByRole("toolbar", BARRE).getByRole("button", { name: nom, exact: true }).click();

essai("autocollants : posés, glissés, réglés au clavier, puis enregistrés", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir);
  await page.getByRole("button", { name: "Add Coffee" }).click();
  const cafe = page.getByRole("button", { name: /^Coffee sticker/ });
  await cafe.waitFor();
  const [x, y] = await place(cafe);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y + 60, { steps: 6 });
  await page.mouse.up();
  assert.ok(Math.hypot(...(await place(cafe)).map((v, i) => v - [x - 120, y + 60][i])) < 4, "il suit la souris");
  await cafe.press("ArrowRight");
  await cafe.press("+");
  await cafe.press("r");
  await page.getByRole("button", { name: "Add Rubber duck" }).click();
  await page.getByRole("button", { name: /^Rubber duck sticker/ }).press("Delete");
  await finir(page);
  const { deco } = await jusqua(async () => { const s = await stockage.lire("local"); return s.deco?.stickers && s; }, "le profil est enregistré");
  assert.equal(deco.stickers.length, 1);
  assert.deepEqual([deco.stickers[0].k, deco.stickers[0].s], ["coffee", 92]);
  // Hors de « Customize » : il ne reçoit rien, ni souris ni clavier.
  assert.equal(await page.locator(".i42-sticker").evaluate((n) => { const b = n.getBoundingClientRect(); return getComputedStyle(n).pointerEvents === "none" && !document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest(".i42-stickers"); }), true);
  assert.equal(await page.locator(".i42-stickers [tabindex]").count(), 0);
});

essai("dessin : un trait, la gomme, et Cancel rend la bannière d'avant", async ({ ouvrir, stockage }) => {
  const page = await regler(ouvrir);
  await page.getByRole("button", { name: "Take the pencil" }).click();
  const b = await page.locator(".i42-pad-ink").boundingBox();
  const trait = async (y) => { await page.mouse.move(b.x + 60, b.y + y); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y + y + 25, { steps: 8 }); await page.mouse.up(); };
  await trait(30);
  await trait(80);
  const traits = page.locator(".i42-ink path");
  await jusqua(async () => (await traits.count()) === 2, "deux traits");
  await page.getByRole("button", { name: "Eraser" }).click();
  await page.mouse.click(b.x + 130, b.y + 43);
  await jusqua(async () => (await traits.count()) === 1, "la gomme en retire un");
  await finir(page, "Cancel");
  await jusqua(async () => (await page.locator(".i42-ink").count()) === 0, "plus de dessin");
  assert.deepEqual((await stockage.lire("local")).deco?.drawing, undefined);
});

essai("dessin : un trait ne refait pas la planche d'autocollants", async ({ ouvrir }) => {
  const page = await regler(ouvrir);
  await page.getByRole("button", { name: "Take the pencil" }).click();
  const planche = page.locator(".i42-sheet");
  const defile = await planche.evaluate((n) => {
    n.scrollTop = 60;
    window.sorties = 0; // la sortir de la page, même un instant, gèle la page à chaque trait
    new MutationObserver((liste) => { for (const { removedNodes } of liste) for (const r of removedNodes) if (r === n || r.contains(n)) window.sorties++; }).observe(document.body, { childList: true, subtree: true });
    return n.scrollTop;
  });
  const b = await page.locator(".i42-pad-ink").boundingBox();
  for (const y of [30, 80]) { await page.mouse.move(b.x + 60, b.y + y); await page.mouse.down(); await page.mouse.move(b.x + 200, b.y + y + 25, { steps: 8 }); await page.mouse.up(); }
  await jusqua(async () => (await page.locator(".i42-ink path").count()) === 2, "deux traits");
  await page.getByRole("button", { name: "Undo line" }).click();
  await jusqua(async () => (await page.locator(".i42-ink path").count()) === 1, "un trait en moins");
  assert.equal(await page.evaluate(() => window.sorties), 0, "la planche n'a pas quitté la page");
  assert.ok(defile > 0);
  assert.equal(await planche.evaluate((n) => n.scrollTop), defile, "et reste où elle était");
});

const MONTRE = { ...PARTAGE, items: PARTAGE.items.map((carte) => (carte.id === "banner" ? { ...carte, s: "cover" } : carte)), more: {
  stickers: [{ k: "duck", x: 990, y: 60, s: 84, r: 12 }, { k: "inconnu", x: 100, y: 60 }],
  drawing: [{ c: "#e9b949", w: 7, p: [100, 100, 500, 800, 900, 100] }],
} };
essai("chez quelqu'un qui partage : ses décors, rien à toi", { local: { deco: { drawing: [{ w: 5, p: [0, 0, 500, 500] }, { w: 5, p: [0, 500, 500, 0] }] } } }, async ({ ouvrir, serveur }) => {
  serveur.partager(AUTRE.login, MONTRE);
  for (const taille of [undefined, ETROIT]) {
    const page = await ouvrir(SIEN, taille ? { taille } : {});
    await page.locator(".i42-ink path").first().waitFor({ state: "attached" });
    assert.equal(await page.locator(".i42-ink path").count(), 1);
    assert.equal(await page.locator(".i42-sticker").count(), 1, "un autocollant inconnu est ignoré");
    assert.equal(await debord(page), 0);
    if (!taille) { // et retour à ton propre style
      await page.getByRole("button", { name: `${AUTRE.login}'s style` }).click();
      await jusqua(async () => (await page.locator(".i42-sticker").count()) === 0, "plus rien de ses décors");
    }
    await page.close();
  }
});
