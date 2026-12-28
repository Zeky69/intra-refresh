// Frise des milestones : les calculs, sans page. Se charge aussi dans Node, après core/format.js.
(() => {
  const { DAY, today, parseDate } = I42.format;

  // ---------- Pace ----------
  // La V3 ne donne le pace que sur ton propre profil. Pour les autres, il se déduit : de la deadline en cours à la fin du tronc commun,
  // il reste la durée des milestones suivants, fixe pour chaque pace. Freeze et jours bonus décalent les deux dates pareil, donc n'y changent rien.
  // Jours depuis le début du cursus pour finir chaque milestone, de M0 à M6 (tableau du pace system, vérifié sur de vrais profils le 26/12/2026).
  const PACES = {
    8: [8, 32, 54, 90, 141, 212, 244],
    12: [13, 48, 81, 134, 211, 318, 365],
    15: [18, 60, 101, 168, 264, 398, 457],
    18: [24, 72, 121, 201, 316, 478, 548],
    22: [30, 88, 148, 246, 387, 584, 670],
  };
  const LAST = "24"; // on y arrive en ratant une deadline du pace 22, et le site le signale : voir lastPace dans core/page.js
  const CLOSE = 3; // jours d'écart acceptés
  // at : le milestone en cours. Rend "" quand rien ne correspond, et au dernier milestone, où il ne reste rien à comparer.
  function paceOf(at, due, eta) {
    if (at < 0 || due === null || eta === null) return "";
    const rest = Math.round((eta - due) / DAY);
    return Object.keys(PACES).find((pace) => at < PACES[pace].length - 1 && Math.abs(PACES[pace].at(-1) - PACES[pace][at] - rest) <= CLOSE) ?? "";
  }

  // Jours de milestone qui resteront une fois le freeze fini. La deadline du site compte déjà le freeze ; si elle tombe avant sa fin,
  // c'est qu'elle n'a pas encore été repoussée : les jours restants sont alors intacts.
  const afterFreeze = (left, days) => (left === null || left < days ? left : left - days);

  // Tout ce que montre la frise, calculé une fois : sert aussi aux autres styles de la carte (src/cards/).
  // t : la frise lue sur la V3 (profile/v3.js) ; deadline : la date de la bannière du site, si elle y est ;
  // last : le site dit que la personne est dans le dernier pace ; freeze : { days, until } pendant un freeze (core/page.js), sinon null.
  function trackInfo(t, deadline = null, last = false, freeze = null) {
    // Entre deux relevés, on avance le repère jour par jour.
    const days = Math.max(0, Math.floor((Date.now() - t.at) / DAY));
    const month = t.months.map((m) => m.w).sort((a, b) => b - a)[0] || 6;
    const now = Math.min(100, t.now + (days * month) / 30.4);
    const at = t.steps.findIndex((s) => !s.done);
    // À défaut de deadline : le compteur de la V3 (écoulé / total du milestone en cours).
    const due = deadline ?? (t.total ? new Date(t.at).setHours(0, 0, 0, 0) + (t.total - t.elapsed) * DAY : null);
    const left = due === null ? null : Math.round((due - today()) / DAY);
    const sum = t.steps.reduce((n, s) => n + s.w, 0);
    const eta = parseDate(t.eta);
    const critical = last && at >= 0;
    let start = 0;
    const steps = t.steps.map((s, i) => {
      const width = (s.w / sum) * 100;
      const spent = Math.max(0, Math.min(100, ((now - start) / width) * 100));
      start += width;
      return { n: s.label.match(/\d+/)?.[0] ?? String(i), width, done: s.done, current: i === at, spent: i === at ? spent : 0 };
    });
    return {
      at, due, left, late: left !== null && left < 0, steps, months: t.months, critical, eta,
      frozen: freeze && { days: freeze.days, until: freeze.until ?? today() + freeze.days * DAY, after: at < 0 ? null : afterFreeze(left, freeze.days) },
      pace: t.pace || (critical ? LAST : paceOf(at, due, eta)),
      done: t.steps.filter((s) => s.done).length,
      part: at < 0 ? 100 : t.total && left !== null ? Math.max(0, Math.min(100, 100 - (left / t.total) * 100)) : steps[at].spent,
    };
  }

  // ready : les réglages enregistrés ont été lus, la frise peut être demandée à la V3.
  I42.milestones = { state: { ready: false }, trackInfo, paceOf };
})();
