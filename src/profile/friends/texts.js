// Amis : les durées et les phrases (« Offline for 3 days »).
// Aucun accès au document : ce fichier se charge aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const MINUTE = 6e4;

  function duration(ms) {
    const minutes = Math.max(0, Math.floor(ms / MINUTE));
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    const days = Math.floor(minutes / 1440);
    return `${days} day${days === 1 ? "" : "s"}`;
  }
  const midnight = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

  // info : ce qu'on sait d'une personne, { photo, online, host, begin, at, left, day, minutes, dayAt }.
  function offline(info) {
    if (info.left) return `Offline for ${duration(Date.now() - info.left)}`;
    if (info.day === "") return "Offline for over 3 months";
    if (!info.day) return "Offline";
    const [y, m, d] = info.day.split("-").map(Number);
    const days = Math.round((midnight(new Date()) - new Date(y, m - 1, d)) / 864e5);
    if (days <= 0) return "Offline, here earlier today";
    return days === 1 ? "Offline since yesterday" : `Offline for ${days} days`;
  }
  const since = (info) => duration(Date.now() - Date.parse(info.begin));

  // Les connectés d'abord, puis les derniers partis.
  const lastSeen = (info) => info.left || (info.day ? Date.parse(info.day) : 0);
  const order = (infos) => (a, b) => {
    const [x, y] = [infos[a] ?? {}, infos[b] ?? {}];
    return Number(Boolean(y.online)) - Number(Boolean(x.online))
      || (x.online ? Date.parse(x.begin) - Date.parse(y.begin) : lastSeen(y) - lastSeen(x))
      || a.localeCompare(b);
  };

  I42.friendList = { duration, offline, since, order };
})();
