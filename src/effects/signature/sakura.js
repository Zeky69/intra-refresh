// Sakura : un cerisier géant sous la lune, une silhouette à l'ombrelle rouge, le vent dans les pétales. Le cadre, la bannière et l'arrivée sont dans leurs fichiers.
(() => {
  const I42 = globalThis.I42, S = I42.signature.sakura;
  I42.signature.add("sakura", { time: 3300, colour: "#f3b6c8", span: S.SPAN, fine: 1.2, ground: "#080d24", cover: "#101a3e", make: (G, kind) => (kind === "cover" ? S.banner(G) : kind === "arrive" ? S.arrival(G) : S.ring(G)) });
})();
