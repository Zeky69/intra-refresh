// Pages du faux intra : seulement les blocs, classes et attributs que l'extension lit ou redessine, avec des personnes inventées.
import { ARRIVEE, AUTRE, CAMPUS, ECHEANCE, MOI, francaise, ilYa, jour, longue } from "./monde.mjs";

const lien = (adresse, icone, nom) => `<li><a class="inactive" href="${adresse}"><span class="${icone}"></span><span class="visible-overlay">${nom}</span></a></li>`;

export function coque(contenu, { titre = "Faux intra", script = "" } = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titre}</title><link rel="stylesheet" href="/faux/site.css"></head><body>
<div class="main-navbar">
  <div class="main-navbar-left"><div class="main-navbar-logo"><a href="/">42</a></div>
    <form class="main-navbar-search hidden-xs"><span class="twitter-typeahead"><input class="search-input tt-input" placeholder="search..."></span></form></div>
  <div class="main-navbar-user-nav">
    <div class="user-actions hidden-xs"><a class="user-action" data-notification-drop href="#"><span class="fa-bell"></span><span class="user-action-count" data-counter-count="2">2</span></a></div>
    <span class="dropdown"><a href="#"><span>${MOI.login}</span><div class="user-profile-picture"></div></a><ul class="dropdown-menu"><li><a href="/users/${MOI.login}">View my profile</a></li></ul></span>
  </div>
</div>
${notifications()}
<div class="page"><div class="page-sidebar"><ul class="main-left-navbar">
  ${lien("https://profile.intra.42.fr", "icon-user-2", "Profile")}${lien("https://projects.intra.42.fr", "icon-network-2-1", "Projects")}
  ${lien("https://meta.intra.42.fr", "icon-compass-2", "Meta")}${lien("https://shop.intra.42.fr", "icon-shopping-1", "Shop")}
