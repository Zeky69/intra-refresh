// Journal d'erreurs et « Signaler un problème » : ni adresse, ni login, et une adresse GitHub qui tient.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "../../src/core/errors.js";
import "../../src/shared/langs/index.js";
import { browserOf, reportOf, reportUrl } from "../../src/popup/report-text.js";

const { describe, merge, pageType, scrub } = globalThis.I42.errors;
const T = globalThis.I42_LANGS.TEXTS.fr;
const ROOT = "chrome-extension://abcdefgh/";
const typeOf = (address) => pageType(new URL(address));

test("le genre de la page, jamais son adresse", () => {
  const pages = {
    "https://profile.intra.42.fr/": "home", "https://profile.intra.42.fr/users/abruine/": "profile", "https://profile.intra.42.fr/slots": "slots",
    "https://profile.intra.42.fr/blocs/66/coalitions": "coalitions", "https://profile.intra.42.fr/blocs/66/coalitions/335/scores": "coalitions", "https://profile.intra.42.fr/blocs/66/scores": "coalitions",
    "https://profile.intra.42.fr/users/abruine/edit": "intra", "https://projects.intra.42.fr/#projects": "list", "https://projects.intra.42.fr/projects/list?page=1": "list", "https://projects.intra.42.fr/": "projects",
    "https://projects.intra.42.fr/projects/graph": "graph", "https://projects.intra.42.fr/projects/libft": "project",
    "https://projects.intra.42.fr/projects/libft/projects_users/4": "intra", "https://meta.intra.42.fr/clusters": "clusters",
    "https://meta.intra.42.fr/campus/paris/clusters": "clusters", "https://meta.intra.42.fr/articles/4": "articles", "https://shop.intra.42.fr/products": "shop",
    "https://elearning.intra.42.fr/": "elearning", "https://companies.intra.42.fr/offers": "companies", "https://profile-v3.intra.42.fr/users/abruine": "v3", "https://autre.intra.42.fr/x": "intra",
    "https://42intra.codeky.fr/style": "site", "https://phare.invalid/users/abruine": "other", "chrome-extension://abc/src/popup/popup.html": "extension",
  };
  for (const [address, type] of Object.entries(pages)) {
    assert.equal(typeOf(address), type, address);
    for (const words of Object.values(globalThis.I42_LANGS.TEXTS)) assert.ok(words.pages[type], type);
  }
});

test("adresses, logins et morceaux de page sont retirés des messages", () => {
  const cases = {
    "Error: https://profile.intra.42.fr/users/abruine/locations_stats.json 404": "Error: [address] 404",
    "raté pour /users/abruine/x et users/CDUNE": "raté pour /users/[…] et users/[…]",
    "abruine a échoué, pas abruines ni x-abruine": "[login] a échoué, pas abruines ni x-abruine",
    "écris à a.bruine@exemple.invalid": "écris à [address]",
    'Unexpected token, "{"login":"zz' : 'Unexpected token, […]login[…]zz',
    "Cannot read properties of null (reading 'querySelector')": "Cannot read properties of null (reading 'querySelector')",
  };
  for (const [text, expected] of Object.entries(cases)) assert.equal(scrub(text, ["abruine", "", null, "a.*"]), expected);
  assert.equal(scrub("a".repeat(900)).length, 200);
});

test("seules les erreurs de nos fichiers comptent", () => {
  const stack = `TypeError: x\n    at draw (${ROOT}src/graph/draw.js:12:5)\n    at https://profile.intra.42.fr/app.js:1:1`;
  assert.deepEqual(describe({ name: "TypeError", message: "x", stack }, ROOT), { message: "TypeError: x", place: "src/graph/draw.js:12" });
  const fox = "draw@moz-extension://1234/src/graph/draw.js:12:5\n";
  assert.equal(describe({ name: "Error", message: "x", stack: fox }, "moz-extension://1234/").place, "src/graph/draw.js:12");
  for (const other of [{ stack: "at https://profile.intra.42.fr/app.js:1:1" }, { stack: "at chrome-extension://uneautre/a.js:1" }, "texte", null, undefined, {}]) {
    assert.equal(describe(other, ROOT), null);
  }
});

test("cinq erreurs au plus, sans doublon, la plus récente d'abord", () => {
  let list = null;
  for (let i = 0; i < 9; i++) list = merge(list, { message: `e${i}`, place: "a" });
  assert.deepEqual(list.map(({ message }) => message), ["e8", "e7", "e6", "e5", "e4"]);
  assert.deepEqual(merge(list, { message: "e6", place: "a", at: 2 }).map(({ message }) => message), ["e6", "e8", "e7", "e5", "e4"]);
});

test("navigateur et système", () => {
  const agents = {
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36": "Chrome 143, macOS",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0": "Edge 143, Windows",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36 OPR/126.0.0.0": "Opera 126, Linux",
    "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0": "Firefox 140, Linux",
    "": "",
  };
  for (const [agent, name] of Object.entries(agents)) assert.equal(browserOf(agent), name);
});

const FACTS = { version: "2.9.0", browser: "Chrome 143, macOS", language: "Français", look: "Suisse", page: "clusters" };
const error = { message: "TypeError: abruine", place: "src/a.js:1", version: "2.9.0", page: "home", at: Date.UTC(2026, 11, 25, 9, 5) };

test("ce qui est montré est ce qui est écrit, dans les champs du formulaire", () => {
  const report = reportOf({ ...FACTS, errors: [error] }, T, (text) => scrub(text, ["abruine"]));
  assert.equal(report.title, "Problème : clusters (v2.9.0)");
  assert.equal(report.infos, "Version : 2.9.0\nNavigateur : Chrome 143, macOS\nLangue : Français\nStyle : Suisse\nPage ouverte : clusters");
  assert.equal(report.errors, "2026-12-25 09:05 UTC · v2.9.0 · accueil · src/a.js:1 · TypeError: [login]");
  const url = new URL(reportUrl("Zeky69/intra-refresh", report));
  assert.equal(url.origin + url.pathname, "https://github.com/Zeky69/intra-refresh/issues/new");
  assert.deepEqual(Object.fromEntries(url.searchParams), { template: "probleme.yml", title: report.title, infos: report.infos, erreurs: report.errors });
  const form = readFileSync(new URL("../../.github/ISSUE_TEMPLATE/probleme.yml", import.meta.url), "utf8");
  for (const id of ["infos", "erreurs"]) assert.match(form, new RegExp(`^    id: ${id}$`, "m"));
});

test("sans erreur, ou avec un journal illisible", () => {
  for (const errors of [[], null, "x"]) assert.equal(reportOf({ ...FACTS, errors }, T, scrub).errors, "Aucune erreur notée");
  assert.doesNotThrow(() => reportOf({ ...FACTS, errors: [null, {}] }, T, scrub));
});

test("l'adresse reste assez courte pour GitHub", () => {
  const report = { title: "x", infos: "y", errors: Array.from({ length: 5 }, (_, i) => `${i}${"é".repeat(600)}`).join("\n") };
  const url = reportUrl("a/b", report);
  assert.ok(url.length <= 7000);
  assert.match(new URL(url).searchParams.get("erreurs"), /^0/, "les plus récentes restent");
});
