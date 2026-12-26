// Le faux intra : répond à la place du site, note tout ce qui lui est demandé, et accepte des réponses différentes le temps d'un test.
import { readFileSync } from "node:fs";
import * as monde from "../../fixtures/monde.mjs";
import * as pages from "../../fixtures/pages.mjs";

const CSS = readFileSync(new URL("../../fixtures/site.css", import.meta.url), "utf8");
const html = (body) => ({ contentType: "text/html; charset=utf-8", body });
const json = (valeur) => ({ contentType: "application/json", body: JSON.stringify(valeur) });
const image = (body) => ({ contentType: "image/svg+xml", body });

// Une ligne par adresse : [hôte, chemin, réponse]. La première qui convient gagne.
function adresses(reglages) {
  const { MOI, AUTRE } = monde;
  const personne = (login) => monde.PERSONNES.find((p) => p.login === login) ?? { ...AUTRE, login, nom: login };
  return [
    ["*", /^\/faux\/site\.css$/, () => ({ contentType: "text/css", body: CSS })],
    ["*", /^\/favicon\.ico$/, () => ({ status: 204, body: "" })],
    ["profile", /^\/$/, () => html(pages.accueil(reglages))],
    ["profile", /^\/users\/([\w-]+)\/skills$/, () => json(monde.SKILLS)],
    ["profile", /^\/users\/([\w-]+)\/goals$/, () => json({ next_milestone: monde.francaise(monde.jour(monde.ECHEANCE)), cc_validated: false })],
    ["profile", /^\/users\/([\w-]+)\/coalitions$/, () => json({ coalitions_user: { rank: 7, coalition: { name: AUTRE.coalition, color: "#a36e3c" } } })],
    ["profile", /^\/users\/([\w-]+)\/?$/, ([, login], url) => (url.searchParams.has("ams")
      ? json({ login, usual_full_name: personne(login).nom, image: { versions: {} }, cursus: [{ "42cursus": { level: 6.4 } }], groups: [] })
      : html(pages.profil(personne(login), reglages)))],
    ["profile", /^\/(events|exams)\/\d+$/, () => html(pages.evenement())],
    ["profile", /^\/blocs\/\d+\/coalitions\/\d+$/, () => html("<!DOCTYPE html><title>Coalition</title>")],
    ["profile", /^\/slots$/, () => html(pages.creneaux())],
    ["projects", /^\/scale_teams\/1\/feedbacks\/new$/, () => html(pages.feedback())],
    ["profile-v3", /^\//, () => html(pages.v3())],
    ["translate", /^\/users\/([\w-]+)\/locations_stats\.json$/, ([, login]) => json(monde.presences(login))],
    ["meta", /^\/clusters$/, () => html(pages.clusters())],
    ["meta", /^\/clusters\.json$/, () => json(reglages.place ? [...monde.CONNECTES, { login: MOI.login, host: reglages.place, begin_at: monde.ilYa(84), end_at: null, campus_id: Number(monde.CAMPUS) }] : monde.CONNECTES)],
    ["cdn", /^\/faux\/(z\d)\.svg$/, ([, etage]) => image(pages.plan(etage))],
    ["projects", /^\/$/, () => html(pages.accueilProjets())],
    ["projects", /^\/projects\/list$/, () => html(pages.listeOrigine())],
    ["projects", /^\/projects\/graph$/, () => html(pages.graphe(reglages.cursus ?? "42next"))],
    ["projects", /^\/project_data\.json$/, (_, url) => json(url.searchParams.get("cursus_id") === "9" ? monde.COULOIR : monde.projets())],
    ["projects", /^\/projects\/[\w-]+\/stats\.json$/, () => json(monde.STATS)],
    ["projects", /^\/projects\/[\w-]+$/, () => html(pages.projet())],
    ["shop", /^\/$/, () => html(pages.boutique())],
    ["elearning", /^\/$/, () => html(pages.cours())],
  ];
}

export function fauxIntra() {
  const reglages = {};
  const table = adresses(reglages);
  let autres = []; // réponses posées par un test : [morceau d'adresse, réponse]
  const intra = {
    demandes: [], // « GET https://… »
    inconnues: [], // demandes que rien n'attendait : le test échoue
    envois: [], // tout ce qui n'est pas une lecture : l'extension n'en fait jamais sur l'intra
    reglages,
    // intra.repondre("/skills", { status: 500 }) : vaut jusqu'à la fin du test.
    repondre(morceau, reponse) { autres.unshift([morceau, reponse]); },
    casser(morceau) { intra.repondre(morceau, { contentType: "application/json", body: "<!doctype html>panne" }); },
    combien: (morceau) => intra.demandes.filter((demande) => demande.includes(morceau)).length,
    remettre() {
      autres = [];
      for (const cle of Object.keys(reglages)) delete reglages[cle];
      for (const liste of [intra.demandes, intra.inconnues, intra.envois]) liste.length = 0;
    },
    async traiter(route) {
      const demande = route.request();
      const url = new URL(demande.url());
      const ligne = `${demande.method()} ${url.href}`;
      intra.demandes.push(ligne);
      if (!["GET", "HEAD", "OPTIONS"].includes(demande.method())) intra.envois.push(ligne);
      const origine = demande.headers().origin;
      const headers = origine ? { "access-control-allow-origin": origine, "access-control-allow-credentials": "true", "access-control-allow-headers": "*" } : {};
      const speciale = autres.find(([morceau]) => url.href.includes(morceau))?.[1];
      if (speciale) return route.fulfill({ body: "", ...(typeof speciale === "function" ? speciale(url) : speciale), headers });
      const hote = url.hostname.replace(/\.intra\.42\.fr$/, "");
      for (const [nom, chemin, reponse] of table) {
        const trouve = (nom === "*" || nom === hote) && url.pathname.match(chemin);
        if (trouve) return route.fulfill({ ...reponse(trouve, url), headers });
      }
      intra.inconnues.push(ligne);
      return route.fulfill({ status: 404, body: "", headers });
    },
  };
  return intra;
}
