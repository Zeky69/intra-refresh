// Calculs sans page : durées, dates, niveaux et XP, lecture des réponses du site. Se charge aussi dans Node (tests/unit/).
(() => {
  const I42 = (globalThis.I42 ??= {});
  const MINUTE = 6e4;
  const HOUR = 36e5;
  const DAY = 864e5;

  // ---------- Durées ----------
  // 125 minutes : « 2h05 ».
  const hours = (minutes) => `${Math.floor(minutes / 60)}h${String(Math.round(minutes) % 60).padStart(2, "0")}`;
  // « 12 min », « 3 h 05 », « 2 days ».
  function duration(ms) {
    const minutes = Math.max(0, Math.floor(ms / MINUTE));
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    return plural(Math.floor(minutes / 1440), "day");
  }
  // Âge d'une notification : « now », « 5 h », « 3 d », puis la date.
  function age(date, now = Date.now()) {
    const past = (now - date) / HOUR;
    if (Number.isNaN(past)) return "";
    if (past < 1) return "now";
    if (past < 24) return `${Math.floor(past)} h`;
    return past < 168 ? `${Math.floor(past / 24)} d` : shortDate(date);
  }
  // Logtime du site, { "2026-01-31": "05:12:00" }, en minutes par jour.
  const readStats = (stats) => Object.fromEntries(Object.entries(stats).map(([day, time]) => {
    const [h, m] = String(time).split(":").map(Number);
    return [day, h * 60 + m || 0];
  }));

  // ---------- Dates ----------
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = () => new Date().setHours(0, 0, 0, 0);
  const shortDate = (date) => date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const showDate = (time) => new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  // « 14/01/2027 » vers une date locale.
  function parseDate(text) {
    const [, d, m, y] = text?.match(/(\d{2})\/(\d{2})\/(\d{4})/) ?? [];
    return y ? new Date(y, m - 1, d).getTime() : null;
  }

  // ---------- Textes ----------
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const number = (n) => Math.round(n).toLocaleString("en-US");
  // « For Exam Rank 02, Exam Rank 03 and Exam Rank 04. » : « For Exam Rank 02, 03, 04 ».
  function compactExams(text) {
    const names = text.replace(/^For /, "").split(/,|\band\b/).map((exam) => exam.trim().replace(/\.$/, ""));
    const exams = [...new Set(names.filter(Boolean))];
    const ranks = exams.map((exam) => exam.match(/^Exam Rank (\d+)$/)?.[1]);
    return `For ${ranks.every(Boolean) ? `Exam Rank ${ranks.join(", ")}` : exams.join(", ")}`;
  }

  // ---------- Niveaux et XP ----------
  // XP totale pour atteindre chaque niveau du cursus 42 (n° 21), table publique de l'API 42.
  const LEVELS = [
    0, 462, 2688, 5885, 11777, 29217, 46255, 63559, 74340, 85483, 95000, 105630, 124446, 145782, 169932, 197316, 228354, 263508,
    303366, 348516, 399672, 457632, 523320, 597786, 682164, 777756, 886074, 1008798, 1147902, 1305486, 1484070,
  ];
  function levelToXp(level) {
    const n = Math.floor(level);
    return LEVELS[n + 1] === undefined ? LEVELS.at(-1) : LEVELS[n] + (LEVELS[n + 1] - LEVELS[n]) * (level - n);
  }
  // « level 7 - 42% » : 7.42.
  function parseLevel(text) {
    const [, level, part] = text.match(/(\d+)\D+(\d{1,3})\s*%/) ?? [];
    return level ? Number(level) + Math.min(100, Number(part)) / 100 : null;
  }

  // ---------- Skills ----------
  // Le site répond [{ id, name, lvl: 6, percent: 54 }], soit 6.54. Tout autre couple nom / niveau est accepté, sinon le radar reste.
  const num = (v) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN);
  function skillPair(item) {
    if (!item || typeof item !== "object") return null;
    const values = Array.isArray(item) ? item : Object.entries(item).filter(([key]) => !/(^|_)id$/.test(key)).map(([, v]) => v);
    const name = item.name ?? item.label ?? values.find((v) => typeof v === "string" && Number.isNaN(num(v)));
    const level = item.lvl !== undefined
      ? num(item.lvl) + (num(item.percent) || 0) / 100
      : num(item.level ?? item.value ?? item.y ?? values.find((v) => !Number.isNaN(num(v))));
    return typeof name === "string" && Number.isFinite(level) ? [name, level] : null;
  }
  function parseSkills(data) {
    if (!data || typeof data !== "object") return [];
    if (Array.isArray(data)) return data.map(skillPair).filter(Boolean);
    if (Array.isArray(data.categories)) {
      const values = data.data ?? data.values ?? data.series?.[0]?.data ?? [];
      return data.categories.map((name, i) => skillPair([name, values[i]?.y ?? values[i]])).filter(Boolean);
    }
    for (const value of Object.values(data)) {
      const found = parseSkills(value);
      if (found.length) return found;
    }
    return Object.entries(data).map(skillPair).filter(Boolean);
  }

  I42.format = {
    MINUTE, HOUR, DAY, LEVELS,
    hours, duration, age, readStats,
    dayKey, today, shortDate, showDate, parseDate,
    plural, number, compactExams,
    levelToXp, parseLevel, parseSkills,
  };
  // Raccourcis utilisés par les cartes (src/cards/, src/board/).
  Object.assign(I42, { hours, dayKey, readStats, levelToXp, level: parseLevel });
})();
