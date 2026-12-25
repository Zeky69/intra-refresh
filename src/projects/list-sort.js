// Liste des projets : statuts, tris, recherche et version courte. Aucun accès à la page : se charge aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});

  const STATES = [["in_progress", "In progress"], ["available", "Available"], ["fail", "Failed"], ["done", "Done"], ["unavailable", "Locked"]];
  const SORTS = [["state", "Status"], ["name", "Name"], ["xp", "XP"], ["time", "Duration"], ["mark", "Mark"]];
  const HOURS = { minute: 1 / 60, hour: 1, day: 24, month: 720, year: 8760 };
  const INDEX_MAX = 600;

  const stateName = (key) => STATES.find(([known]) => known === key)?.[1];
  // « about 3 days » -> 72
  const hours = (text) => (Number(text.match(/\d+/)?.[0]) || 1) * (HOURS[text.match(/minute|hour|day|month|year/)?.[0]] ?? 0);
  const rank = (p) => { const i = STATES.findIndex(([key]) => key === p.state); return i < 0 ? STATES.length : i; };
  const byName = (a, b) => a.name.trim().localeCompare(b.name.trim(), "en", { numeric: true });
  const ORDER = {
    state: (a, b) => rank(a) - rank(b) || byName(a, b),
    name: byName,
    xp: (a, b) => b.xp - a.xp || byName(a, b),
    time: (a, b) => hours(a.time) - hours(b.time) || byName(a, b),
    mark: (a, b) => (b.mark ?? -1) - (a.mark ?? -1) || byName(a, b),
  };

  // Pour chercher sans se soucier des accents ni des majuscules.
  const simple = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Projets qui contiennent tous les mots cherchés, dans leur nom ou leur adresse.
  function search(list, query) {
    const words = simple(query.trim()).split(/\s+/).filter(Boolean);
    return list.filter((p) => { const text = simple(`${p.name} ${p.slug}`); return words.every((w) => text.includes(w)); });
  }

  // Version courte de toutes les listes lues, pour la recherche rapide : [{ slug, name, state, mark }], mark absent sans note.
  // Un projet présent dans deux cursus n'y est qu'une fois, là où il est le plus avancé.
  // Rangée par statut : au-delà de la limite, ce sont les projets fermés qui manquent.
  function shorten(lists) {
    const weight = (p) => (p.mark !== null ? 3 : p.state === "unavailable" ? 0 : p.state === "available" ? 1 : 2);
    const best = new Map();
    for (const p of lists.flat()) if (!best.has(p.slug) || weight(p) > weight(best.get(p.slug))) best.set(p.slug, p);
    return [...best.values()].sort(ORDER.state).slice(0, INDEX_MAX)
      .map(({ slug, name, state, mark }) => ({ slug, name, state, ...(mark === null ? {} : { mark }) }));
  }
  // Champ par champ : le navigateur ne rend pas les clés dans l'ordre où on les a rangées.
  function sameIndex(a, b) {
    const print = (list) => JSON.stringify(list.map((p) => [p.slug, p.name, p.state ?? null, p.mark ?? null]));
    return Array.isArray(a) && Array.isArray(b) && print(a) === print(b);
  }

  I42.projectList = { STATES, SORTS, ORDER, stateName, simple, search, shorten, sameIndex };
})();
