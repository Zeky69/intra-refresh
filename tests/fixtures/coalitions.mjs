// Les quatre pages de coalition du faux intra : même structure que les vraies (relevée le 27/12/2026), coalitions et personnes inventées.
import { AUTRE, MOI, francaise, jour, longue } from "./monde.mjs";
import { coque } from "./pages.mjs";

const PHOTO = "https://cdn.intra.42.fr/faux/photo.svg";
// L'image que 42 donne à toute coalition qui n'a pas la sienne : son nom est le même partout.
const IMAGE = (n) => `https://cdn.intra.42.fr/coalition/cover/${n}/background_login-a4e0666f73c02f025f590b474b394fd86e1cae20e95261a6e4862c2d0faa1b04.jpg`;
const trace = (d) => `<path fill="#000000" opacity="0.000000" stroke="none" d="M0 0H1243V1243H0Z"></path><path fill="none" stroke="#FEFEFE" stroke-width="42" d="${d}"></path>`;
// Un paysage à facettes, sombre comme le vrai.
const facettes = Array.from({ length: 60 }, (_, i) => { const [x, y] = [(i % 15) * 100, Math.floor(i / 15) * 90]; const bas = (i * 37) % 60; return `<path fill="hsl(${190 + (i * 53) % 70} ${30 + (i * 17) % 25}% ${17 + (i * 29) % 22}%)" d="M${x - bas} ${y}L${x + 130} ${y - 20}L${x + 60 + bas} ${y + 130}Z"/>`; }).join("");
export const FOND = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 340" preserveAspectRatio="xMidYMid slice"><path fill="#2a3350" d="M0 0h1400v340H0z"/>${facettes}</svg>`;
export const COALITIONS = [
  { id: 334, slug: "les-lanternes", nom: "Les Lanternes", couleur: "#FFA91F", score: 459385, bonus: "4.2% bonus experience", chef: "abruine", tete: "pgalet", donnes: 11000, icone: trace("M620 220 940 620 620 1020 300 620ZM620 420V820") },
  { id: 335, slug: "les-boussoles", nom: "Les Boussoles", couleur: "#20A39E", score: 433232, bonus: "", chef: "vtalus", tete: MOI.login, donnes: 23760, icone: trace("M620 260 960 460V800L620 1000 280 800V460ZM620 440 800 540V720L620 820 440 720V540Z") },
  { id: 333, slug: "les-voiles", nom: "Les Voiles", couleur: "#EF5B5B", score: 348170, bonus: "", chef: "sfougere", tete: AUTRE.login, donnes: 4750, icone: trace("M600 240V900M600 260 320 860H600M660 360 940 860H660M260 960H980") },
];
export const FIN = jour(300);

const drapeau = (c, plus = "", style = "") => `<div class="coalition-flag ${plus}"><svg xmlns="http://www.w3.org/2000/svg" id="banner" x="0px" y="0px" viewBox="0 0 68 104" style="enable-background:new 0 0 68 104; fill: #c6c6c6;fill: ${c.couleur}" class="coalition-flag--flag"><g id="banner-content"><polygon points="0,0 0,80.5 34.3,104 68,80.5 68,0"></polygon></g></svg>
  <svg xmlns="http://www.w3.org/2000/svg" id="Layer_1" x="0px" y="0px" width="100%" viewBox="0 0 1243 1243" class="coalition-flag--icon" style="${style}fill: #fff">${c.icone}</svg></div>`;

