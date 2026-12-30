// Au rechargement, la photo s'affiche du premier coup : ni initiales, ni cadre qui disparaît. Et la carte Milestones ne défile jamais.
import assert from "node:assert/strict";
import { MOI } from "../fixtures/monde.mjs";
import { ETROIT, LARGE, PROFIL, jusqua, navigateur } from "./lib/index.mjs";

const { essai } = navigateur();
const PHOTO = "https://cdn.intra.42.fr/faux/photo.svg";
const fiche = (versions) => ({ contentType: "application/json", body: JSON.stringify({ login: MOI.login, image: { versions }, cursus: [], groups: [] }) });
const CARTE = { id: "banner", x: 0, y: 0, w: 24, h: 28, s: "center" };

// Ce que montre la photo à chaque image affichée, depuis le tout début de la page : « lettres », « cadre », « photo ».
const filmer = (page) => page.addInitScript(() => {
  window.film = [];
  const voir = () => {
    const photo = document.querySelector(".w-banner .v-photo");
    if (photo && !("i42Hold" in document.documentElement.dataset)) { // transparente : la page attend encore ses effets (core/late.js)
      const vu = [photo.innerText.trim() && "lettres", photo.querySelector(".i42-portrait") && "cadre", photo.querySelector("img") && "photo"].filter(Boolean).join("+");
      if (window.film.at(-1) !== vu) window.film.push(vu);
    }
    requestAnimationFrame(voir);
  };
  requestAnimationFrame(voir);
});

for (const [nom, fx, attendu] of [["sans cadre", {}, "photo"], ["avec un cadre", { frame: "flammes" }, "cadre+photo"]]) {
  essai(`photo de l'accueil, ${nom} : posée du premier coup`, { sync: { fx, "board-home": [CARTE] } }, async ({ ouvrir, intra }) => {
    intra.repondre("ams=true", fiche({ medium: PHOTO }));
    const page = await ouvrir(PROFIL);
    await page.locator(".w-banner .v-photo img").first().waitFor({ state: "attached" });
    await filmer(page);
    await page.reload();
    await page.locator(".w-banner .v-photo img").first().waitFor({ state: "attached" });
    await page.waitForTimeout(800);
    assert.deepEqual(await page.evaluate(() => window.film), [attendu]);
  });
}

essai("première visite : la place reste vide, sans initiales, jusqu'à la photo", { sync: { "board-home": [CARTE] } }, async ({ ouvrir, intra }) => {
  intra.repondre("ams=true", fiche({ medium: PHOTO }));
  const page = await ouvrir("");
  await filmer(page);
  await page.goto(PROFIL);
  await page.locator(".w-banner .v-photo img").waitFor({ state: "attached" });
  assert.ok((await page.evaluate(() => window.film)).every((vu) => !vu.includes("lettres")));
});

essai("personne sans photo, ou photo qui manque : les initiales", { sync: { "board-home": [CARTE] } }, async ({ ouvrir, intra }) => {
  const page = await ouvrir(PROFIL);
  const lettres = async () => (await page.locator(".w-banner .v-photo").innerText()).toLowerCase() === MOI.login.slice(0, 2);
  await jusqua(lettres, "les initiales");
  intra.repondre("ams=true", fiche({ medium: "https://cdn.intra.42.fr/faux/absente.svg" }));
  intra.repondre("absente.svg", { status: 404, body: "" });
  await page.reload();
  await jusqua(lettres, "les initiales à la place de l'image cassée");
});

