// Page d'un projet : calculs de la répartition des notes. Aucun accès à la page : se charge aussi dans Node, après text.js.
(() => {
  const P = globalThis.I42.projectPage;

  // Notes par dizaine ; les notes négatives (triche) et les valeurs aberrantes ont leur propre colonne.
  const slot = (mark) => (mark < 0 ? -10 : mark >= 130 ? 130 : Math.floor(mark / 10) * 10);
  const slotName = (s) => (s < 0 ? "<0" : s === 130 ? "130+" : String(s));
  const slotText = (s) => (s < 0 ? "Below 0" : s === 130 ? "130 and more" : s === 120 ? "120 to 125" : `${s} to ${s + 9}`);

  // final_mark_by_campus -> { all: [{ name, slots: { dizaine: part } }], mean, columns, averageName }, ou null sans aucune note.
  function spread(list) {
    const all = (Array.isArray(list) ? list : []).filter((c) => c?.name && c.data?.length).map((c) => {
      const slots = {};
      for (const [mark, share] of c.data) {
        const s = slot(Number(mark));
        slots[s] = (slots[s] ?? 0) + (Number(share) || 0);
      }
      return { name: String(c.name), slots };
    });
    if (!all.length) return null;
    const mean = {};
    for (const c of all) for (const s in c.slots) mean[s] = (mean[s] ?? 0) + c.slots[s] / all.length;
    // Les colonnes des bords ne sont là que si elles ont quelque chose à montrer.
    const columns = [-10, ...Array.from({ length: 13 }, (_, i) => i * 10), 130]
      .filter((s) => (s >= 0 && s < 130) || (mean[s] ?? 0) >= 0.5 || all.some((c) => c.slots[s] >= 2));
    const averageName = all.length > 1 ? `Average of ${all.length} campuses` : all[0].name;
    return { all, mean, columns, averageName };
  }

  // Campus à montrer : celui choisi à la main (picked, "" = tous, null = aucun choix), sinon celui de la personne, sinon tous.
  function pickCampus(all, picked, campus) {
    const { simple } = P.text;
    if (picked !== null && (picked === "" || all.some((c) => c.name === picked))) return picked;
    return all.find((c) => campus && simple(c.name) === simple(campus))?.name ?? "";
  }

  // Haut du graphique : la première valeur ronde au-dessus de la plus grande colonne, moyenne comprise si on compare.
  function scaleTop(columns, slots, mean) {
    const highest = Math.max(...columns.map((s) => Math.max(slots[s] ?? 0, mean?.[s] ?? 0)));
    return [4, 10, 20, 40, 60, 80, 100].find((v) => v >= highest - 0.01) ?? 100;
  }
  // La dizaine la plus fréquente.
  const leading = (columns, slots) => columns.reduce((best, s) => ((slots[s] ?? 0) > (slots[best] ?? 0) ? s : best));

  P.marks = { slot, slotName, slotText, spread, pickCampus, scaleTop, leading };
})();
