// Holy Graph : combien de personnes il faut pour un projet de groupe.
// Les données du graphe ne le disent pas : c'est écrit sur la page du projet, lue quand sa bulle reste ouverte, puis gardée dans le navigateur.
(() => {
  const G = I42.graph;
  if (!G) return;
  const { teamSize } = I42.projectPage.text;
  const CACHE = "i42-teams"; // adresse du projet -> [minimum, maximum, jour de la lecture] ; [1, 1] : seul
  const KEEP = 30; // jours
  const PAUSE = 150; // une bulle traversée en passant ne demande rien
  const today = Math.floor(Date.now() / 864e5);

  let sizes = {};
  try { sizes = JSON.parse(localStorage.getItem(CACHE)) ?? {}; } catch {}
  const asked = new Set(); // une seule demande par projet et par page ouverte, même ratée
  let timer = 0;

  async function read(slug) {
    const answer = await fetch(G.linkOf({ slug }), { credentials: "same-origin", headers: { Accept: "text/html" }, signal: AbortSignal.timeout(15e3) });
    if (!answer.ok) return;
    const page = new DOMParser().parseFromString(await answer.text(), "text/html");
    const size = teamSize([...page.querySelectorAll(".project-summary > .project-summary-item")].map((item) => item.textContent));
    if (!size) return;
    sizes[slug] = [...size, today];
    try { localStorage.setItem(CACHE, JSON.stringify(sizes)); } catch {}
  }

  // « Group of 2 to 3 », ou "" pour un projet seul ou pas encore lu.
  function teamOf({ slug }) {
    const [min, max] = sizes[slug] ?? [];
    return max > 1 ? `Group of ${min === max ? max : `${min} to ${max}`}` : "";
  }
  // Appelle done si la lecture a appris quelque chose.
  function askTeam({ slug }, done) {
    clearTimeout(timer);
    if (asked.has(slug) || today - sizes[slug]?.[2] < KEEP) return;
    timer = setTimeout(() => {
      asked.add(slug);
      const before = teamOf({ slug });
      read(slug).then(() => { if (teamOf({ slug }) !== before) done(); }).catch(() => {});
    }, PAUSE);
  }
  const forgetTeam = () => clearTimeout(timer);

  Object.assign(G, { teamOf, askTeam, forgetTeam });
})();
