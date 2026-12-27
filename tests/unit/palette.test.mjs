// Recherche rapide : ce que le texte tapé doit trouver, et dans quel ordre. node --test tests/unit/palette.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import "../../src/palette/match.js";

const { rank, score, isLogin, fold } = globalThis.I42.palette;

const project = (name, running = false) => ({ id: `project:${name}`, kind: "project", name, running });
const page = (name, words = []) => ({ id: `page:${name}`, kind: "page", name, words });
const LIST = [
  project("Libft"), project("ft_printf"), project("get_next_line"), project("push_swap"), project("minishell"), project("NetPractice"),
  project("CPP Module 01"), project("CPP Module 02", true), project("C Piscine C 09"), project("C Piscine C 08"), project("Exam Rank 02"), project("webserv"),
  page("Slots", ["evaluations"]), page("Clusters", ["map"]), page("Holy Graph"), page("Projects"),
];
const names = (text, recent) => rank(LIST, text, recent).map((item) => item.name);

test("les projets du sujet se trouvent, écrits comme on les dit", () => {
  assert.equal(names("libft")[0], "Libft");
  for (const text of ["ft_printf", "printf", "ftprintf", "FT PRINTF"]) assert.equal(names(text)[0], "ft_printf", text);
  for (const text of ["get next line", "gnl", "getnext", "get_next_line", "next line"]) assert.equal(names(text)[0], "get_next_line", text);
  assert.equal(names("slots")[0], "Slots");
});

test("ni accents, ni majuscules, ni ponctuation", () => {
  assert.ok(score("evaluation", "Évaluation") > 0);
  assert.ok(score("ÉVAL", "evaluation") > 0);
  assert.deepEqual(fold("Net-Practice_ v2").words, ["net", "practice", "v2"]);
});

test("début du nom, puis début d'un mot, puis initiales, puis lettres dans l'ordre", () => {
  const steps = [score("get", "get_next_line"), score("next", "get_next_line"), score("gnl", "get_next_line"), score("gtnxt", "get_next_line")];
  assert.ok(steps.every((points, i) => points > 0 && (!i || points < steps[i - 1])), steps.join(" > "));
  assert.ok(score("libft", "Libft") > score("libft", "Libft advanced"), "le nom exact passe devant");
});

test("mots séparés, chiffres et milieu de mot", () => {
  assert.equal(names("c 09")[0], "C Piscine C 09");
  assert.equal(names("c09")[0], "C Piscine C 09");
  assert.equal(names("rank 02")[0], "Exam Rank 02");
  assert.equal(names("shell")[0], "minishell");
  assert.equal(names("practice")[0], "NetPractice");
  assert.equal(names("pshswp")[0], "push_swap");
});

test("à égalité : projet en cours, puis récents, puis pages", () => {
  assert.equal(names("cpp module")[0], "CPP Module 02");
  assert.equal(names("c piscine")[0], "C Piscine C 08");
  assert.equal(names("c piscine", ["project:C Piscine C 09"])[0], "C Piscine C 09");
  assert.equal(names("libft", ["project:get_next_line"])[0], "Libft", "un récent ne passe pas devant un meilleur nom");
});

test("un surnom trouve la page, après les vrais noms", () => {
  assert.deepEqual(names("map"), ["Clusters"]);
  assert.ok(rank([page("A", ["map"]), page("Map")], "map")[0].name === "Map");
});

test("un login ne ressemble pas à un projet", () => {
  for (const login of ["jdupont", "amartin", "lbernard"]) assert.deepEqual(names(login), [], login);
  for (const text of ["", "   ", "???", "zzzz"]) assert.deepEqual(names(text), [], text);
});

test("ce qui peut être un login", () => {
  for (const text of ["jdupont", "ab", "a-b_9"]) assert.ok(isLogin(text), text);
  for (const text of ["a", "9abc", "j dupont", "Jdupont", "a.b", "a/b", "../x", ""]) assert.ok(!isLogin(text), text);
});

test("un début de mot est sûr, une ressemblance ne l'est pas", () => {
  const sure = (name, text) => globalThis.I42.palette.sure(project(name), text);
  for (const text of ["get", "next", "get_next_line"]) assert.ok(sure("get_next_line", text), text);
  for (const text of ["gnl", "gtnxt", "extl"]) assert.ok(!sure("get_next_line", text), text);
  assert.ok(globalThis.I42.palette.sure(page("Clusters", ["map"]), "map"));
});