essai("Milestones ne défile pas : ni dans un sens ni dans l'autre, dans chaque vue, même réduite", { sync: { "board-home": [] } }, async ({ ouvrir, stockage }) => {
  const page = await ouvrir(PROFIL);
  for (const taille of [LARGE, ETROIT]) {
    await page.setViewportSize(taille);
    for (const reglages of [{ look: "", density: "1" }, { look: "suisse", density: "1.25" }]) {
      for (const s of ["classic", "path", "list", "dial", "days", "count"]) {
        for (const w of taille === LARGE ? [24, 10] : [24]) {
          await stockage.regler("sync", { ...reglages, "board-home": [{ id: "milestone", x: 0, y: 0, w, h: 14, s }] });
          const cas = `${reglages.look || "style de base"}, ${s}, largeur ${w}, écran ${taille.width}`;
          await page.waitForFunction(([vue, look]) => {
            const carte = document.querySelector(".i42-track[data-i42-card]");
            return carte && (document.documentElement.dataset.i42Look ?? "") === look && (vue === "classic" ? !carte.dataset.i42View : carte.querySelector(`.s-${vue}`));
          }, [s, reglages.look]);
          await page.waitForTimeout(120);
          const vu = await page.evaluate(() => {
            const carte = document.querySelector(".i42-track"), dedans = [carte, ...carte.querySelectorAll("*")].filter((n) => n.offsetParent && !n.closest("svg, .i42-edge, .i42-motif"));
            return {
              defile: dedans.filter((n) => /auto|scroll/.test(`${getComputedStyle(n).overflowX} ${getComputedStyle(n).overflowY}`) && (n.scrollHeight > n.clientHeight || n.scrollWidth > n.clientWidth)).map((n) => n.className),
              coupe: Math.max(0, ...[carte, carte.querySelector(".i42-view")].filter(Boolean).map((n) => n.scrollHeight - n.clientHeight)),
            };
          });
          assert.deepEqual(vu.defile, [], cas);
          assert.ok(vu.coupe <= 1, `${cas} : rien n'est coupé (${vu.coupe} px)`);
        }
      }
    }
  }
});

essai("le dessin de la bannière a sa bonne taille dès la première image", { sync: { fx: { cover: "matrice" }, "board-home": [CARTE] } }, async ({ ouvrir }) => {
  const page = await ouvrir("");
  await page.addInitScript(() => {
    window.ecarts = [];
    const voir = () => {
      // Juste après la mise en page : ce que cette image va montrer.
      const [boite, dessin] = [document.querySelector(".profile-banner"), document.querySelector(".i42-cover-art svg")];
      if (boite && dessin) window.ecarts.push(Math.abs(boite.clientHeight - Number(dessin.getAttribute("height"))));
      requestAnimationFrame(() => setTimeout(voir));
    };
    voir();
  });
  await page.goto(PROFIL);
  await page.locator(".i42-cover-art").waitFor({ state: "attached" });
  await page.waitForTimeout(1200);
  const ecarts = await page.evaluate(() => window.ecarts);
  assert.ok(ecarts.length > 10 && Math.max(...ecarts) <= 1, `écart de hauteur : ${Math.max(...ecarts)} px`);
});

// Lire la page, la nettoyer, poser les cartes : d'un coup, avant le premier affichage. Avant, elle s'affichait brute puis se refaisait trois fois.
essai("le profil est posé avant d'être vu, et la frise garde son élément quand sa date arrive", { sync: { seeOthers: false, "board-profile": [CARTE, { id: "clock-a1", x: 0, y: 28, w: 8, h: 14 }] } }, async ({ ouvrir }) => {
  const page = await ouvrir("");
  await page.addInitScript(() => {
    window.vus = [];
    window.frises = new Set();
    const apres = new MessageChannel(); // juste après chaque image : ce qui a vraiment été montré
    apres.port1.onmessage = () => {
      const contenu = document.querySelector(".page-content .container-item");
      if (contenu && document.querySelector(".profile-banner") && !("i42Hold" in document.documentElement.dataset)) window.vus.push(Boolean(document.querySelector(".i42-board [data-i42-card]")));
      const frise = document.querySelector(".i42-track:not(.i42-wait)");
      if (frise) window.frises.add(frise);
    };
    const voir = () => { apres.port2.postMessage(0); requestAnimationFrame(voir); };
    requestAnimationFrame(voir);
  });
  // Au ralenti, comme sur une petite machine : la réponse du stockage de l'extension arrive alors après la page.
  await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 3 });
  await page.goto(`${PROFIL}/users/${MOI.login}`);
  await page.waitForTimeout(1500);
  const vus = await page.evaluate(() => window.vus);
  assert.ok(vus.length > 10 && vus.every(Boolean), `les cartes sont là dès la première image (${vus.filter((vu) => !vu).length} images sans)`);
  assert.ok(await page.evaluate(() => window.frises.size) <= 1, "une seule frise, mise à jour sur place");
  assert.equal(await page.evaluate(() => [...document.fonts].some((face) => face.family.includes("Host Grotesk") && face.status === "loaded")), true, "la police est chargée");
});
