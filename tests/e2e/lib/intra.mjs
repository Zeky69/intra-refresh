// Le faux intra : répond à la place du site, note tout ce qui lui est demandé, et accepte des réponses différentes le temps d'un test.
import { readFileSync } from "node:fs";
import * as blocs from "../../fixtures/coalitions.mjs";
import * as monde from "../../fixtures/monde.mjs";
import * as pages from "../../fixtures/pages.mjs";

const CSS = readFileSync(new URL("../../fixtures/site.css", import.meta.url), "utf8");
const html = (body) => ({ contentType: "text/html; charset=utf-8", body });
const json = (valeur) => ({ contentType: "application/json", body: JSON.stringify(valeur) });
const image = (body) => ({ contentType: "image/svg+xml", body });

// La recherche du site, avec ses défauts : trois lettres au moins, cinq personnes au plus, un seul mot, et les lettres accentuées sont perdues.
function chercher(texte) {
  const mot = texte.toLowerCase().replace(/[^\x20-\x7e]/g, "");
  if (mot.length < 3) return [];
  const trouve = ({ login, nom }) => login.includes(mot) || nom.toLowerCase().split(" ").some((partie) => partie.startsWith(mot));
  return monde.ANNUAIRE.filter(trouve).slice(0, 5).map(({ login, photo }) => ({ login, cdn_uri: photo ? "https://cdn.intra.42.fr/faux/photo.svg" : null }));
}

// Une ligne par adresse : [hôte, chemin, réponse]. La première qui convient gagne.
function adresses(reglages) {
  const { MOI, AUTRE } = monde;
  const personne = (login) => [...monde.PERSONNES, ...monde.ANNUAIRE].find((p) => p.login === login) ?? { ...AUTRE, login, nom: login };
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
    ["profile", /^\/searches\/search\.json$/, (_, url) => json(chercher(url.searchParams.get("query") ?? ""))],
    ["cdn", /^\/faux\/photo\.svg$/, () => image('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path fill="#7a8fa6" d="M0 0h10v10H0z"/><circle cx="5" cy="4" r="2" fill="#fff"/><path fill="#fff" d="M1 10a4 4 0 018 0z"/></svg>')],
    ["profile", /^\/(events|exams)\/\d+$/, () => html(pages.evenement())],
    ["profile", /^\/blocs\/\d+\/coalitions$/, () => html(blocs.coalitions())],
    ["profile", /^\/blocs\/\d+\/coalitions\/([\w-]+)$/, ([, nom]) => html(blocs.coalition(nom, reglages))],
    ["profile", /^\/blocs\/\d+\/coalitions\/([\w-]+)\/scores$/, ([, nom], url) => html(blocs.scores(nom, url.searchParams))],
    ["profile", /^\/blocs\/\d+\/scores$/, () => html(blocs.comparaison())],
    ["profile", /^\/blocs\/\d+\/stats$/, () => json(blocs.historique())],
    ["cdn", /^\/coalition\/cover\//, () => image(blocs.FOND)],
    ["profile", /^\/slots$/, () => html(pages.creneaux())],
    ["projects", /^\/scale_teams\/1\/feedbacks\/new$/, () => html(pages.feedback())],
    ["profile-v3", /^\/users\//, () => html(pages.v3({ pace: "", arrivee: reglages.arrivee }))],
    ["profile-v3", /^\//, () => html(pages.v3())],
    ["translate", /^\/users\/([\w-]+)\/locations_stats\.json$/, ([, login]) => json(monde.presences(login))],
    ["meta", /^\/clusters$/, () => html(pages.clusters())],
    ["meta", /^\/clusters\.json$/, () => json(reglages.place ? [...monde.CONNECTES, { login: MOI.login, host: reglages.place, begin_at: monde.ilYa(84), end_at: null, campus_id: Number(monde.CAMPUS) }] : monde.CONNECTES)],
    ["cdn", /^\/faux\/(z\d)\.svg$/, ([, etage]) => image(pages.plan(etage))],
    ["projects", /^\/$/, () => html(pages.accueilProjets())],
    ["projects", /^\/projects\/list$/, () => html(pages.listeOrigine())],
    ["projects", /^\/projects\/graph$/, (_, url) => html(pages.graphe(reglages.cursus ?? "42next", url.searchParams.get("login") ?? ""))],
    ["projects", /^\/project_data\.json$/, (_, url) => json(url.searchParams.get("cursus_id") === "9" ? monde.COULOIR : url.searchParams.has("login") ? monde.projetsAutre() : monde.projets())],
    ["projects", /^\/projects\/[\w-]+\/stats\.json$/, () => json(monde.STATS)],
    ["projects", /^\/projects\/([\w-]+)$/, ([, projet]) => html(pages.projet(monde.EQUIPES[projet]))],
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
    etoiles: [], // demandes au service des étoiles : [chemin, avec quelque chose qui dit qui demande]
    reglages,
    // intra.repondre("/skills", { status: 500 }) : vaut jusqu'à la fin du test.
    repondre(morceau, reponse) { autres.unshift([morceau, reponse]); },
    casser(morceau) { intra.repondre(morceau, { contentType: "application/json", body: "<!doctype html>panne" }); },
    combien: (morceau) => intra.demandes.filter((demande) => demande.includes(morceau)).length,
    remettre() {
      autres = [];
      for (const cle of Object.keys(reglages)) delete reglages[cle];
      for (const liste of [intra.demandes, intra.inconnues, intra.envois, intra.etoiles]) liste.length = 0;
    },
    // Le service public des étoiles. reglages.etoiles : { « numéro » : nombre }, ou « panne ». Sans rien : une personne qu'il ne connaît pas.
    async donnerEtoiles(route) {
      const demande = route.request();
      const { cookie, referer, authorization } = await demande.allHeaders();
      intra.etoiles.push([new URL(demande.url()).pathname, Boolean(cookie || referer || authorization)]);
      if (reglages.etoiles === "panne") return route.fulfill({ status: 500, body: "panne" });
      const data = Object.entries(reglages.etoiles ?? {}).map(([id, best]) => [id, { all: [best], best, current: best }]);
      const corps = json({ data: data.length ? Object.fromEntries(data) : [], message: "", type: "success" });
      return route.fulfill({ ...corps, headers: { "access-control-allow-origin": demande.headers().origin ?? "" } });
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
