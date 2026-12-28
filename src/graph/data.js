// Holy Graph : lecture des projets, et ce qu'on dit de chacun.
(() => {
  const G = I42.graph;
  if (!G) return;
  const WAIT = 25e3;

  // Dans l'ordre où l'on tabule d'un projet à l'autre.
  const STATES = [
    ["in_progress", "In progress"], ["available", "Available"], ["fail", "Failed"],
    ["done", "Done"], ["not_recommended", "Not recommended"], ["unavailable", "Locked"],
  ];
  const labelOf = (state) => STATES.find(([key]) => key === state)?.[1] ?? "Other";
  const stateOf = (p) => (STATES.some(([key]) => key === p.state) ? p.state : "unavailable");
  const linkOf = (p) => `/projects/${encodeURIComponent(p.slug)}`;

  const point = (value) => {
    const [x, y] = Array.isArray(value) ? value : [value?.x, value?.y];
    return Number.isFinite(+x) && Number.isFinite(+y) && x !== null && y !== null ? [+x, +y] : null;
  };
  // Seulement ce qui sert au dessin et à la bulle.
  function tidy(p) {
    const time = String(p.duration ?? "");
    return {
      id: p.id, project: p.project_id, name: String(p.name).trim(), slug: String(p.slug), state: String(p.state ?? ""), kind: String(p.kind ?? ""),
      mark: p.final_mark ?? null, xp: Number(p.difficulty) || 0,
      time: /[1-9]|^(about )?(an?|half)\b/.test(time) ? time.replace(/^about /, "") : "",
      x: Number(p.x) || 0, y: Number(p.y) || 0,
      rules: String(p.rules ?? ""), about: String(p.description ?? "").trim().slice(0, 260),
      by: (Array.isArray(p.by) ? p.by : []).map((link) => ({
        parent: link?.parent_id ?? null,
        points: (Array.isArray(link?.points) ? link.points : []).map(point).filter(Boolean),
      })),
    };
  }
  // La page dit elle-même où lire : sur le graphe d'une autre personne (« ?login= »), l'adresse porte son login. Sans lui, le site répond avec tes projets.
  function sourceOf(canvas) {
    const usual = "/project_data.json?cursus_id=%cursus_id&campus_id=%campus_id";
    const url = new URL(canvas.dataset.fetchUrl || usual, location.origin);
    const login = url.searchParams.get("login") || new URLSearchParams(location.search).get("login") || "";
    return { login, address: (id) => `/project_data.json?${new URLSearchParams({ cursus_id: id, campus_id: G.state.campus, ...(login && { login }) })}` };
  }
  async function read(id) {
    const answer = await fetch(G.state.source.address(id), {
      credentials: "same-origin", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(WAIT),
    });
    if (!answer.ok) throw answer.status;
    const list = await answer.json();
    if (!Array.isArray(list)) throw 0;
    return list.filter((p) => p && p.name && p.slug).map(tidy);
  }

  Object.assign(G, { STATES, labelOf, stateOf, linkOf, tidy, sourceOf, read });
})();