</ul></div><div class="page-content page-content-fluid"><div class="row">${contenu}</div>
<footer class="legal-mentions"><a class="text-muted">Legal notices</a></footer></div></div>${script}</body></html>`;
}

// ---------- Notifications ----------
export const SOIREE = { id: 501, nom: "Lighthouse evening", lieu: "Quay hall" };
function notifications() {
  const une = (titre, texte, adresse, minutes) => `<li class="menu-drop-item unread"><a href="${adresse}"><div class="menu-drop-content"><div class="menu-drop-title">${titre}</div><div class="menu-drop-text">${texte}</div><span class="menu-drop-created" data-short-date="${ilYa(minutes)}">ago</span></div></a></li>`;
  return `<div class="notifications-container hidden-xs"><header class="notifications--header"><span>notifications</span></header><ul class="menu-drop-list">
    ${une("New event", `Event ${SOIREE.nom} is now available on your campus.`, `https://profile.intra.42.fr/events/${SOIREE.id}`, 180)}
    ${une("New project", 'Project "Glass Kite" is now available and visible for you.', "https://projects.intra.42.fr/projects/fx-glass-kite", 3000)}
  </ul></div>`;
}
export const evenement = () => {
  const debut = jour(3);
  debut.setHours(18, 30);
  return coque(`<aside class="details"><span data-long-date="${longue(debut)}">soon</span><span class="event-date"><span>for</span> <span>2 hours</span></span><span class="event-location"><span>${SOIREE.lieu}</span></span></aside><div class="head"><h4>${SOIREE.nom}</h4></div>`);
};

// ---------- Accueil et profils ----------
const teinte = (qui, texte) => `<span class="coalition-span" style="color: ${qui.couleur}">${texte}</span>`;
const nombre = (qui, nom, valeur) => `<div class="user-inline-stat">${teinte(qui, nom)}<span>${valeur}</span></div>`;

// Chez soi, avec un titre gagné : un menu. Comme sur le site, un clic change le login affiché ; l'adresse demandée est notée, jamais ouverte.
const choixTitre = (qui, titres) => `<div class="btn-group" id="title-selector"><button class="btn dropdown-toggle"><span class="login" data-login="${qui.login}">${titres[0]}</span></button>
  <ul class="dropdown-menu">${titres.map((nom, i) => `<li class="${i ? "" : "active"}"><a href="/titles_users/${i}">${nom}</a></li>`).join("")}</ul></div>
  <script>document.querySelector("#title-selector ul").onclick = (e) => { e.preventDefault(); document.documentElement.dataset.titre = e.target.getAttribute("href"); document.querySelector(".login").textContent = e.target.textContent; };</script>`;
const titre = (qui, titres) => `<h2 class="profile-name"><span class="coalition-name"><a href="/blocs/66/coalitions/335">${teinte(qui, qui.coalition)}</a>
  <span id="coalition-score"><span class="value">120</span></span><span id="coalition-rank"><span class="value">7</span></span></span>
  <span class="name">${qui.nom}</span>${titres ? choixTitre(qui, titres) : `<span class="login" data-login="${qui.login}">${qui.login}</span>`}
  <div class="pull-right button-actions"><a href="#"><span class="iconf-globe"></span></a></div></h2>`;
const chiffres = (qui) => `<div class="user-infos-sub">${nombre(qui, "Wallet", "88 ₳")}${nombre(qui, "Evaluation points", "4")}
  <div class="user-inline-stat">${teinte(qui, "Cursus")}<span class="user-cursus"><select class="cursus-user-select"><option>C Piscine</option><option selected>42cursus</option></select></span></div>
  ${nombre(qui, "Grade", "Cadet")}</div>`;
const objectif = (qui, sorte, nom, date) => `<div class="${sorte}"><div class="title">${teinte(qui, nom)}</div><div class="container-end-goal"><div class="end-goal">${date}</div></div></div>`;
const etat = (qui, { place = "", niveau = "level 6 - 40%", dernierPace = false } = {}) => `<div class="user-data">
  <div class="user-header-box location"><div class="user-poste-status"><span class="icon-circle"></span> ${place ? "Available" : "Unavailable"}</div><div class="user-poste-infos">${place || "-"}</div></div>
  <div id="goals-container" class="user-header-box"><div class="tab-content"><div id="milestones-tab" class="tab-pane active">
    ${objectif(qui, "milestone", dernierPace ? "Milestone Ultimate Deadline" : "Milestone Deadline", francaise(jour(ECHEANCE)))}${objectif(qui, "eta", "Common Core ETA", dernierPace ? `${ECHEANCE} days left until blackhole absorption` : francaise(jour(ARRIVEE)))}</div></div></div></div>
  <div class="user-progress"><a class="progress-container" href="https://profile.intra.42.fr/users/${qui.login}/experiences/cursus_id/21"><div class="progress"><div class="progress-bar" style="width:40%;background-color:${qui.couleur}"></div><div class="on-progress">${niveau}</div></div></a></div>`;

const bloc = (colonne, nom, contenu, plus = "") => `<div class="${colonne} fixed-height"><div class="container-inner-item boxed"><h4 class="profile-title">${nom} ${plus}</h4>${contenu}</div></div>`;
const calendrier = (login) => `<div id="user-locations" data-url="https://translate.intra.42.fr/users/${login}/locations_stats"><svg width="200" height="80"><rect width="200" height="80"/></svg></div>`;
const radar = '<div id="skill-chart"><svg width="200" height="80"><circle cx="100" cy="40" r="30"/></svg></div>';
const enCours = (login) => `<div class="overflowable-item"><a class="project-item block-item" data-cursus="42cursus" href="https://projects.intra.42.fr/42next-push_swap/${login}">Pebble Sort <div class="status"><span class="marked-title"></span></div></a></div>`;

function agenda() {
  const le = jour(5);
  const item = (id, genre, nom, sous) => `<div class="event-item" data-event-kind="${genre}"><div class="event-left"><div class="date-day">${le.getDate()}</div><div class="date-month">${le.toLocaleDateString("en-US", { month: "long" })}</div></div>
    <div class="event-main"><div class="event-top"><b class="event-name">${nom}</b> <span class="event-subname">${sous}</span></div>
    <div class="event-bottom"><div class="event-time"><span>2:00 PM</span></div><div class="event-date"><span>2 hours</span></div><div class="event-location"><span>Quay hall</span></div></div>
    <div class="event-metadata"><a class="event-button" data-url="/events/${id}" href="#">See more</a><div class="event-button copy"><div class="icon-link"></div></div></div></div></div>`;
  return `<div class="overflowable-item"><div id="events-list" class="event-list">${item(SOIREE.id, "event", "Event", "Lighthouse...")}${item(502, "event", "Event", "Map drawing")}</div></div>${fenetreEvenement()}`;
}
// La fenêtre que le site ouvre au clic : son titre en couleur, les détails, le texte, l'inscription. Ses noms de classes viennent du CSS public du site.
function fenetreEvenement() {
  return `<div class="modal fade event-modal" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
    <div class="modal-header"><div class="head" data-event-category="meet"><span class="kind">Event</span><h4>${SOIREE.nom}</h4></div>
      <aside class="details" data-event-category="meet"><div class="event-modal-details"><div><span class="icon-calendar-1"></span> <span>In 3 days at 18:30</span></div><div class="event-date"><span class="icon-clock"></span> <span>for</span> <span>2 hours</span></div><div class="event-location"><span class="icon-location"></span> <span>${SOIREE.lieu}</span></div></div></aside></div>
    <div class="modal-body"><p>Come and see how the great lamp works, from the first spark to the last turn of the lens.</p><p>Bring a warm coat: <a href="#">the upper gallery</a> is open to the wind.</p><ul><li>18:30, welcome</li><li>19:00, climbing the tower</li></ul></div>
    <div class="modal-footer"><span>12 / 40 subscribed</span> <a class="btn btn-primary" href="#">Subscribe</a></div></div></div></div>
  <script>for (const lien of document.querySelectorAll("a.event-button")) lien.onclick = (e) => {
    e.preventDefault();
    const fenetre = document.querySelector(".event-modal"), voile = document.createElement("div");
    voile.className = "modal-backdrop fade in"; document.body.append(fenetre, voile); document.body.classList.add("modal-open");
    fenetre.style.display = "block"; fenetre.classList.add("in");
    fenetre.onclick = (clic) => { if (clic.target === fenetre) { fenetre.style.display = "none"; fenetre.classList.remove("in"); voile.remove(); } };
  };</script>`;
}
const evaluation = ({ retard = 0 } = {}) => {
  const ligne = (phrase, dans, action = "") => `<div class="project-item reminder" data-scale-team="1"><div class="project-item-text">\n${phrase}\n</div><div class="project-item-actions">${action}<div class="time"><span class="icon-clock-3"></span><span data-long-date="${longue(new Date(Date.now() + dans * 6e4))}" data-toggle="tooltip">soon</span></div></div></div>`;
  const personne = (login, avant = "") => `<a data-user-link="${login}" data-tooltip-login="${login}" data-tooltip-url="https://profile.intra.42.fr" href="https://profile.intra.42.fr/users/${login}">${avant}${login}</a>`;
  // Une évaluation commencée : la croix du site, et sa fenêtre rangée juste avant la ligne.
  const commencee = retard && `<div class="modal modal-centered" id="missingModalContainer_2" role="dialog" style="display: none"><div class="modal-body">You're about to set the user as missing.</div></div>${ligne(`You will be evaluated by \n${personne("pgalet", "Mastermind ")}\n on Glass Harbor`, -retard, '<a class="missing-user" data-toggle="modal" data-target="#missingModalContainer_2" title="pgalet is missing ?" href="#"><span class="iconf-delete-2-1"></span></a>')}`;
  return `<div class="overflowable-item"><div class="collapse in" id="collapseEvaluations">${commencee || ""}${ligne("You will be evaluated\n on Pebble Sort", 40.5)}${ligne(`You will evaluate ${personne("pgalet")}\n on Paper Boat`, 60 * 72, '<a href="#">Cancel</a>')}</div></div>`;
};
const succes = '<div class="achievement-item"><div class="achievement-item--content"><h1>Early gull</h1><p>Arrived before sunrise.</p></div><div class="achievement-item--image"></div></div>';

