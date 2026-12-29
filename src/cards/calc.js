// Cartes : les calculs sans page (dates, compteurs, tri des projets, sommes d'heures).
// Aucun accès au document : ce fichier se charge aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const DAY = 864e5;
  const MONTHS = [
    "january", "february", "march", "april", "may", "june",
    "july", "august", "september", "october", "november", "december",
  ];

  const part = (n) => Math.max(0, Math.min(100, n)); // toujours entre 0 et 100 %
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const number = (value) => Math.round(value).toLocaleString("en-US");

  // ---------- Dates ----------
  const day = (time, options) => new Date(time).toLocaleDateString("en-GB", options);
  const midnight = (time = Date.now()) => new Date(time).setHours(0, 0, 0, 0);
  const clock = (time) => new Date(time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const daysUntil = (time) => Math.round((midnight(time) - midnight()) / DAY);

  function whenText(time) {
    const minutes = Math.round((time - Date.now()) / 6e4);
    if (minutes < -90) return "Ended";
    if (minutes <= 0) return "Now";
    if (minutes < 60) return `In ${minutes} min`;
    if (minutes < 1440) return `In ${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    const days = daysUntil(time);
    return days === 1 ? "Tomorrow" : `In ${days} days`;
  }
  // Pour une évaluation : une fois l'heure passée, le retard. « 5 min late », « 1 h 05 late ».
  const minutesLate = (time) => Math.floor((Date.now() - time) / 6e4);
  function dueText(time) {
    const late = minutesLate(time);
    if (late < 1) return whenText(time);
    if (late < 60) return `${late} min late`;
    return late < 1440 ? `${Math.floor(late / 60)} h ${String(late % 60).padStart(2, "0")} late` : `${plural(Math.floor(late / 1440), "day")} late`;
  }
  const dayTitle = (time) => {
    const days = daysUntil(time);
    if (days === 0) return "Today";
    return days === 1 ? "Tomorrow" : day(time, { weekday: "long", day: "numeric", month: "long" });
  };
  function byDay(items) {
    const groups = new Map();
    for (const item of items) {
      const key = item.at ? midnight(item.at) : 0;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups];
  }

  // « 2026-07-14 09:30:00 +0200 », l'attribut data-long-date du site. 0 si la date manque.
  function stampOf(long) {
    const stamp = long?.match(/^(\S+) (\S+) ?([+-]\d\d):?(\d\d)$/);
    return stamp ? Date.parse(`${stamp[1]}T${stamp[2]}${stamp[3]}:${stamp[4]}`) : 0;
  }

  // « You will evaluate pgalet on Libft », « You will be evaluated on Libft », et une fois l'heure venue « You are ready to evaluate pgalet (26 minutes ago) on Libft » : est-ce la tienne, et sur quel projet. null si la phrase est autre.
  function evalOf(phrase) {
    const [, role, project] = phrase.match(/^You (?:will|are ready to) (evaluate|be evaluated)\b.*? on (.+)$/i) ?? [];
    return project ? { mine: role.toLowerCase() !== "evaluate", project } : null;
  }

  // Date d'un évènement de l'agenda, écrite en trois morceaux : « July », « 14 », « 9:30 AM ». null si elle est illisible.
  function eventTime(monthName, dayNumber, time) {
    const month = MONTHS.indexOf(monthName.toLowerCase());
    const date = Number(dayNumber);
    const [, hour, minute, half] = time.match(/(\d+):(\d+)\s*([AP]M)?/i) ?? [];
    if (month < 0 || !date) return null;
    const now = new Date();
    // Le site ne donne pas l'année : un mois déjà passé depuis longtemps est celui de l'an prochain.
    const year = now.getFullYear() + (month < now.getMonth() - 2 ? 1 : 0);
    const afternoon = /pm/i.test(half ?? "") || (!half && Number(hour) >= 12);
    const hours = hour ? (Number(hour) % 12) + (afternoon ? 12 : 0) : 0;
    const at = new Date(year, month, date, hours, Number(minute) || 0).getTime();
    return { at, hour: hour ? clock(at) : "" };
  }

  // ---------- Logtime ----------
  // Les sept jours d'une semaine, du lundi au dimanche. back : combien de semaines en arrière.
  function weekOf(stats, back = 0) {
    const today = new Date();
    const weekday = (today.getDay() + 6) % 7;
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekday - back * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      const key = I42.dayKey(date);
      return { date, minutes: stats[key] ?? 0, today: key === I42.dayKey(today), next: date > today };
    });
  }
  const total = (days) => days.reduce((sum, d) => sum + d.minutes, 0);

  // ---------- Notes des projets ----------
  function whenDone(p) {
    if (!p.at) return p.ago ?? "";
    const days = -daysUntil(p.at);
    if (days < 1) return "Today";
    if (days === 1) return "Yesterday";
    return days < 30 ? `${days} days ago` : day(p.at, { month: "short", year: "numeric" });
  }
  const triesText = (p) => (p.tries?.length ? `${p.tries.length}\u00a0${p.tries.length === 1 ? "try" : "tries"}` : "");
  // « Jul 2026, 2 tries » : la même ligne dans toutes les variantes.
  const noteOf = (p) => (p.mark === null ? "In progress" : [whenDone(p), triesText(p)].filter(Boolean).join(", "));
  const moodOf = (p) => (p.mark === null ? "" : p.good ? "good" : "bad");

  // Projets terminés à montrer, selon les réglages de la carte : { failed, pool, order }.
  function pickDone(list, o) {
    const best = new Map(); // le même projet peut exister dans deux cursus : une seule ligne
    for (const p of list) {
      if (!p.good && !o.failed) continue;
      const key = `${p.name} ${p.at ? midnight(p.at) : ""} ${p.mark}`;
      if (!best.has(key) || best.get(key).stars < p.stars) best.set(key, p);
    }
    const all = [...best.values()];
    const main = all.filter((p) => !p.pool);
    const kept = o.pool || !main.length ? all : main;
    const byName = (a, b) => a.name.localeCompare(b.name, "en", { numeric: true });
    const orders = { mark: (a, b) => b.mark - a.mark || b.stars - a.stars || byName(a, b), name: byName };
    return kept.sort(orders[o.order] ?? ((a, b) => b.at - a.at || byName(a, b)));
  }

  // ---------- Compteurs ----------
  function readCountdown(options) {
    const at = options.date ? new Date(`${options.date}T00:00`).getTime() : NaN;
    if (Number.isNaN(at)) return null;
    const from = options.from || midnight();
    const left = daysUntil(at);
    return {
      left, at,
      label: options.label || day(at, { day: "numeric", month: "long" }),
      part: at > from ? part(((midnight() - from) / (at - from)) * 100) : 100,
      small: left < 0 ? `day${left === -1 ? "" : "s"} ago` : `day${left === 1 ? "" : "s"} left`,
    };
  }

  // Minuteur : saved est { end } quand il tourne, { left } en pause, rien au départ.
  function timerOf(saved, options) {
    const length = (Number(options.minutes) || 25) * 6e4;
    const left = Math.max(0, saved?.end ? saved.end - Date.now() : saved?.left ?? length);
    return { length, left, running: Boolean(saved?.end) && left > 0 };
  }
  function digits(ms) {
    const seconds = Math.ceil(ms / 1000);
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  }

  I42.cardMath = {
    DAY, part, plural, number, day, midnight, clock, whenText, minutesLate, dueText, dayTitle, byDay, stampOf, evalOf, eventTime,
    weekOf, total, whenDone, triesText, noteOf, moodOf, pickDone, readCountdown, timerOf, digits,
  };
})();