// ---------- /blocs/66/coalitions ----------
function ligne(c) {
  const teinte = `style="color: ${c.couleur} !important;"`;
  const qui = (titre, login) => `<div class="col-xs-6 col-sm-4 text-uppercase pt-4" ${teinte}><h4 ${teinte}>${titre}</h4><a class="no-color" href="/users/${login}"><div class="bg-image-item m-auto rounded" data-tooltip-login="${login}" data-tooltip-url="https://profile.intra.42.fr" style="width: 80px; height: 80px; background-image: url(${PHOTO})"></div><h4 class="text-capitalize font-weight-bold" ${teinte}> ${login} </h4></a></div>`;
  return `<div class="row m-0 coalitions-index-banner p-0"><div class="col-sm-12 p-0 m-0">
    <a class="opacity-hover" href="/blocs/66/coalitions/${c.slug}"><div class="col-sm-6 p-0 m-0 coalition-index-bg" style="background-image: url(${IMAGE(c.id)})">
      <div class="col-sm-3 col-xs-6"><div class="col-sm-12 d-flex align-items-center flex-direction-column">${drapeau(c, "coalition-flag-small", "position: initial; ")}</div><h4 class="text-center font-weight-bold" ${teinte}> ${c.nom} </h4></div>
      <div class="col-sm-9 col-xs-6 text-uppercase pt-4"><h4 class="color-white"> Score <small class="text-white pl-2"> ${c.bonus} </small></h4><h2 class="color-white"><span class="icon-trophy"></span><b ${teinte}> ${c.score} </b></h2></div></div></a>
    <div class="col-sm-6 text-center">${qui("Master", c.chef)}${qui("Top scorer", c.tete)}<div class="col-xs-12 col-sm-4 text-uppercase pt-4" ${teinte}><h4 ${teinte}>Manual points given</h4><h2 class="text-capitalize font-weight-bold" ${teinte}> ${c.donnes} </h2></div></div></div></div>`;
}
export const coalitions = () => coque(`<div class="main-top-menu"></div><div class="row"><div class="col-sm-12 text-center mt-4"><span class="title-bar"></span><h3 class="big-title"> END <span data-long-date="${longue(FIN)}" data-title="${francaise(FIN)}" data-toggle="tooltip"></span></h3></div></div>
  ${COALITIONS.map(ligne).join("")}`, { titre: "Intra Profile Coalitions" });

// ---------- Le tableau des points, sur deux pages ----------
const RAISONS = ["You validated a project. Congratulations!", "You evaluated someone. Well done!", "ft_wheel is merciful with", "You earned some Altarian dollars."];
const LOGINS = ["pgalet", MOI.login, "sfougere", "vtalus", "abruine"];
// Du plus récent au plus ancien, six par jour. Une ligne sur cinq retire des points : le site cache alors la personne.
export const POINTS = Array.from({ length: 60 }, (_, i) => {
  const quand = jour(-1 - Math.floor(i / 6));
  quand.setHours(18 - (i % 6) * 2, 7 + i % 50, 12);
  const retire = i % 5 === 0;
  return { quand, login: retire ? "" : LOGINS[i % LOGINS.length], raison: retire ? "ft_wheel is mercif... i mean, it could be worse," : RAISONS[i % RAISONS.length], points: retire ? -250 : [3664, 408, 1000, 1][i % 4] };
});
const rang = (c, p, date) => `<tr class="${p.points < 0 ? "substraction" : "addition"}"><td class="text-left"><span data-long-date="${longue(p.quand)}" data-placement="top" data-toggle="tooltip" title="${longue(p.quand).slice(0, 16)} UTC:+0000"> ${date} </span></td>
  <td class="text-left">${p.login ? `<a style="color: ${c.couleur};" data-tooltip-login="${p.login}" href="/users/${p.login}">${p.login}</a>` : '<i class="icon-hide margin-left-10" data-title="Users responsible for negative scores are hidden." data-toggle="tooltip"></i>'}</td>
  <td class="text-left"><span class="quote margin-left-10">${p.raison}</span></td><td class="text-right futura-bold colored"> ${p.points} </td><td class="text-left futura-bold colored"><span class="icon iconf-arrow-40 margin-left-10"></span></td><td class="text-left"></td></tr>`;
const tableau = (c, points, date) => `<div class="col-sm-12 col-xs-12 px-0" id="coalition-scores"><table class="table-responsive table table-striped"><thead><tr><th class="uppercase">Date</th><th class="uppercase">User</th><th class="uppercase">Reason</th><th class="uppercase text-center" colspan="2">Score</th><th class="uppercase text-center" colspan="2"></th></tr></thead><tbody>
  ${points.map((p) => rang(c, p, date(p))).join("\n")}</tbody></table></div>`;

