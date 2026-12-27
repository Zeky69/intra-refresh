// Bannières dessinées : ce qu'elles racontent (login, niveau, projets, logtime, milestone) et les calculs de place.
// Les calculs (I42.coverMath) n'ont pas besoin de page : ils se chargent aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

  // ---------- Hasard toujours pareil ----------
  // Le même texte donne toujours la même suite : la même personne a toujours le même dessin.
  const seedOf = (text) => [...String(text)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7);
  function randomOf(text) {
    let seed = seedOf(text);
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Logtime ----------
  // Heures des derniers jours, du plus ancien à aujourd'hui.
  function lastDays(stats, count, now = new Date()) {
    return Array.from({ length: count }, (_, i) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (count - 1 - i));
      return (stats?.[I42.dayKey(date)] ?? 0) / 60;
    });
  }
  // Les dernières semaines, du lundi au dimanche, la semaine en cours à la fin.
  function lastWeeks(stats, count, now = new Date()) {
    const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6 - ((now.getDay() + 6) % 7));
    const days = lastDays(stats, count * 7, sunday);
    return Array.from({ length: count }, (_, i) => days.slice(i * 7, i * 7 + 7));
  }
  // Pas encore d'heures : des jours inventés, plus calmes, tirés du login.
  function calmDays(login, count) {
    const random = randomOf(`${login} days`);
    return Array.from({ length: count }, (_, i) => (random() < 0.25 ? 0.4 : 1.5 + random() * 3.5) * (0.75 + 0.25 * Math.sin(i / 6)));
  }

  // ---------- Projets et milestone ----------
  // Projets validés, du premier au dernier. Le site ne donne pas toujours la date : l'ordre reçu (du plus récent au plus ancien) fait alors foi.
  const inOrder = (list) => list.map((p, i) => ({ ...p, i })).filter((p) => p.good && p.mark !== null)
    .sort((a, b) => (a.at || 0) - (b.at || 0) || b.i - a.i).map(({ name, mark, stars = 0 }) => ({ name, mark, stars }));

  // Où va la carte d'embarquement : le milestone en cours, sinon le niveau suivant.
  function tripOf({ track, due, level }) {
    const step = track && track.at >= 0 ? track.steps[track.at] : null;
    if (step) return { code: `M${step.n}`, name: `Milestone ${step.n}`, date: track.due ?? due ?? null };
    if (track) return { code: "42", name: "Common Core done", date: null };
    if (due) return { code: "M+1", name: "Next milestone", date: due };
    if (level !== null && level !== undefined) return { code: `L${Math.floor(level) + 1}`, name: `Level ${Math.floor(level) + 1}`, date: null };
    return { code: "42", name: "Common Core", date: null };
  }
  // « Mulhouse » : MUL. « Le Havre » : LEH. Sans campus : 42.
  const campusCode = (campus) => String(campus ?? "").normalize("NFD").replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase() || "42";

  // Le profil écrit en C. Chaque ligne : [retrait, texte].
  function sourceOf({ login, level, coalition, trip, projects }) {
    const me = login.replace(/\W/g, "_").replace(/^(?=\d)/, "_") || "student";
    const quote = (text) => `"${String(text).replace(/["\\]/g, "")}"`;
    const last = projects?.at(-1);
    return [
      [0, '#include "cursus.h"'], [0, ""], [0, "int main(void)"], [0, "{"], [1, `t_student ${me};`], [0, ""],
      ...(level === null || level === undefined ? [] : [[1, `${me}.level = ${level.toFixed(2)};`]]),
      ...(coalition ? [[1, `${me}.coalition = ${quote(coalition)};`]] : []),
      ...(last ? [[1, `${me}.projects = ${projects.length};`], [1, `${me}.last = ${quote(last.name)};`]] : []),
      [1, `while (!${me}.${/^M\d/.test(trip.code) ? `milestone_${trip.code.slice(1)}` : "done"})`], [2, `code(&${me});`], [1, "return (42);"], [0, "}"],
    ];
  }

  // ---------- Place ----------
  // zones : les rectangles occupés par le contenu de la bannière, { x, y, w, h }.
  const hits = (zones, x, y, w, h, gap = 0) =>
    zones.some((z) => x < z.x + z.w + gap && x + w > z.x - gap && y < z.y + z.h + gap && y + h > z.y - gap);
  // Le plus grand vide où tient un objet de cette forme : { x, y, w, h, scale }, scale = 1 à la taille demandée.
  // enough : au-delà de cette échelle, on préfère un vide plus à droite à un vide plus grand.
  function roomFor(zones, width, height, shape, { gap = 16, enough = Infinity } = {}) {
    const STEP = 10;
    const cols = Math.floor((width - gap * 2) / STEP);
    const rows = Math.floor((height - gap * 2) / STEP);
    let best = { x: 0, y: 0, w: 0, h: 0, scale: 0, rank: 0 };
    const tall = new Array(Math.max(0, cols)).fill(0); // cases vides au-dessus de chaque colonne
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        tall[col] = hits(zones, gap + col * STEP, gap + row * STEP, STEP, STEP, gap) ? 0 : tall[col] + 1;
      }
      for (let left = 0; left < cols; left++) {
        for (let right = left, low = Infinity; right < cols && tall[right]; right++) {
          low = Math.min(low, tall[right]);
          const w = (right - left + 1) * STEP;
          const h = low * STEP;
          const scale = Math.min(w / shape.w, h / shape.h);
          const rank = Math.min(scale, enough);
          if (rank > best.rank + 1e-6 || (rank > best.rank - 1e-6 && gap + left * STEP > best.x)) {
            best = { x: gap + left * STEP, y: gap + (row - low + 1) * STEP, w, h, scale, rank };
          }
        }
      }
    }
    return best;
  }

  // Regroupe les textes voisins en blocs : l'ombre qui les porte a des bords simples.
  function blocksOf(zones, padX, padY) {
    const area = (z) => z.w * z.h;
    const list = zones.filter((z) => !z.solid).map((z) => ({ x: z.x - padX, y: z.y - padY, w: z.w + padX * 2, h: z.h + padY * 2 }));
    for (let i = 0; i < list.length; i++) {
      for (let j = 0; j < list.length; j++) {
        if (i === j) continue;
        const [a, b] = [list[i], list[j]];
        const [x, y] = [Math.min(a.x, b.x), Math.min(a.y, b.y)];
        const both = { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
        if (area(both) > (area(a) + area(b)) * 1.12) continue;
        list[i] = both;
        list.splice(j, 1);
        [i, j] = [0, -1];
      }
    }
    return list;
  }

  I42.coverMath = { clamp, seedOf, randomOf, lastDays, lastWeeks, calmDays, inOrder, tripOf, campusCode, sourceOf, hits, roomFor, blocksOf };

  // ---------- Lecture de la page ----------
  let campus; // le tien, retenu par intra/coalition.js
  function readCampus(mine) {
    const here = I42.dom.$(".profile-infos-item .icon-location")?.parentElement.textContent.trim();
    if (here) return here;
    if (!mine) return "";
    if (campus === undefined) {
      campus = "";
      chrome.storage.local.get({ campus: "" }, (local) => { campus = local.campus; I42.scan(); });
    }
    return campus;
  }
  // Minutes par jour. undefined : pas encore là. Rien n'est demandé si le calendrier du site est en train de le faire.
  function readLogtime(mine) {
    if (I42.logtime) return I42.logtime;
    const asking = I42.state.calendar && I42.dom.$("#user-locations[data-url]");
    return (!asking && mine && I42.cardData.logtimeOfMe()) || undefined;
  }

  // needs : ce que le dessin utilise ("days", "projects", "trip"). Le reste n'est pas lu, donc jamais demandé au site.
  function read(banner, needs) {
    const { $, $$ } = I42.dom;
    const mine = I42.onMyProfile();
    const text = (node) => node?.textContent.trim() ?? "";
    const login = $(".login[data-login]", banner)?.dataset.login || (location.pathname === "/" ? I42.myLogin() : I42.page.loginInPath());
    const source = $(".progress-container:not(.hidden) .on-progress", banner) ?? $(".on-progress", banner);
    const d = {
      login, name: text($(".name", banner)) || login, level: source ? I42.level(text(source)) : null,
      coalition: $$(".coalition-name .coalition-span", banner).map(text).find(Boolean) ?? "",
      wait: false, days: null, projects: [], trip: null, campus: "", seat: "",
    };
    if (needs.includes("days")) {
      const stats = readLogtime(mine);
      d.wait ||= !stats;
      d.days = stats && Object.values(stats).some((n) => n > 0) ? stats : null;
    }
    if (needs.includes("projects")) {
      const list = I42.cardData.doneProjects({ failed: false, pool: false });
      d.wait ||= !Array.isArray(list);
      if (Array.isArray(list)) d.projects = inOrder(list);
    }
    if (needs.includes("trip")) {
      const track = I42.track();
      d.wait ||= !track;
      d.trip = tripOf({ track, due: I42.format.parseDate(I42.page.goalDate("milestone")), level: d.level });
      d.campus = readCampus(mine);
      d.seat = text($(".location.i42-here .user-poste-infos", banner));
    }
    // L’heure ou le mois : le dessin se refait quand ils changent.
    if (needs.includes("hour")) d.now = I42.lands.now();
    if (needs.includes("month")) d.now = { month: I42.lands.now().month };
    return d;
  }

  // Les heures à dessiner : les vraies, ou celles du hasard quand il n'y en a pas.
  const weeksOf = (d, count) => {
    if (d.days) return lastWeeks(d.days, count);
    const calm = calmDays(d.login, count * 7);
    return Array.from({ length: count }, (_, i) => calm.slice(i * 7, i * 7 + 7));
  };
  const daysOf = (d, count) => (d.days ? lastDays(d.days, count) : calmDays(d.login, count));

  // Un groupe qui ne fait que glisser, posé sur sa propre feuille : la carte graphique la déplace, rien n'est repeint.
  // La feuille est coupée au plus juste (x, y, w, h) : tout ce qui se verra pendant le trajet, rien de plus.
  // Un <div>, pas un <svg> : Chrome ne confie pas à la carte graphique un « translate » posé sur du SVG, et remet son texte en page à chaque image.
  function lift(node, { x, y, w, h }) {
    const [name, style] = ["class", "style"].map((key) => { const value = node.getAttribute(key) ?? ""; node.removeAttribute(key); return value; });
    const [left, top, wide, high] = [Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h)];
    const sheet = I42.dom.el("div", name);
    sheet.style.cssText = `left:${left}px;top:${top}px;width:${wide}px;height:${high}px;${style}`;
    sheet.append(I42.dom.svg("svg", { viewBox: `${left} ${top} ${wide} ${high}`, width: wide, height: high }, [node]));
    return sheet;
  }

  I42.covers = { draw: {}, read, weeksOf, daysOf, lift };
})();
