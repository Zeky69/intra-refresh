// Oni : le cadre. Le masque fêlé posé sur le coin de la photo, sa crinière enroulée autour d'elle, qui brûle.
(() => {
  const I42 = globalThis.I42, O = I42.signature.oni;
  function frame(G) {
    const crin = O.crin(G, O.coiffe());
    const tout = G.shader(`${O.ENCRE}${O.PEAU}${O.EMPILE}\nvec4 render(vec2 p) { vec4 s = oni(fil(vec4(0), p), length(p)); return vec4(lum(s.rgb / max(s.a, .01)) * s.a, s.a); }`);
    let F = null, key = "";
    return (s) => {
      const { r } = s.spot, now = `${s.w} ${s.h}`;
      if (now !== key) { key = now; if (F) Object.values(F).forEach(G.free); F = { m: O.feuille(G, Math.max(300, r * 0.335 * 4.2 * 1.6)), a: G.target(s.w, s.h), b: G.target(s.w, s.h), c: G.target(s.w, s.h) }; O.moulage(G, [[F.m, 1]]).finir(); }
      const C = [s.spot.x, s.h - s.spot.y, r], M = O.coin(C, s.t), u = { ...s.base({}), uMasque: M, uPhoto: C, uTourne: 1, uVent: 1, uPousse: 1, uGros: 1, uFeu: 1, uTrait: Math.max(1.1, r / 85) };
      crin({ ...u, uCouche: 0 }, F.a); crin({ ...u, uCouche: 1 }, F.b); crin({ ...u, uCouche: 2 }, F.c);
      tout(s.base({ uMoule: F.m, uBoite: O.BOITE, uTour: O.TOUR0, uLampe: O.LAMPE(s.t), uOeil: 1, uFente: 1, uOuvre: 1 - Math.exp(-((((s.t % 5.7) - 4.3) / 0.07) ** 2)), uRim: 1, uFin: 0, uCasse_: 1, uArriere: F.a, uAvant: F.b, uFumee: F.c, uPlaceM: M, uAnneau: 1, uCorps: 0, uNeon: 1, uJour: 1 }));
      G.finish({ bloom: 0.05, soft: false });
    };
  }
  I42.signature.add("oni", {
    time: 3300, colour: "#2fdc8a", span: 2.1, fine: 1.2, ground: "#030506", cover: "#0a1c17",
    make: (G, kind) => (kind === "cover" ? O.banner(G) : kind === "arrive" ? O.arrival(G) : frame(G)),
  });
})();
