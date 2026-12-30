// Logtime : les paliers de couleur, les semaines, et combien de cases tiennent dans une carte de cette taille.
// Aucun accès au document : ce fichier se charge aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const after = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days); // jamais « + 24 h » : un jour peut en durer 23

  // ---------- Paliers ----------
  // Cinq teintes bien séparées plutôt qu'un dégradé continu, où 5 h et 8 h se confondaient. from : heures à partir desquelles la teinte s'applique.
  const STEPS = [
    { from: 0, tone: 0.05, name: "under 2h" }, { from: 2, tone: 0.27, name: "2h" }, { from: 4, tone: 0.5, name: "4h" },
    { from: 7, tone: 0.75, name: "7h" }, { from: 10, tone: 1, name: "10h+" },
  ];
  const stepOf = (minutes) => (minutes > 0 ? STEPS.findLastIndex(({ from }) => minutes >= from * 60) : -1);
  const toneOf = (minutes) => STEPS[stepOf(minutes)]?.tone ?? 0;
  // Dans une petite case : « 7h », « 7½ », « 40m ».
  function shortHours(minutes) {
    if (!(minutes > 0)) return "";
    if (minutes < 60) return `${Math.round(minutes)}m`;
    const halves = Math.round(minutes / 30);
    return halves % 2 ? `${(halves - 1) / 2}½` : `${halves / 2}h`;
  }

  // ---------- Semaines ----------
  const mondayOf = (date) => after(date, -((date.getDay() + 6) % 7));
  // Les semaines entières, de celle de « first » à celle d'aujourd'hui, la plus ancienne d'abord.
  function weeksOf(stats, first, now = new Date()) {
    const today = after(now, 0);
    const list = [];
    for (let monday = mondayOf(first); monday <= today; monday = after(monday, 7)) {
      const days = Array.from({ length: 7 }, (_, i) => {
        const date = after(monday, i);
        return { date, minutes: Math.max(0, Number(stats?.[keyOf(date)]) || 0), next: date > today, today: date.getTime() === today.getTime() };
      });
      list.push({ monday, sunday: days[6].date, days, minutes: days.reduce((sum, d) => sum + d.minutes, 0), now: days.some((d) => d.today) });
    }
    return list;
  }
  // « Dec 22 to 28 », « Dec 29 to Jan 4 ».
  const month = (date) => date.toLocaleDateString("en-US", { month: "short" });
  const span = ({ monday, sunday }) => `${month(monday)} ${monday.getDate()} to ${month(monday) === month(sunday) ? "" : `${month(sunday)} `}${sunday.getDate()}`;

  // ---------- Le calendrier par mois ----------
  const GAP = 20; // entre deux mois
  const HEAD = 30; // le nom du mois
  const WEEK = 40; // la colonne des semaines
  const inner = (weeks) => (weeks ? WEEK : 0) + 12; // ce que les sept colonnes de jours n'ont pas
  const heightOf = (width, weeks) => HEAD + ((width - inner(weeks)) / 7) * 6 + 10; // six semaines au plus
  const widthFor = (height, weeks) => ((height - HEAD - 10) / 6) * 7 + inner(weeks);
  // Combien de mois, sur combien de colonnes, et leur largeur. height null : la carte suit son contenu, seule la largeur compte.
  function fitMonths(width, height, weeks) {
    const max = weeks ? 330 : 290;
    const wide = (columns) => Math.min(max, (width - GAP * (columns - 1)) / columns);
    if (height !== null) {
      for (const least of weeks ? [190, 156] : [160, 128]) {
        for (const count of [4, 3, 2, 1]) {
          const found = [4, 3, 2, 1].filter((columns) => count % columns === 0).map((columns) => {
            const rows = count / columns;
            return { count, columns, width: Math.floor(Math.min(wide(columns), widthFor((height - GAP * (rows - 1)) / rows, weeks))) };
          }).filter((one) => one.width >= least);
          if (found.length) return found.reduce((best, one) => (one.width > best.width ? one : best));
        }
      }
    }
    // Rien ne tient en entier (la carte défile), ou la hauteur est libre : une seule ligne.
    const columns = width >= 900 ? 4 : width >= 541 ? 3 : width >= 300 ? 2 : 1;
    return { count: columns, columns, width: Math.floor(wide(columns)) };
  }

  // ---------- La carte de chaleur ----------
  const SPACE = 3;
  // Couchée : une colonne par semaine. Debout, dans une carte étroite et haute : une ligne par semaine. count : semaines connues.
  function fitHeat(width, height, count, { weeks = false, hours = false } = {}) {
    const upright = height > 200 && (width < 340 || height > width * 1.05);
    const bound = (n, min, max) => Math.max(min, Math.min(max, n));
    if (upright) {
      const across = (width - 52 - (weeks ? 48 : 0)) / 7 - SPACE;
      const w = Math.floor(bound(across, 10, 44));
      const h = Math.floor(bound((height - 20) / count - SPACE, Math.min(w, hours ? 16 : 11), Math.min(w, 30)));
      return { upright, w, h, count: Math.floor(bound((height - 20) / (h + SPACE), 1, count)) };
    }
    const h = Math.floor(bound((height - 20 - (weeks ? 20 : 0)) / 7 - SPACE, 9, 30));
    // Un chiffre à écrire demande une case plus large que haute ; sinon elle reste carrée.
    const least = hours || weeks ? 27 : Math.min(h, 11);
    const shown = Math.floor(bound((width - 34) / (least + SPACE), 1, count));
    const w = Math.floor(bound((width - 34) / shown - SPACE, least, hours || weeks ? Math.max(h, 40) : h));
    return { upright, w, h, count: shown };
  }

  I42.logtimeMath = { STEPS, stepOf, toneOf, shortHours, keyOf, mondayOf, weeksOf, span, fitMonths, fitHeat, heightOf };
})();