// ---------- /blocs/66/coalitions/335 ----------
export const SEMAINE = [["Mina Lunaire", MOI.login, 12822], ["Paul Galet", "pgalet", 3664], ["Sacha Fougere", "sfougere", 2826], ["Victor Talus", "vtalus", 2147], ["Agathe Bruine", "abruine", 1732]];
export const TOURNOI = [["Paul Galet", "pgalet", 45286], ["Agathe Bruine", "abruine", 44710], ["Sacha Fougere", "sfougere", 44259], ["Victor Talus", "vtalus", 43846], ["Jean-Barnabé de la Falaise-Montclair", "yfalaise", 33629]];
export function coalition(adresse, { sansSemaine = false } = {}) {
  const c = COALITIONS.find(({ slug, id }) => adresse === slug || adresse === String(id)) ?? COALITIONS[1];
  const mienne = c.id === 335;
  const texte = (t) => `<span class="coalition-span" style="color: ${c.couleur}"> ${t} </span>`;
  const info = (titre, contenu) => `<div class="_"><h4 class="title-surline uppercase futura-bold margin-top-40 margin-bottom-20">${titre}</h4>${contenu}</div>`;
  const gens = (titre, liste) => `<div class="col-sm-6 col-xs-12 px-0"><h4 class="title-surline uppercase futura-bold margin-top-25">${titre}</h4>${liste.map(([nom, login, points]) => `
    <div class="flex flex-row align-items-center" id="coalition-top-user"><div class="bg-image-item margin-right-25 rounded user-image" style="background-image: url(${PHOTO})"></div><div id="coalition-top-body"><a style="color: ${c.couleur}" data-tooltip-login="${login}" href="/users/${login}">${nom}</a><span>${login}</span><div class="pull-right futura-bold">${texte(points)}</div></div></div>`).join("")}</div>`;
  return coque(`<div class="main-top-menu"></div><div class="container-fluid padding-left-0 padding-right-0" id="coalition-page"><div class="flex flex-column">
    <div id="coalition-cover" style="background-image: url(${IMAGE(c.id)})"><div id="coalition-flag-name">${drapeau(c)}<h3 class="uppercase futura-bold text-center">${texte(c.nom)}</h3><a href="/blocs/66/coalitions"><button class="btn btn-primary no-color" style="background-color: ${c.couleur}; border: none">All coalitions</button></a></div></div>
    <div class="clearfix"></div><div class="flex flex-row justify-content-around col-md-offset-3 margin-bottom-40" id="global-infos">
      ${info("Score", `<div class="flex align-items-center" id="coalition-global-data"><span class="icon icon-trophy margin-right-15"></span>${texte(c.score)}</div>`)}
      ${info("Master", `<div class="flex align-items-center" id="coalition-global-data"><div class="bg-image-item rounded user-image" style="background-image: url(${PHOTO})"></div><a style="color: ${c.couleur}" data-tooltip-login="${c.chef}" href="/users/${c.chef}">${c.chef}</a></div>`)}
      ${mienne ? info("My rank", `<div id="coalition-global-data">${texte("#9")}</div>`) : ""}</div></div><hr class="coalition-hr">
    <div class="container-fluid">${gens("Top contributor of the week", sansSemaine ? [] : SEMAINE)}${gens("Top contributor of the tournament", TOURNOI)}</div>
    <div class="container-fluid mt-4"><h4 class="title-surline uppercase futura-bold margin-top-25"> Last Scores </h4>${tableau(c, POINTS.slice(0, 10), () => "2 days ago")}</div>
    <div class="text-center mb-5"><a class="font-weight-bold" style="color: ${c.couleur}" href="/blocs/66/coalitions/${c.slug}/scores">All scores</a> / <a class="font-weight-bold" style="color: ${c.couleur}; border: none;" href="/blocs/66/scores">Compare </a></div></div>`, { titre: `Intra Profile ${c.nom}` });
}