export function accueil(reglages = {}) {
  const trois = "col-lg-4 col-md-6 col-xs-12";
  return coque(`<div class="container-item profile-item full-width"><div class="container-inner-item profile-item-top profile-banner home-banner">
    <div class="user-column"><div class="user-infos">${titre(MOI, reglages.titres)}</div><div class="profile-infos profile-right-box">${chiffres(MOI)}</div><div class="profile-left-box">${etat(MOI, reglages)}</div></div></div></div>
  <div class="container-fullsize full-width fixed-height"><div class="row">
    ${bloc(trois, "Agenda", agenda())}${bloc(trois, "Evaluations", evaluation(reglages))}${bloc(trois, "Logtime", calendrier(MOI.login))}
    ${bloc(trois, "Expertises", '<div class="overflowable-item"><h3 class="note-title">No expertise yet</h3></div>')}${bloc(trois, "Projects", enCours(MOI.login))}
    ${bloc(trois, "Skills", radar)}${bloc(trois, "Last achievements", succes)}
  </div></div>`);
}

// La page d'un projet déjà rendu, avec ses équipes, et la liste des corrections d'une équipe : trois, dont « etoiles » remarquables.
export const essais = (equipes) => coque(equipes.map((id) => `<div class="team-item list-group-item"><a class="team-header" href="#team-${id}"><span class="team-name">${MOI.login}'s group</span></a><div class="collapse in team-content" id="team-${id}"></div></div>`).join(""));
export const corrections = (etoiles) => coque(`<div id="scales-list-container"><ul>${[0, 1, 2].map((n) => `<li class="table-item scaleteam-list-item"><div class="header"><b>abruine</b> corrected <b>${MOI.login}'s group</b> <code class="rating pull-right" data-positive>${n < etoiles ? "outstanding_project" : "ok"}</code></div><div class="final-mark"><div class="rating" data-positive>100 %</div><div class="comment">outstanding_project</div></div></li>`).join("")}</ul></div>`);

const note = (n, nom, adresse, valeur) => `<div class="project-item block-item main-project-item" data-cursus="42cursus"><span class="marked-title"><a href="https://projects.intra.42.fr/projects/${adresse}/projects_users/${n}">${nom}</a></span> <span class="project-item-lighteable">2 months ago</span><div class="pull-right ${valeur >= 80 ? "icon-check-1 text-success" : "icon-cross-1 text-danger"}">${valeur}</div></div>`;
export function profil(qui = AUTRE, reglages = {}) {
  const deux = "col-lg-6 col-md-12";
  return coque(`<div class="container-item full-width profile-item profile-on-users"><div class="container-inner-item profile-item-top profile-banner">
    <div class="profile-left-box"><div class="bg-image-item profile-image user-image"></div><div class="user-primary"><div class="user-infos">${titre(qui, qui === MOI && reglages.titres)}${chiffres(qui)}${etat(qui, reglages)}</div></div></div>
    <div class="profile-right-box profile-infos"><div class="profile-infos-bottom"><div class="profile-infos-item"><span class="icon-envelope-o"></span> <a href="#">${qui.login}@exemple.invalid</a></div><div class="profile-infos-item"><span class="icon-location"></span> ${qui.campus}</div></div></div></div></div>
  <div class="container-fullsize full-width fixed-height">
    <div class="${deux} fixed-height"><div class="container-inner-item boxed"><div class="tab-content"><div id="locations" class="tab-pane active">${calendrier(qui.login)}</div></div></div></div>
    <div class="${deux} fixed-height"><div class="container-inner-item boxed"><ul class="nav nav-pills profile-menu"><li class="active"><a class="profile-title">Marks</a></li></ul>
      <div class="tab-content"><div id="marks" class="tab-pane active"><div class="overflowable-item">${note(1, "Paper Boat", "42cursus-libft", 112)}${note(2, "River Reader", "42cursus-get_next_line", 100)}${note(3, "Copper Orchard", "fx-copper-orchard", 30)}</div></div></div></div></div>
    ${bloc(deux, "Projects", enCours(qui.login))}${bloc(deux, "Skills", radar)}
  </div>`);
}

// La V3, telle que la lit v3.js : des libellés, des largeurs et un repère.
// Le pace n'y est que pour soi. arrivee : jours avant la fin du tronc commun.
export const ETAPES = 5;
export function v3({ pace = "18", arrivee = ARRIVEE } = {}) {
  const etapes = ["✓ M.0", "✓ M.1", "Milestone 2", "M.3", "M.4"].map((nom) => `<div data-state="closed" style="width: 20%">${nom}</div>`).join("");
  const mois = Array.from({ length: 10 }, (_, i) => `<div style="width: 10%">${jour(-90 + i * 30).toLocaleDateString("en-US", { month: "short" })}</div>`).join("");
  return `<!doctype html><meta charset="utf-8"><body><div><div><span>Common Core ETA:</span><span>${francaise(jour(arrivee))}</span></div><div>${mois}</div><div>${etapes}</div><div style="padding-left: 45%"></div></div>
    ${pace ? `<div><span>Pace</span><span>${pace}</span></div>` : ""}<div><p>Elapsed time</p><svg><text>30 days</text><text>54 days</text></svg></div></body>`;
}

// ---------- Clusters ----------
export const clusters = () => coque(`<div class="container-item" id="cluster-map" data-campus-id="${CAMPUS}" data-profile-url="https://profile.intra.42.fr"><ul class="nav nav-pills"><li class="active"><a href="#etage-1">z1</a></li><li><a href="#etage-2">z2</a></li></ul>
  <div class="tab-content"><div class="tab-pane active" id="etage-1"><div class="map-container" data-floor="z1" data-image="https://cdn.intra.42.fr/faux/z1.svg"></div></div><div class="tab-pane" id="etage-2"><div class="map-container" data-floor="z2" data-image="https://cdn.intra.42.fr/faux/z2.svg"></div></div></div></div>`);
// Un étage : trois rangées de six places et un coin à part.
export const PLACES = 21;
export function plan(etage) {
  const place = (id, x, y) => `<rect id="${id}" x="${x}" y="${y}" width="16" height="20" fill="#ddd"/><image id="${id}" x="${x}" y="${y}" width="16" height="20"/>`;
  const rangees = [1, 2, 3].map((r) => `<g>${[1, 2, 3, 4, 5, 6].map((p) => place(`${etage}r${r}p${p}`, 40 + p * 20, r * 50)).join("")}<text x="20" y="${r * 50 + 12}" font-size="10">r${r}</text></g>`).join("");
  const coin = [1, 2, 3].map((p) => place(`${etage}_salon_p${p}`, 40 + p * 24, 260)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320">${rangees}<rect x="50" y="250" width="110" height="40" fill="none" stroke="#888"/><text x="50" y="244" font-size="10">Salon</text>${coin}</svg>`;
}

// ---------- Projets ----------
export const accueilProjets = () => coque('<div id="project-show" class="container-item"><h2>My projects</h2><ul><li><a class="simple-link" href="/42next-push_swap/mlunaire">Pebble Sort <small>Evaluation needed</small></a></li></ul></div>');
export const listeOrigine = () => coque('<div class="container-item"><h2>Original list</h2><ul><li><a href="/projects/42cursus-libft">Paper Boat</a></li></ul></div>');
// De quelqu'un d'autre, le site ajoute son login à l'adresse des données.
export const graphe = (cursus, login = "") => coque(`<div class="container-item"><div class="graph-wrap"><canvas class="graph-canvas" id="view" ${cursus ? `data-quest="${cursus}"` : ""} data-fetch-url="https://projects.intra.42.fr/project_data.json?cursus_id=%cursus_id&amp;campus_id=%campus_id${login && `&amp;login=${login}`}" width="600" height="400"></canvas>
  <select id="graph_cursus"><option value="21" selected="selected">42cursus</option><option value="9">C Piscine</option></select><input type="hidden" id="graph_campus" value="${CAMPUS}">
  <select id="graph_layer" class="graph-elem"><option value="">Please select a layer</option><option value="[7040,7041]">Outdoors</option></select>
  <input id="graph_search" class="graph-elem"><div id="graph_description"></div><div id="graph_help" class="graph-elem">Help</div><div class="graph-legend">Legend</div></div></div>`);
// equipe : [minimum, maximum], ou null pour un projet seul.
export const projet = (equipe = [2, 3]) => coque(`<div id="project-show"><h1 class="project-header"><a>Glass Kite</a></h1><div class="project-main">
  <div class="project-summary"><div class="project-summary-item">${equipe ? "Group" : "Solo"} – about 40 hours – 3200 XP</div>${equipe ? `<div class="project-summary-item"><span class="icon-contacts-2">Your team must contain between ${equipe[0]} and ${equipe[1]} students</span></div>` : ""}</div>
  <div class="project-description"><div class="project-desc-item"><p>Fold a kite made of glass and make it fly.</p></div><div class="project-desc-item"><div id="project-chart-origine"><svg width="100" height="60"><rect width="100" height="60"/></svg></div></div></div>
  <div class="skill-list">Knots<br>Cartography<br></div>
  <div id="projects_registrations_stats"><p>85 attempts by 70 distinct students</p><p>Finished 60 times</p><p>12 students currently working on it</p></div></div></div>`);

// ---------- Créneaux, feedback, boutique, e-learning ----------
export function creneaux() {
  const noms = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const evenementDe = (de, a, sorte, nom) => `<a class="fc-time-grid-event fc-event ${sorte}" style="inset:${de * 60}px 0 ${-a * 60}px"><div class="fc-content"><div class="fc-time"><span>${de}:00 - ${a}:00</span><span class="pull-right delete">X</span></div><div class="fc-title">${nom}</div></div></a>`;
  const cases = noms.map((_, i) => `<td><div class="fc-content-col" style="position:relative">${i === 1 ? evenementDe(9, 11, "", "Available") : i === 3 ? evenementDe(14, 16, "reserved", "Reserved") : ""}</div></td>`).join("");
  const heures = Array.from({ length: 48 }, (_, i) => `<tr class="${i % 2 ? "fc-minor" : ""}"><td class="fc-axis fc-time" style="width:45px">${i % 2 ? "" : `<span>${i / 2}:00</span>`}</td><td></td></tr>`).join("");
  return coque(`<div class="container-item"><div id="calendar" class="fc"><div class="fc-toolbar"><div class="fc-right"><button type="button" class="fc-button fc-state-disabled" disabled>today</button><button type="button" class="fc-next-button fc-button">next</button></div><div class="fc-center"><h2>This week</h2></div></div>
    <div class="fc-view-container"><div class="fc-view fc-agendaWeek-view"><table><thead class="fc-head"><tr><td><table><tr><th class="fc-axis" style="width:45px"></th>${noms.map((n) => `<th class="fc-day-header fc-${n}">${n}</th>`).join("")}</tr></table></td></tr></thead>
    <tbody class="fc-body"><tr><td><div class="fc-scroller" style="overflow:auto;height:600px"><div class="fc-time-grid" style="position:relative"><div class="fc-content-skeleton" style="position:absolute;inset:0 0 auto"><table><tr><td class="fc-axis" style="width:45px"></td>${cases}</tr></table></div><div class="fc-slats"><table>${heures}</table></div></div></div></td></tr></tbody></table></div></div></div></div>`);
}
export const QUESTIONS = ["Kind (Was this person kind?)", "Careful (Was the evaluation careful?)", "On time"];
export const feedback = () => coque(`<div class="container-item"><h2 class="main-title">Feedback for pgalet</h2><form id="feedback_form" action="/scale_teams/1/feedbacks" method="post">
  ${QUESTIONS.map((q, i) => `<div class="form-group range"><div><input type="range" name="note${i}" min="0" max="4" value="0"><span class="help-block">${q}</span></div></div>`).join("")}
  <textarea class="form-control" name="comment"></textarea><input type="submit" class="btn btn-primary" value="Submit"></form></div>`);
const article = (nom, texte, stock, bouton) => `<div class="col-lg-4"><div class="shop-item"><div class="shop-item--overlay"><div class="shop-item--description"><div class="shop-item--top-description">${texte}</div><div class="shop-item--bottom-description"><span>${stock}</span></div></div></div><div class="shop-item--image"></div><div class="shop-item--body"><span class="name">${nom}</span><div class="pull-right">${bouton}</div></div></div></div>`;
export const boutique = () => coque(`<div class="shop-sidebar"><div class="shop-wallet">88 ₳</div></div><div class="shop-list">
  ${article("Fog horn", "Heard from very far away.", "12 left", '<a class="btn btn-primary">30 ₳</a>')}${article("Spare lamp", "Burns all night.", "0 left", '<button class="btn btn-danger" disabled>75 ₳</button>')}</div>`);
export const cours = () => coque(`<div class="container-item"><h2 class="main-title">Videos</h2><div class="video-grid">
  ${["How to read a tide table without getting your feet wet", "Tying a bowline"].map((nom) => `<a class="video-item" href="#"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA="><div class="video-item-inner-footer"><span class="video-tag label">Sea</span></div><div class="video-item-footer"><div class="video-item-name">${nom}</div><div class="video-item-views">40 views</div></div></a>`).join("")}</div></div>`);
