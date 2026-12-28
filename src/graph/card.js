// Holy Graph : la bulle d'un projet, au survol, au doigt ou au clavier.
(() => {
  const G = I42.graph;
  if (!G) return;
  const { el } = I42.dom;
  const { labelOf, teamOf, askTeam, forgetTeam } = G;
  const KINDS = { piscine: "Piscine", exam: "Exam", rush: "Rush" };
  const card = { node: null, from: null, timer: 0 }; // from : le projet montré

  // Seulement ce qu'il faut avoir fait : les « must not » répètent les autres versions du même projet.
  const needs = (p) => [...new Set(p.rules.split(/(?<=\.)\s+/).map((rule) => rule.trim()).filter((rule) => /^You must have /.test(rule)))].slice(0, 3)
    .map((rule) => rule.replace(/^You must have /, "").replace(/\.$/, "").replace(/^./, (c) => c.toUpperCase()));
  function fill(p, others) {
    const fact = (label, value, className = "") => el("div", className, [el("span", "", label), el("strong", "", value)]);
    const list = (title, lines) => el("div", "i42-graph-needs", [el("span", "", title), el("ul", "", lines.map((line) => el("li", "", line)))]);
    const facts = [
      ...(p.mark === null ? [] : [fact("Mark", String(p.mark), p.state === "fail" ? "late" : "")]),
      ...(p.xp ? [fact("XP", p.xp.toLocaleString("en-US"))] : []),
      ...(p.time ? [fact("Duration", p.time)] : []),
    ];
    const rules = p.state === "unavailable" ? needs(p) : [];
    const tags = [el("span", `i42-graph-state ${p.state}`, labelOf(p.state)), ...[KINDS[p.kind], teamOf(p)].filter(Boolean).map((text) => el("span", "", text))];
    return [
      el("strong", "i42-card-name", p.name),
      el("div", "i42-graph-tags", tags),
      ...(p.about ? [el("p", "", p.about)] : []),
      ...(facts.length ? [el("div", "i42-card-facts", facts)] : []),
      ...(rules.length ? [list("Needed first", rules)] : []),
      ...(others.length ? [list("Same place on the graph", others.slice(0, 4).map((o) => `${o.name}, ${labelOf(o.state).toLowerCase()}`))] : []),
    ];
  }
  // Au-dessus du projet, ou dessous s'il n'y a pas la place ; jamais hors de la fenêtre.
  function placeCard() {
    if (!card.from || !card.node) return;
    const spot = (card.from.querySelector(".i42-body") ?? card.from).getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card.node;
    const x = Math.max(10, Math.min(innerWidth - w - 10, spot.left + spot.width / 2 - w / 2));
    const y = spot.top - h - 12 >= 70 ? spot.top - h - 12 : Math.max(10, Math.min(innerHeight - h - 10, spot.bottom + 12));
    card.node.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  // Les traits du projet montré, et les projets au bout.
  function light(on) {
    const spot = card.from?.spot;
    if (!spot?.links) return;
    for (const { node, other } of spot.links) { node.classList.toggle("on", on); other?.node?.classList.toggle("i42-tied", on); }
  }
  function showCard(from) {
    if (card.from === from) return;
    light(false);
    card.from = from;
    light(true);
    card.node ??= el("div", "i42-card i42-graph-card", null, { role: "status" });
    const { p, others } = from.spot;
    card.node.replaceChildren(...fill(p, others));
    askTeam(p, () => {
      if (card.from !== from) return;
      card.node.replaceChildren(...fill(p, others));
      placeCard();
    });
    if (!card.node.isConnected) document.body.append(card.node);
    card.node.classList.add("on");
    placeCard();
  }
  function hideCard() {
    clearTimeout(card.timer);
    forgetTeam();
    light(false);
    card.from = null;
    card.node?.classList.remove("on");
  }
  function hover(from) {
    clearTimeout(card.timer);
    if (from === card.from) return;
    if (!from) card.timer = setTimeout(hideCard, 80);
    else card.timer = setTimeout(() => showCard(from), card.from ? 0 : 90);
  }
  const cardOf = () => card.from;

  Object.assign(G, { placeCard, showCard, hideCard, hover, cardOf });
})();
