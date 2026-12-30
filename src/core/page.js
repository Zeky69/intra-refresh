// Où est-on, et chez qui ? Lu dans l'adresse et dans la page du site.
(() => {
  const I42 = globalThis.I42;
  const { $, $$ } = I42.dom;
  const { parseDate } = I42.format;
  const CLUSTERS = "https://meta.intra.42.fr/clusters";

  const myLogin = () => $(".main-navbar-user-nav .dropdown > a > span, .App .dropdown > span")?.textContent.trim() ?? "";
  const loginInPath = () => location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1] ?? "";

  // Vrai seulement sur ta page d'accueil et ton propre profil.
  function onMyProfile() {
    if (!I42.onProfiles) return false;
    if (location.pathname === "/") return true;
    const me = myLogin();
    return Boolean(me) && location.pathname.replace(/\/$/, "") === `/users/${me}`;
  }

  // Dates de la bannière : « milestone » (la deadline) ou « eta » (fin du tronc commun).
  // Sur la v3, elles sont écrites à côté de leur nom : src/v3/tag.js pose les mêmes repères.
  const goalDate = (kind) => $(I42.onV3 ? `[data-i42-date="${kind}"]` : `#milestones-tab .${kind} .end-goal`)?.textContent;

  // Dernier pace : le site écrit « Milestone Ultimate Deadline » et passe la date en rouge. Une deadline ratée de plus, et c'est le blackhole.
  const lastPace = () => /ultimate/i.test($(I42.onV3 ? '[data-i42-date="goal"]' : "#milestones-tab .milestone .title")?.textContent ?? "");

  // Freeze en cours : le site le range dans un onglet à part, « 43 days left », avec la date de fin en infobulle. Rend null hors freeze.
  function freeze() {
    const goal = $("#freeze-tab .end-goal");
    const days = Number(goal?.textContent.match(/\d+/)?.[0] ?? 0);
    return days ? { days, until: parseDate(goal.dataset.originalTitle || goal.title) } : null;
  }

  // Login de la personne affichée, si c'est quelqu'un d'autre et que le site lui donne une date de milestone.
  function otherLogin() {
    if (!I42.onProfiles || !myLogin() || onMyProfile()) return "";
    const login = loginInPath();
    return login && [goalDate("milestone"), goalDate("eta")].some((date) => parseDate(date) !== null) ? login : "";
  }

  const bannerColor = () => $$(".profile-banner .coalition-span").map((e) => e.style.color).find(Boolean);

  I42.page = { CLUSTERS, loginInPath, goalDate, lastPace, freeze, otherLogin, bannerColor };
  Object.assign(I42, { myLogin, onMyProfile });
})();
