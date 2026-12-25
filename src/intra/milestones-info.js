// Frise des milestones : les calculs, sans page. Se charge aussi dans Node, après core/format.js.
(() => {
  const { DAY, today, parseDate } = I42.format;

  // Tout ce que montre la frise, calculé une fois : sert aussi aux autres styles de la carte (src/cards/).
  // t : la frise lue sur la V3 (profile/v3.js) ; deadline : la date de la bannière du site, si elle y est.
  function trackInfo(t, deadline = null) {
    // Entre deux relevés, on avance le repère jour par jour.
    const days = Math.max(0, Math.floor((Date.now() - t.at) / DAY));
    const month = t.months.map((m) => m.w).sort((a, b) => b - a)[0] || 6;
    const now = Math.min(100, t.now + (days * month) / 30.4);
    const at = t.steps.findIndex((s) => !s.done);
    // À défaut de deadline : le compteur de la V3 (écoulé / total du milestone en cours).
    const due = deadline ?? (t.total ? new Date(t.at).setHours(0, 0, 0, 0) + (t.total - t.elapsed) * DAY : null);
    const left = due === null ? null : Math.round((due - today()) / DAY);
    const sum = t.steps.reduce((n, s) => n + s.w, 0);
    let start = 0;
    const steps = t.steps.map((s, i) => {
      const width = (s.w / sum) * 100;
      const spent = Math.max(0, Math.min(100, ((now - start) / width) * 100));
      start += width;
      return { n: s.label.match(/\d+/)?.[0] ?? String(i), width, done: s.done, current: i === at, spent: i === at ? spent : 0 };
    });
    return {
      at, due, left, late: left !== null && left < 0, steps, months: t.months, pace: t.pace, eta: parseDate(t.eta),
      done: t.steps.filter((s) => s.done).length,
      part: at < 0 ? 100 : t.total && left !== null ? Math.max(0, Math.min(100, 100 - (left / t.total) * 100)) : steps[at].spent,
    };
  }

  // ready : les réglages enregistrés ont été lus, la frise peut être demandée à la V3.
  I42.milestones = { state: { ready: false }, trackInfo };
})();
