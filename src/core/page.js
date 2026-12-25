// Où est-on, et chez qui ? Lu dans l'adresse et dans la page du site.
(() => {
  const I42 = globalThis.I42;
  const { $, $$ } = I42.dom;
  const { parseDate } = I42.format;
  const CLUSTERS = "https://meta.intra.42.fr/clusters";

  const myLogin = () => $(".main-navbar-user-nav .dropdown > a > span")?.textContent.trim() ?? "";
  const loginInPath = () => location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1] ?? "";

  // Vrai seulement sur ta page d'accueil et ton propre profil.
  function onMyProfile() {
    if (location.hostname !== "profile.intra.42.fr") return false;
    if (location.pathname === "/") return true;
    const me = myLogin();
    return Boolean(me) && location.pathname.replace(/\/$/, "") === `/users/${me}`;
  }

  // Dates de la bannière : « milestone » (la deadline) ou « eta » (fin du tronc commun).
  const goalDate = (kind) => $(`#milestones-tab .${kind} .end-goal`)?.textContent;

  // Login de la personne affichée, si c'est quelqu'un d'autre et que le site lui donne une date de milestone.
  function otherLogin() {
    if (location.hostname !== "profile.intra.42.fr" || !myLogin() || onMyProfile()) return "";
    const login = loginInPath();
    return login && [goalDate("milestone"), goalDate("eta")].some((date) => parseDate(date) !== null) ? login : "";
  }

  const bannerColor = () => $$(".profile-banner .coalition-span").map((e) => e.style.color).find(Boolean);

  I42.page = { CLUSTERS, loginInPath, goalDate, otherLogin, bannerColor };
  Object.assign(I42, { myLogin, onMyProfile });
})();
