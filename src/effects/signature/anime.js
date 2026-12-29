// Anime : le cadre et l'arrivée.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime;
  const FINISH = { bloom: 0.16, spread: 0.45 };
  function frame(G) {
    const energy = A.energy(G);
    return (s) => { energy(s, { spot: s.spot, way: [A.HEAD], ring: 1, spin: 0.05 * Math.sin(s.t * 0.9) }, G.scene); G.finish(FINISH); };
  }
  I42.signature.add("anime", {
    time: 3300, colour: "#27bdf2", span: 1.95, fine: 1.3, ground: "#0a1a3c", cover: "#1b4a74",
    make(G, kind) { return kind === "cover" ? A.banner(G) : kind === "arrive" ? A.arrival(G, FINISH) : frame(G); },
  });
})();
