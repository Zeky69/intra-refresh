// Le bord et le motif d'une carte : deux calques posés dans la carte, que les feuilles effects/edges*.css et effects/motifs*.css dessinent.
//   <i class="i42-edge e-feu">  par-dessus le contenu, sans jamais recevoir la souris ;  <i class="i42-motif m-bulles">  derrière le contenu, au-dessus du fond.
// Les bords simples (none, thin, thick, double, dashed, glow) n'ont pas de calque : une ombre suffit (board/card-look.css).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, el: h } = I42.dom;
  const PLAIN_EDGES = ["", "none", "thin", "thick", "double", "dashed", "glow"];
  const known = (list, value) => (list.some(([key]) => key && key === value) ? value : "");
  const layersOf = (item, o) => {
    const edge = known(globalThis.I42_EDGES, o.edge);
    return { edge: PLAIN_EDGES.includes(edge) ? "" : edge, motif: item.id === "banner" ? "" : known(globalThis.I42_MOTIFS, o.motif) };
  };

  // Un bord a quatre morceaux vides, que sa feuille dessine et anime chacun de son côté.
  const pieces = (kind) => (kind === "edge" ? [1, 2, 3, 4].map(() => h("i")) : "");
  // Ce que le calque habille : la boîte de la carte du site, la bannière, ou la carte elle-même.
  const hostOf = (node) => $(":scope > .boxed, :scope > .profile-banner", node) ?? node;
  function put(host, kind, name) {
    const old = $(`:scope > .i42-${kind}`, host);
    if (!name) return old?.remove();
    const wanted = `i42-${kind} ${kind[0]}-${name}`;
    if (old?.className === wanted) return;
    const layer = h("i", wanted, pieces(kind), { "aria-hidden": "true" });
    if (old) old.replaceWith(layer); else host.append(layer);
  }
  function decor(node, item, o) {
    const layers = layersOf(item, o);
    const host = hostOf(node);
    if (host !== node) for (const kind of ["edge", "motif"]) put(node, kind, ""); // la boîte du site vient d'arriver
    for (const kind of ["edge", "motif"]) put(host, kind, layers[kind]);
    host.classList.toggle("i42-decorated", Boolean(layers.edge || layers.motif));
    B.setData(node, "i42Motif", layers.motif);
    B.setStyle(node, "--e-own", o.edgeColor);
    B.setStyle(node, "--e-k", o.edgeSize === undefined ? "" : String(o.edgeSize / 100));
    B.setStyle(node, "--m-own", o.motifColor);
    B.setStyle(node, "--m-k", o.motifForce === undefined ? "" : String(o.motifForce / 100));
  }
  function undecor(node) {
    const host = hostOf(node);
    for (const one of new Set([node, host])) { for (const kind of ["edge", "motif"]) put(one, kind, ""); one.classList.remove("i42-decorated"); }
    delete node.dataset.i42Motif;
    for (const name of ["--e-own", "--e-k", "--m-own", "--m-k"]) node.style.removeProperty(name);
  }

  // Les vignettes sont les vrais calques, sur une petite carte ; ils ne bougent que sous la souris ou une fois choisis.
  const sample = (kind, value) => {
    const card = h("i", "i42-sample", kind === "motif" || !PLAIN_EDGES.includes(value) ? [...(value ? [h("i", `i42-${kind} ${kind[0]}-${value}`, pieces(kind))] : [])] : "");
    if (kind === "edge" && value) card.dataset.i42Edge = value;
    if (kind === "motif" && value) card.dataset.i42Motif = value;
    return h("div", "i42-art i42-decor-art", [card], { "aria-hidden": "true" });
  };

  Object.assign(B, { decor, undecor, decorArt: sample });
})();
