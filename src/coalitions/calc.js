// Pages de coalition : calculs sans page (adresses, nombres, écarts, jours, historique). Se charge aussi dans Node (tests/unit/).
(() => {
  const I42 = (globalThis.I42 ??= {});
  const { DAY, dayKey, number, plural } = I42.format;
  const MONTH = 30.44 * DAY;

  // ---------- Adresses ----------
  // Les quatre pages : « list » (toutes les coalitions), « one » (une coalition), « scores » (tous ses points), « compare » (la courbe).
  function where(path) {
    const [, bloc, rest] = path.match(/^\/blocs\/([\w-]+)\/(.+?)\/*$/) ?? [];
    if (!bloc) return null;
    if (rest === "coalitions") return { page: "list", bloc };
    if (rest === "scores") return { page: "compare", bloc };
    const [, coalition, scores] = rest.match(/^coalitions\/([\w-]+)(\/scores)?$/) ?? [];
    return coalition ? { page: scores ? "scores" : "one", bloc, coalition } : null;
  }

  // ---------- Nombres ----------
  // « 433232 », « -250 », « 1 200 » ; null si ce n'est pas un nombre.
  function amount(text) {
    const clean = String(text ?? "").replace(/[\s,]/g, "").replace("−", "-");
    return /^-?\d+$/.test(clean) ? Number(clean) : null;
  }
  const signed = (n) => `${n < 0 ? "−" : "+"}${number(Math.abs(n))}`;
  const place = (n) => `${n}${["th", "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;

  // La plus haute d'abord, avec sa place, sa part du premier score et l'écart écrit en toutes lettres.
  function ranking(list) {
    const sorted = [...list].sort((a, b) => b.score - a.score);
    const [first, second] = sorted;
    return sorted.map((c) => {
      const rank = sorted.findIndex((other) => other.score === c.score) + 1;
      const share = first.score > 0 ? Math.max(0, c.score / first.score) : 0;
      let gap = "";
      if (c === first) gap = second ? (second.score === c.score ? `Level with ${second.name}` : `${number(c.score - second.score)} ahead of ${second.name}`) : "";
      else gap = c.score === first.score ? `Level with ${first.name}` : `${number(first.score - c.score)} behind ${first.name}`;
      return { ...c, rank, share, gap };
    });
  }

  // ---------- Dates ----------
  // « 2026-12-26 17:14:22 +0100 » : l'heure du campus, telle que le site l'écrit. Jamais convertie.
  function stamp(text) {
    const [, day, time] = String(text ?? "").match(/^(\d{4}-\d\d-\d\d)[ T](\d\d:\d\d)/) ?? [];
    return day ? { day, time } : null;
  }
  const localDay = (key) => { const [y, m, d] = key.split("-").map(Number); return new Date(y, m - 1, d); };
  function dayName(key, now = new Date()) {
    const date = localDay(key);
    const away = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - date) / DAY);
    if (away === 0 || away === 1) return away ? "Yesterday" : "Today";
    return date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }) }).replace(",", "");
  }
  // Les lignes d'un même jour ensemble, dans l'ordre du site.
  function byDay(rows) {
    const days = [];
    for (const row of rows) {
      if (days.at(-1)?.day !== row.day) days.push({ day: row.day, rows: [] });
      days.at(-1).rows.push(row);
    }
    return days;
  }
  // « Ends in 10 months », « Ends tomorrow », « Ended ».
  function ending(key, now = new Date()) {
    const days = Math.round((localDay(key) - localDay(dayKey(now))) / DAY);
    if (days < 0) return "Ended";
    if (days < 2) return days ? "Ends tomorrow" : "Ends today";
    return `Ends in ${days < 60 ? plural(days, "day") : plural(Math.round((days * DAY) / MONTH), "month")}`;
  }

  // ---------- Historique ----------
  // Une valeur par heure pendant des mois : bien plus que de pixels. On garde la dernière de chaque tranche, et toujours la dernière de toutes.
  function thin(data, most = 300) {
    if (data.length <= most) return data;
    const [start, end] = [data[0][0], data.at(-1)[0]];
    const slot = (time) => Math.floor(((time - start) / (end - start)) * (most - 2));
    return data.filter((point, i) => i === 0 || i === data.length - 1 || slot(point[0]) !== slot(data[i + 1][0]));
  }
  // La réponse de /blocs/<n>/stats ; null si elle n'a pas la forme attendue.
  function history(reply) {
    if (!Array.isArray(reply) || !reply.length) return null;
    const list = reply.map(({ name, color, data } = {}) => ({
      name: String(name ?? "").trim(), color: String(color ?? ""),
      data: (Array.isArray(data) ? data : []).filter((p) => Number.isFinite(p?.[0]) && Number.isFinite(p?.[1])).sort((a, b) => a[0] - b[0]),
    }));
    if (list.some((c) => !c.name || !/^#[\da-f]{3,8}$/i.test(c.color) || c.data.length < 2)) return null;
    return list.map((c) => {
      const [time, score] = c.data.at(-1);
      return { name: c.name, color: c.color, score, week: score - valueAt(c.data, time - 7 * DAY), data: thin(c.data) };
    });
  }
  // La dernière valeur connue à ce moment-là ; 0 avant la première.
  function valueAt(data, time) {
    let [low, high] = [0, data.length];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (data[middle][0] <= time) low = middle + 1; else high = middle;
    }
    return low ? data[low - 1][1] : 0;
  }
  // Graduations rondes : 0, 100 000, 200 000…
  function ticks(max, wanted = 5) {
    const rough = Math.max(1, max) / wanted;
    const unit = 10 ** Math.floor(Math.log10(rough));
    const step = Math.max(1, [1, 2, 2.5, 5, 10].map((n) => n * unit).find((n) => n >= rough));
    return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
  }
  const short = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n));
  // Les débuts de jour à écrire sous la courbe, assez espacés pour se lire.
  function dates(from, to, room) {
    const start = new Date(from);
    const days = [];
    const gap = [1, 2, 3, 7, 14, 30, 61, 91, 182, 365].find((n) => (to - from) / (n * DAY) <= room) ?? 365;
    for (let i = 1; ; i++) {
      const time = gap < 30 ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + i * gap) : new Date(start.getFullYear(), start.getMonth() + i * Math.round(gap / 30), 1);
      if (time > to) return days;
      days.push(time.getTime());
    }
  }

  I42.coalitions = { where, amount, signed, place, ranking, stamp, dayName, byDay, ending, thin, history, valueAt, ticks, short, dates };
})();
