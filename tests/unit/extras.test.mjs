// Ce qu'un profil montre en plus (effets, autocollants, dessin) : ce qui passe le filtre, et ce qui n'y passe pas.
import assert from "node:assert/strict";
import { test } from "node:test";
import "../../src/shared/clean.js";
import "../../src/shared/effects.js";
import "../../src/shared/looks.js";

const { cleanProfile, cleanSkin, cleanDeco, cleanItems, skinOf, listed, picked, OPTIONS } = globalThis.I42_CLEAN;
const { I42_FX: FX, I42_BARS: BARS, I42_LOOKS: LOOKS } = globalThis;
const profil = (more) => cleanProfile({ items: null, skin: {}, more });

test("chaque famille d'effets commence par « aucun », et le filtre connaît toutes les familles", () => {
  for (const { key, en, options } of FX) {
    assert.ok(en);
    assert.equal(options[0][0], "", key);
    assert.equal(new Set(options.map(([v]) => v)).size, options.length, key);
    for (const [v] of options.slice(1)) assert.deepEqual(cleanSkin({ fx: { [key]: v } }).fx, { [key]: v });
  }
});
test("les effets et leurs détails suivent le style partagé, bornés", () => {
  const fx = { bg: "neige", bgColor: "#3b82e0", bgSpeed: 9999, bgForce: 1, cover: "<b>", nameFont: "serif", nameSize: 140, frameColor: "red;}", bar: "regle", autre: "x" };
  assert.deepEqual(skinOf({ look: "topo", fx }, "").fx, { bg: "neige", bgColor: "#3b82e0", bgSpeed: 300, bgForce: 20, nameFont: "serif", nameSize: 140 });
  assert.ok(!("fx" in cleanSkin({ fx: {} })));
});
test("le style propre à une carte et ses détails passent le filtre, le reste non", () => {
  const rules = { accepts: listed(["skills"], ["skills"]), options: picked(OPTIONS) };
  const lire = (o) => cleanItems([{ id: "skills", x: 0, y: 0, w: 12, h: 20, o }], rules)[0].o;
  const o = { skin: "neon", light: "dark", edge: "glow", round: 20, font: "hand", bar: "vu", barh: 12, ring: "dots", cell: "heart" };
  assert.deepEqual(lire(o), o);
  assert.deepEqual(lire({ skin: "x{}", edge: "url(x)", round: 900, font: "Arial", barh: 0 }), { round: 48, barh: 2 });
  for (const look of Object.keys(LOOKS)) assert.deepEqual(lire({ skin: look || "base" }), { skin: look || "base" });
  for (const [bar] of BARS.slice(1)) assert.deepEqual(lire({ bar }), { bar });
});
test("un profil sans rien de plus garde sa forme d'avant", () => {
  assert.deepEqual(Object.keys(profil()), ["items", "skin"]);
  assert.deepEqual(Object.keys(profil({ inconnu: 1, status: {} })), ["items", "skin"]);
});
test("contenu hostile : borné ou retiré", () => {
  const { more } = profil({
    stickers: [{ k: "a\"><script>", x: 1, y: 1 }, { k: "cafe", x: 9e9, y: -5, s: 9999, r: "x" }, null, ...Array(80).fill({ k: "cafe", x: 1, y: 1 })],
    drawing: [{ c: "url(x)", w: 99, p: [0, 0, 5000, 10] }, { p: [1, 2, 3] }, { p: ["a", 1, 2, 3] }],
  });
  assert.equal(more.stickers.length, 38);
  assert.deepEqual(more.stickers[0], { k: "cafe", x: 1000, y: 0, s: 240 });
  assert.deepEqual(more.drawing, [{ w: 24, p: [0, 0, 1000, 10] }]);
  assert.deepEqual(Object.keys(more), ["stickers", "drawing"]);
  assert.deepEqual(cleanDeco("x"), {});
});
