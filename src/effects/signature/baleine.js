// Baleine céleste : le cadre et l'arrivée.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine;
  const FINISH = { bloom: 0.16, spread: 0.45 };
  I42.signature.add("baleine", {
    time: 3300, colour: "#3b74cf", span: 2.05, fine: 1.3, ground: "#1a1145", cover: "#5a2a72",
    make(G, kind) { return kind === "cover" ? B.banner(G) : kind === "arrive" ? B.arrival(G, FINISH) : B.frame(G, FINISH); },
  });
})();