// ---------- /blocs/66/coalitions/les-boussoles/scores ----------
const PAGE = 25;
export function scores(adresse, demande) {
  const c = COALITIONS.find(({ slug, id }) => adresse === slug || adresse === String(id)) ?? COALITIONS[1];
  const [cherche, page] = [demande.get("search") ?? "", Number(demande.get("page") ?? 1)];
  const trouves = POINTS.filter(({ login, raison }) => `${login} ${raison}`.includes(cherche));
  const debut = (page - 1) * PAGE;
  const montres = trouves.slice(debut, debut + PAGE);
  const vers = (n, sens, nom) => `<a rel="${sens}" href="/blocs/66/coalitions/${c.slug}/scores?page=${n}${cherche ? `&amp;search=${encodeURIComponent(cherche)}` : ""}">${nom}</a>`;
  const compte = montres.length ? `Displaying entries <b>${debut + 1}&nbsp;-&nbsp;${debut + montres.length}</b> of <b>${trouves.length}</b> in total` : "No entries found";
  return coque(`<div class="main-top-menu"></div>${drapeau(c, "m-auto coalition-flag-small d-flex justify-content-center", "position: initial; ")}
  <div class="container-item"><h3 class="text-center font-weight-bold mb-4 pb-4"> Scores for <span style="color: ${c.couleur};"><a class="no-color" href="/blocs/66/coalitions/${c.slug}">${c.nom}</a></span></h3>
    <div class="container mb-4"><h4 class="title-surline uppercase pt-2 mr-0"> From <b>${francaise(jour(-26))}</b> To <b>${francaise(FIN)}</b></h4></div>
    <div class="container"><div class="row mb-4"><form class="company-form" method="get"><div class="col-xs-10"><input type="search" name="search" id="search" ${cherche ? `value="${cherche}"` : ""} placeholder="Reason or user" class="string optional form-input form-control"></div><div class="col-xs-2"><input type="submit" name="commit" value="Search" class="btn btn-primary text-center full-width" data-disable-with="Search"></div></form></div></div>
    <div class="container mt-4">${tableau(c, montres, (p) => francaise(p.quand))}</div>
    <div class="text-center">${page > 1 ? vers(page - 1, "previous", "Previous") : ""}<span> – ${compte} – </span>${debut + PAGE < trouves.length ? vers(page + 1, "next", "Next") : ""}</div></div>`, { titre: "Intra Profile Scores" });
}

// ---------- /blocs/66/scores ----------
// Le site y dessine lui-même son graphique, avec les chiffres de /blocs/66/stats.
export const comparaison = () => coque(`<div class="main-top-menu"></div><div class="d-flex justify-content-center">${[COALITIONS[2], COALITIONS[1], COALITIONS[0]].map((c) => drapeau(c, "m-auto coalition-flag-small d-flex justify-content-center", "position: initial; ")).join("")}</div>
  <div class="container-item row"><h3 class="text-center font-weight-bold mb-4 pb-4"> SCORE HISTORICS </h3><div data-url="/blocs/66/stats" id="bloc-graph"><svg width="600" height="300"><rect width="600" height="300" fill="#fff"/></svg></div></div>`, { titre: "Intra Profile Scores" });
// 26 jours, une valeur par heure.
export const historique = () => COALITIONS.map((c, n) => {
  const debut = jour(-26).getTime();
  const heures = 26 * 24;
  return { name: c.nom, color: c.couleur, data: Array.from({ length: heures + 1 }, (_, h) => {
    const part = h / heures;
    return [debut + h * 36e5, Math.round(c.score * Math.min(1, part ** (.7 + n * .15) + (part < 1 && part > 0 ? Math.sin(Math.floor(h / 20) * (n + 2)) * .02 : 0)))].map((v) => Math.max(0, v));
  }) };
});
