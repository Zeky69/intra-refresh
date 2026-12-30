// L'icône des raccourcis vers 42, et les liens d'images acceptés. node --test tests/unit/raccourcis.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
await import("../../src/cards/site-icons.js");
await import("../../src/shared/clean.js");
const { pageOf42 } = globalThis.I42.siteIcons;
const { pictureLink, cleanDeco } = globalThis.I42_CLEAN;

test("chaque page de 42 a son dessin", () => {
  for (const [adresse, dessin] of [
    ["https://profile.intra.42.fr/slots", "slots"], ["https://meta.intra.42.fr/clusters", "clusters"], ["https://meta.intra.42.fr/campus/48/clusters#k1", "clusters"], ["https://projects.intra.42.fr", "projects"],
    ["https://projects.intra.42.fr/projects/graph", "graph"], ["https://profile.intra.42.fr/", "person"], ["https://profile-v3.intra.42.fr/users/pgalet", "person"], ["https://shop.intra.42.fr", "shop"],
    ["https://profile.intra.42.fr/events", "agenda"], ["https://profile.intra.42.fr/blocs/66/coalitions/335", "flag"], ["https://profile.intra.42.fr/une-page-inconnue", "page"], ["https://admin.intra.42.fr/", "page"], ["https://42.fr", "page"],
    ["https://github.com", ""], ["https://notes42.fr", ""], ["https://intra.42.fr.exemple.com/slots", ""],
  ]) assert.equal(pageOf42(adresse), dessin, adresse);
});
test("lien d'image : en https, sans rien qui sorte d'une feuille de style", () => {
  assert.equal(pictureLink("https://exemple.com/chat.gif?a=1"), "https://exemple.com/chat.gif?a=1");
  assert.equal(pictureLink('https://exemple.com/a") , url(b\\c).gif'), "https://exemple.com/a%22%29%20,%20url%28b/c%29.gif");
  for (const non of ["http://exemple.com/a.gif", "javascript:alert(1)", "data:image/gif;base64,AAAA", "https://moi:secret@exemple.com/a.gif", "https://localhost/a.gif", `https://exemple.com/${"a".repeat(2000)}`, "", null, ["https://exemple.com/a.gif"]]) assert.equal(pictureLink(non), undefined, String(non).slice(0, 40));
  const lien = "https://exemple.com/a.gif";
  assert.deepEqual(cleanDeco({ pictures: { banner: lien, photo: "a".repeat(32), autre: lien } }), { pictures: { banner: lien, photo: "a".repeat(32) } });
  assert.deepEqual(cleanDeco({ pictures: { banner: "http://exemple.com/a.gif" } }), {});
});
