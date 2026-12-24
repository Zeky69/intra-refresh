// Holy Graph (projects.intra.42.fr/projects/graph) : les mêmes projets, avec leur nom toujours lisible, dans le cadre de la carte des clusters.
// Mêmes places que le site, sur de vrais cercles. L'apparence se règle dans le panneau « Customize graph » (CHOICES).
// Le tronc commun suit la version de ton cursus, comme sur le site : le nouveau (« 42next ») ou l'ancien.
// Uniquement des lectures, avec ta session. Le graphe d'origine reste dans la page : il revient si la lecture échoue ou si l'extension est coupée.
(() => {
  if (!/^\/projects\/graph\/?$/.test(location.pathname)) return;
  const root = document.documentElement;
  const CACHE = "i42-graph";
  const NS = "http://www.w3.org/2000/svg";
  const MAX_ZOOM = 30;
  const WAIT = 25e3;
  // Dans l'ordre où l'on tabule d'un projet à l'autre.
  const STATES = [["in_progress", "In progress"], ["available", "Available"], ["fail", "Failed"], ["done", "Done"], ["not_recommended", "Not recommended"], ["unavailable", "Locked"]];
  const ON_TOP = ["in_progress", "done", "fail", "available", "not_recommended", "unavailable"]; // deux projets à la même place : lequel est dessiné
  const KINDS = { piscine: "Piscine", exam: "Exam", rush: "Rush" };

  function el(tag, className, content, attributes) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    return node;
  }
  function shape(tag, attributes, children = []) {
    const node = document.createElementNS(NS, tag);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    node.append(...children);
    return node;
  }
  const simple = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const labelOf = (state) => STATES.find(([key]) => key === state)?.[1] ?? "Other";
  const linkOf = (p) => `/projects/${encodeURIComponent(p.slug)}`;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Données ----------
  let store = { login: "", picked: "", lists: {} };
  try { store = { ...store, ...JSON.parse(localStorage.getItem(CACHE)) }; } catch {}
  const save = () => { try { localStorage.setItem(CACHE, JSON.stringify(store)); } catch {} };
  let campus = "";
  let cursus = []; // [numéro, nom]
  let layers = []; // [nom, Set(project_id)]

  // ---------- Tronc commun ----------
  // Ces places ne sont pas dans les données : le script du site les écrit pour chaque version du cursus, un anneau par ligne.
  // "a" : un projet ; "a|b" : les deux versions du même, la seconde prend la place si elle seule est faite ;
  // { any } : un au choix ; { all } : des modules autour d'un point ; kind : exam ou big.
  const CENTER = 3000;
  const CORE = 1000; // rayon du tronc commun
  const exam = (n, next) => ({ kind: "exam", slug: next ? `42next-exam-rank-0${n}|exam-rank-0${n}` : `exam-rank-0${n}|42next-exam-rank-0${n}` });
  const modules = (name, ...ids) => ({ all: ids.map((id) => `${name}-module-${id}`) });
  const last = (next) => [50, { kind: "big", slug: "ft_transcendence" }, "42_collaborative_resume", exam(6, next)];
  const TRUNKS = { 21: {
    "42next": [
      [0, "42cursus-libft"],
      [0, "42cursus-get_next_line", "42cursus-ft_printf", "42next-push_swap|42cursus-push_swap"],
      [75, "42next-born2beroot|born2beroot", exam(2, true), modules("python", "00", "01", "02", "03", "04"), modules("python", "05-bis", "06-bis", "09", "10"), modules("python", "05", "06", "07", "08"), "a-maze-ing"],
      [-65, exam(3, true), "codexion", "fly-in", "call-me-maybe"],
      [150, exam(4, true), "rag-against-the-machine", "pac-man", "netpractice"],
      [-150, exam(5, true), { any: ["agent-smith", "tree_nity"] }, "the-answer-protocol", "inception"],
      last(true),
    ],
    default: [
      [0, "42cursus-libft"],
      [0, "42cursus-get_next_line", "42cursus-ft_printf", "born2beroot|42next-born2beroot"],
      [75, { any: ["42cursus-fract-ol", "42cursus-fdf", "so_long"] }, { any: ["minitalk", "pipex"] }, "42cursus-push_swap|42next-push_swap", "ft_server", exam(2)],
      [-65, "42cursus-philosophers", "42cursus-minishell", exam(3)],
      [150, modules("cpp", "00", "01", "02", "03", "04"), { any: ["minirt", "cub3d"] }, "netpractice", exam(4)],
      [-150, { any: ["webserv", "ft_irc"] }, modules("cpp", "05", "06", "07", "08", "09"), "inception", exam(5)],
      last(false),
    ],
  } };
  const VERSIONS = [["42next", "New common core"], ["default", "Old common core"]];
  let quest = ""; // version donnée par la page, "" si elle n'en dit rien
  let version = ""; // version choisie dans la page ouverte, "" = la tienne
  const begun = (p) => p?.state === "done" || p?.state === "fail" || p?.state === "in_progress";
  const slugsOf = (circles) => new Set(circles.flat().flatMap((item) => (typeof item === "number" ? [] : item.any ?? item.all ?? [item.slug ?? item])).map((slug) => slug.split("|")[0]));
  function mine(list, trunk) {
    if (Object.hasOwn(trunk, quest)) return quest;
    // La page ne dit rien : la version dont tu as commencé le plus de projets.
    const [fresh, old] = ["42next", "default"].map((key) => slugsOf(trunk[key]));
    const count = (own, other) => list.filter((p) => begun(p) && own.has(p.slug) && !other.has(p.slug)).length;
    return count(fresh, old) > count(old, fresh) ? "42next" : "default";
  }

  const inCore = (x, y) => Math.hypot(x - CENTER, y - CENTER) <= CORE + 0.5;
  // Un trait qui entre dans le tronc commun s'arrête à son bord.
  function cut([ax, ay], [bx, by]) {
    const dx = bx - ax, dy = by - ay, a = dx * dx + dy * dy, b = 2 * (dx * (ax - CENTER) + dy * (ay - CENTER));
    const t = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * ((ax - CENTER) ** 2 + (ay - CENTER) ** 2 - CORE ** 2)))) / (2 * a);
    return [ax + t * dx, ay + t * dy];
  }

  // Projets de ce cursus, rangés comme le site le fait pour cette version. Hors tronc commun, les données suffisent.
  function arrange(list) {
    const trunk = TRUNKS[store.picked];
    if (!trunk) return { list, rings: null, version: "" };
    const key = version || mine(list, trunk);
    const known = new Map(list.map((p) => [p.slug, p]));
    const seats = new Map(); // projet -> sa place
    const covered = new Set(); // l'autre version d'un projet déjà montré
    const at = (angle, radius, from = { x: CENTER, y: CENTER }) => ({ x: from.x + Math.sin(angle) * radius, y: from.y + Math.cos(angle) * radius });
    const seat = (slug, place, form, more) => {
      const [own, twin] = slug.split("|").map((one) => known.get(one));
      const p = twin && (twin.state === "done" || twin.state === "fail") && (!own || own.state === "available" || own.state === "unavailable") ? twin : own;
      for (const one of [own, twin]) if (one && one !== p) covered.add(one);
      if (!p) return null;
      seats.set(p, { ...place, ...more, form, by: [], ...(form === "exam" ? { kind: "exam" } : {}) });
      return p;
    };
    const rings = trunk[key].map(([start, ...items], i) => {
      const radius = (CORE * i) / (trunk[key].length - 1);
      let total = 0;
      let made = 0;
      const tally = (all) => { for (const p of all) if (p) { total++; made += Number(p.state === "done"); } };
      const full = items.map((item, n) => {
        const angle = (start * Math.PI) / 180 + (2 * Math.PI * n) / items.length;
        if (item.all) {
          const all = item.all.map((slug, k) => seat(slug, at(Math.PI / 5 + (2 * Math.PI * k) / item.all.length, 75, at(angle, radius)), "module", { ring: radius, angle, group: `${i}-${n}` }));
          tally(all);
          return all.every((p) => !p || p.state === "done");
        }
        if (item.any) {
          const gap = 2 * Math.asin(50 / radius);
          const all = item.any.map((slug, k) => seat(slug, at(angle + (k - (item.any.length - 1) / 2) * gap, radius), "", { ring: radius, angle: angle + (k - (item.any.length - 1) / 2) * gap }));
          const chosen = all.find((p) => p?.state === "done");
          if (chosen) for (const p of all) if (p && p !== chosen) seats.get(p).state = "unavailable"; // un seul suffit
          tally([chosen ?? all.find(Boolean)]);
          return Boolean(chosen) || !all.some(Boolean);
        }
        const p = seat(item.slug ?? item, at(angle, radius), item.kind ?? "", { ring: radius, angle });
        tally([p]);
        return !p || p.state === "done"; // absent de ton campus : ne compte pas
      });
      return { x: CENTER, y: CENTER, r: radius, done: full.every(Boolean), share: total ? made / total : 1 };
    }).slice(1);
    const placed = list.flatMap((p) => {
      if (seats.has(p)) return [{ ...p, ...seats.get(p) }];
      if ((p.x || p.y) && !inCore(p.x, p.y)) {
        return [{ ...p, by: p.by.flatMap((link) => {
          const [a, b] = link.points;
          if (!a || !b || (a[0] === b[0] && a[1] === b[1])) return []; // sans longueur : le site ne montre rien
          const inside = [inCore(...a), inCore(...b)];
          return inside[0] && inside[1] ? [] : [{ ...link, points: inside[1] ? [a, cut(a, b)] : inside[0] ? [cut(b, a), b] : link.points }];
        }) }];
      }
      if (covered.has(p)) return []; // l'autre version, faite, est déjà dans les anneaux
      if (!p.x && !p.y) return [p];
      // Projet de l'autre version : le site le cache. On ne garde, sous le graphe, que ceux que tu as commencés.
      return begun(p) && !covered.has(p) ? [{ ...p, x: 0, y: 0 }] : [];
    });
    return { list: placed, rings, version: key };
  }

  const point = (value) => {
    const [x, y] = Array.isArray(value) ? value : [value?.x, value?.y];
    return Number.isFinite(+x) && Number.isFinite(+y) && x !== null && y !== null ? [+x, +y] : null;
  };
  function tidy(p) {
    const time = String(p.duration ?? "");
    return {
      id: p.id, project: p.project_id, name: String(p.name).trim(), slug: String(p.slug), state: String(p.state ?? ""), kind: String(p.kind ?? ""),
      mark: p.final_mark ?? null, xp: Number(p.difficulty) || 0, time: /[1-9]|^(about )?(an?|half)\b/.test(time) ? time.replace(/^about /, "") : "",
      x: Number(p.x) || 0, y: Number(p.y) || 0, rules: String(p.rules ?? ""), about: String(p.description ?? "").trim().slice(0, 260),
      by: (Array.isArray(p.by) ? p.by : []).map((link) => ({ parent: link?.parent_id ?? null, points: (Array.isArray(link?.points) ? link.points : []).map(point).filter(Boolean) })),
    };
  }
  async function read(id) {
    const answer = await fetch(`/project_data.json?cursus_id=${id}&campus_id=${campus}`, { credentials: "same-origin", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(WAIT) });
    if (!answer.ok) throw answer.status;
    const list = await answer.json();
    if (!Array.isArray(list)) throw 0;
    return list.filter((p) => p && p.name && p.slug).map(tidy);
  }

  // ---------- Plan ----------
  const ORBITS = { first_internship: 1000, second_internship: 2200 }; // un stage est posé sur son propre anneau
  const boxOf = (spots, margin) => {
    const x0 = Math.min(...spots.map((s) => s.x - s.w)) - margin, x1 = Math.max(...spots.map((s) => s.x + s.w)) + margin;
    const y0 = Math.min(...spots.map((s) => s.y - s.h)) - margin, y1 = Math.max(...spots.map((s) => s.y + s.h)) + margin;
    return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  };
  const away = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------- Réglages du graphe ----------
  // [clé, titre, [valeur, texte]…] : la première valeur est celle par défaut.
  const CHOICES = [
    ["names", "Project names", ["in", "Inside"], ["out", "Outside"], ["off", "Hidden"]],
    ["sign", "In the circles", ["none", "Nothing"], ["icon", "Icon"], ["mark", "Mark"]],
    ["colors", "Branch colours", ["off", "Off"], ["on", "On"]],
    ["rings", "Rings", ["fill", "Fill up"], ["whole", "When done"], ["off", "Hidden"]],
    ["steps", "Milestone labels", ["on", "On"], ["off", "Off"]],
    ["circles", "Circle size", ["m", "Medium"], ["s", "Small"], ["l", "Large"]],
    ["text", "Text size", ["s", "Small"], ["m", "Medium"], ["l", "Large"]],
    ["back", "Background", ["shade", "Shaded"], ["plain", "Plain"], ["dots", "Dots"], ["stars", "Stars"]],
    ["around", "Around the core", ["on", "All projects"], ["off", "Nothing"]],
  ];
  const SHOWN = { circles: ["s", "m", "l"] }; // ordre à l'écran quand la valeur par défaut est au milieu
  const TINTS = [["", "Your accent colour"], ["#00babc", "42 cyan"], ["#6ea8fe", "Blue"], ["#b794f6", "Purple"], ["#f08fb4", "Pink"], ["#f2a65a", "Orange"], ["#8fce7e", "Green"]];
  const READY = [
    ["Default", {}],
    ["Names outside", { names: "out", sign: "icon", text: "m" }],
    ["Like the intra", { text: "m", rings: "whole", steps: "off", back: "plain", tint: "#00babc" }],
    ["Colourful", { names: "out", sign: "icon", text: "m", colors: "on" }],
    ["Marks", { names: "out", sign: "mark", text: "m", circles: "l" }],
    ["Constellation", { names: "out", text: "m", circles: "s", rings: "whole", steps: "off", back: "stars" }],
  ];
  const cleanLook = (saved) => {
    const out = {};
    for (const [key, , ...values] of CHOICES) out[key] = values.some(([value]) => value === saved?.[key]) ? saved[key] : values[0][0];
    out.tint = /^#[\da-f]{6}$/i.test(saved?.tint) ? saved.tint.toLowerCase() : "";
    return out;
  };
  const usual = cleanLook({});
  let look = usual;
  // Seulement ce qui change du dessin par défaut.
  const chosen = () => Object.fromEntries(Object.entries(look).filter(([key, value]) => value !== usual[key]));
  const loaded = new Promise((done) => {
    try { chrome.storage.sync.get({ holy: null }, ({ holy } = {}) => { look = cleanLook(holy); done(); }); } catch { done(); }
  });

  // ---------- Dessin ----------
  // Les ronds restent où le site les met, sur de vrais cercles. Le nom se pose à côté, là où il ne couvre rien.
  const SIZE = { s: 0.74, m: 1, l: 1.2 };
  const TEXT = { s: 31, m: 36, l: 42 };
  const PALETTE = ["#e07a72", "#e6ac55", "#8fc97a", "#58c4a8", "#6fa6ee", "#c394e0", "#e58fb0", "#c9c062"];
  let pen = document.createElement("canvas").getContext("2d");
  let font = "";
  const widths = new Map(); // mesurer un texte coûte cher : une seule fois par texte et par police
  const long = (text, size) => {
    const key = `${font}|${text}`;
    if (!widths.has(key)) { pen.font = `600 100px ${font || "sans-serif"}`; widths.set(key, pen.measureText(text).width / 100); }
    return widths.get(key) * size;
  };
  const faceOf = (family) => `600 100px ${(family || "sans-serif").split(",")[0]}`;
  // Police pas encore chargée : les mesures seraient fausses. On redessine dès qu'elle arrive.
  let stale = false; // copie gardée affichée parce que la lecture a échoué : le dire tant qu'elle est là
  function awaitFont() {
    const face = faceOf(font); // la première seulement : une police de secours du site qui échoue ferait tout échouer
    if (document.fonts.check(face)) return;
    document.fonts.load(face).then(() => { if (!document.fonts.check(face)) return; widths.clear(); pen = document.createElement("canvas").getContext("2d"); if (plan?.raw) show(plan.raw); }, () => {});
  }
  // Coupe un nom en lignes qui tiennent dans une largeur : aux espaces, après « _ » ou « - », et dans un rond avant une majuscule.
  function wrap(name, size, width, tight) {
    const out = [""];
    const words = name.replace(/\s+/g, " ").match(/[^ _-]*[ _-]+|[^ _-]+/g) ?? [name];
    for (const piece of tight ? words.flatMap((word) => word.split(/(?<=[a-z])(?=[A-Z])/)) : words) {
      if (out.at(-1) && long((out.at(-1) + piece).trim(), size) > width) out.push(piece); else out[out.length - 1] += piece;
    }
    return out.map((line) => line.trim()).filter(Boolean);
  }
  const over = (a, b, gap = 0) => { const x = a.w + b.w + gap - Math.abs(a.x - b.x), y = a.h + b.h + gap - Math.abs(a.y - b.y); return x > 0 && y > 0 ? x * y : 0; };
  const stateOf = (p) => (STATES.some(([key]) => key === p.state) ? p.state : "unavailable");
  const SIGNS = { done: "M-.62 .05 L-.19 .49 L.63 -.41", fail: "M-.46 -.46 L.46 .46 M.46 -.46 L-.46 .46", in_progress: "M0 -.72 A.72 .72 0 0 1 0 .72 Z" };
  const round = (value) => +value.toFixed(1);

  // Forme d'un projet : w et h sont la moitié de sa largeur et de sa hauteur.
  function outline(spot, inner) {
    const { form, kind } = spot.p;
    const k = SIZE[look.circles];
    const inside = look.names === "in";
    const pill = form === "exam" || kind === "rush";
    if (form === "module") spot.r = inside ? Math.min(38, 36 * k) : Math.min(28, 25 * k);
    else if (inside) spot.r = form === "big" ? 100 : 72 + (k - 1) * (k > 1 ? 24 : 40);
    else spot.r = (form === "big" ? 75 : inner ? 48 : { exam: 56, big_project: 50, part_time: 90 }[kind] ?? 40) * k; // mêmes proportions que le site
    // Rectangles du site : 180 × 60 pour une piscine, 120 × 60 pour un examen du tronc commun ou un rush.
    spot.slab = !inner && (kind === "piscine" || kind === "rush") && look.names !== "off";
    if (spot.slab) {
      const size = TEXT[look.text] * 0.92;
      const icon = heart(spot.p) ? size * 1.1 : 0;
      const text = spot.p.name;
      Object.assign(spot, { r: 34, text: [text], size, step: 0, icon, w: long(text, size) / 2 + 24 + icon / 2, h: 36 * k, corner: kind === "rush" ? 31 * k : 12 });
      return;
    }
    const flat = form !== "module" && (kind === "piscine" ? [90, inside ? 40 : 31] : pill ? (inside ? [94, 43] : [62, 32]) : null);
    [spot.w, spot.h] = flat ? flat.map((side) => side * (inside ? 1 : k)) : [spot.r, spot.r];
    spot.corner = !flat ? 0 : kind === "piscine" ? 12 : spot.h * 0.86; // 0 : un rond
  }
  // Ce qui se dessine au milieu de la forme : un signe, une note ou rien.
  function heart(p) {
    const state = stateOf(p);
    if (look.sign === "none") return null;
    if (look.sign === "mark" && p.mark !== null && state !== "in_progress") return { text: String(p.mark) };
    return look.sign === "icon" || state === "in_progress" ? (SIGNS[state] ? { path: SIGNS[state] } : null) : null;
  }
  // Nom dans la forme : la plus grande taille qui y tient.
  function inscribe(spot) {
    const { w, h, corner } = spot;
    const room = (y) => (corner ? (Math.abs(y) < h ? w * 2 - 22 : 0) : 2 * Math.sqrt(Math.max(0, h * h - y * y)) - 9);
    for (const top of heart(spot.p) && !corner ? [true, false] : [false]) {
      for (let size = TEXT[look.text]; size >= (top ? 19 : 15); size--) {
        let best = null;
        for (let width = w * 2; width > size; width -= 6) {
          const text = wrap(spot.p.name, size, width, true);
          if (best && text.length > best.text.length) break;
          const step = size * 1.04;
          if (corner && text.length * step > h * 2 - 8) continue;
          const first = top ? Math.max(-h * 0.24 + size * 0.75, size * 0.36 + h * (text.length > 1 ? 0.16 : 0.06) - ((text.length - 1) * step) / 2) : size * 0.35 - ((text.length - 1) * step) / 2;
          // Lignes de longueurs proches : la dernière coupe qui tient est la plus équilibrée.
          if (text.every((line, i) => { const y = first + i * step; return long(line, size) <= Math.min(room(y), room(y - size * 0.72)); })) best = { text, size, first, step, top };
        }
        if (best) return Object.assign(spot, best);
      }
    }
    return Object.assign(spot, { text: wrap(spot.p.name, 15, w * 1.6, true), size: 15, first: 5, step: 16, top: false });
  }
  function caption(spot, size, width = 7.6) {
    spot.size = size;
    spot.text = wrap(spot.p.name, size, size * width);
    // Pas de bout de nom seul sur sa ligne (« 42_ », « 1 »), ni trois lignes si deux suffisent.
    if (spot.text.length > 1 && (spot.text.length > 2 || spot.text.some((line) => line.length < 4))) {
      const wider = wrap(spot.p.name, size, size * (width + 2));
      if (wider.length < spot.text.length) spot.text = wider;
    }
    spot.step = size * 1.1;
    spot.tag = { w: Math.max(...spot.text.map((line) => long(line, size))) / 2 + 3, h: (spot.text.length * spot.step) / 2 };
    return { size, text: spot.text, step: spot.step, tag: spot.tag };
  }
  const beside = (spot, [dx, dy], tag = spot.tag) => ({ ...tag, x: spot.x + dx * (spot.w + tag.w + 9) + (dy && dx ? -dx * (spot.w * 0.9 + 9) : 0), y: spot.y + dy * (spot.h + tag.h + 7) });
  const GROW = [1.42, 230]; // agrandissement autour du tronc commun, et recul vers lui
  const SIDES = [[0, 1], [0, -1], [0.35, 1], [-0.35, 1], [0.35, -1], [-0.35, -1], [1, 0], [-1, 0]];
  // Un trait passe-t-il sur cette boîte ?
  function crosses([a, b], box, gap = 4) {
    let from = 0, to = 1;
    for (const [p, d, mid, half] of [[a.x, b.x - a.x, box.x, box.w + gap], [a.y, b.y - a.y, box.y, box.h + gap]]) {
      if (Math.abs(d) < 0.001) { if (Math.abs(p - mid) > half) return false; continue; }
      const one = (mid - half - p) / d, two = (mid + half - p) / d;
      from = Math.max(from, Math.min(one, two));
      to = Math.min(to, Math.max(one, two));
    }
    return from < to;
  }
  // Les ronds ne bougent plus : le nom va dessous, ou du côté le plus libre s'il couvrirait un voisin ou un trait.
  function settle(spots, taken, size, sizes = [1], lines = []) {
    for (const s of spots) {
      s.forms = sizes.flatMap((k, i) => (i ? [7.6, 5] : [7.6]).map((width) => ({ ...caption(s, size * k, width), cost: i * 1500 + (width < 7 ? 200 : 0) })));
      Object.assign(s, s.forms[0]);
      s.tag = beside(s, SIDES[0]);
      const close = (one) => Math.abs(one.x - s.x) < one.w + s.w + size * 13 && Math.abs(one.y - s.y) < one.h + s.h + size * 4.5;
      s.near = taken.filter((one) => one !== s && close(one));
      s.lines = lines.filter((line) => crosses(line, { x: s.x, y: s.y, w: s.w + size * 8, h: s.h + size * 4 }));
    }
    for (const s of spots) s.rivals = spots.filter((one) => one !== s && Math.abs(one.x - s.x) < size * 22 && Math.abs(one.y - s.y) < size * 11);
    for (let pass = 0; pass < 5; pass++) for (const s of spots) {
      let best = Infinity;
      let next = null;
      for (const form of s.forms) {
        if (form.cost >= best) break;
        SIDES.forEach((side, i) => {
          const tag = beside(s, side, form.tag);
          let cost = form.cost + i * 60;
          for (const one of s.near) { const hit = over(tag, one, 6); if (hit) cost += 4000 + hit * 6; }
          for (const one of s.rivals) { const hit = over(tag, one.tag, 6); if (hit) cost += 2500 + hit * 4; }
          for (const line of s.lines) if (crosses(line, tag)) cost += 700;
          if (cost < best) { best = cost; next = { ...form, tag }; }
        });
      }
      Object.assign(s, next);
    }
  }
  // Bouts des traits de la requête : un projet, le bord du tronc commun, un point sur un autre trait, ou un simple croisement.
  function tie(paths, spots, core) {
    const loose = [];
    const at = ([x, y]) => {
      const spot = spots.reduce((best, s) => { const d = Math.hypot(s.x - x, s.y - y); return d <= 55 && d < (best?.d ?? 99) ? { s, d } : best; }, null);
      if (spot) return spot.s;
      const same = loose.find((one) => Math.hypot(one.x0 - x, one.y0 - y) < 22);
      if (same) return same;
      const d = Math.hypot(x - CENTER, y - CENTER);
      const knot = { x, y, x0: x, y0: y, w: 8, h: 8, r: 8, knot: true };
      loose.push(knot);
      if (core && d < CORE + 100) Object.assign(knot, { fixed: true, x: CENTER + ((x - CENTER) / d) * CORE, y: CENTER + ((y - CENTER) / d) * CORE });
      return knot;
    };
    const lines = paths.map(({ points }) => points.map(at));
    // Un trait qui part du milieu d'un autre y reste accroché.
    for (const knot of loose) if (!knot.fixed) lines.forEach((ends, i) => {
      if (knot.on || ends.includes(knot) || ends.length !== 2) return;
      const [[ax, ay], [bx, by]] = paths[i].points;
      const t = ((knot.x0 - ax) * (bx - ax) + (knot.y0 - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2);
      if (t > 0.03 && t < 0.97 && Math.hypot(ax + t * (bx - ax) - knot.x0, ay + t * (by - ay) - knot.y0) < 14) knot.on = { ends, t };
    });
    return { lines, knots: loose.filter((one) => !one.fixed) };
  }
  // Rectangles que le site empile (Django, RoR, Symfony…) : ils restent un seul bloc, alignés et de même largeur.
  function pile(spots) {
    const piles = [];
    for (const s of spots.filter((one) => one.corner).sort((a, b) => a.y - b.y)) {
      const last = piles.find((all) => Math.abs(all.at(-1).x - s.x) < 20 && s.y - all.at(-1).y < 80);
      if (last) last.push(s); else piles.push([s]);
    }
    return piles.filter((all) => all.length > 1).map((all) => {
      const w = Math.max(...all.map((s) => s.w));
      const gap = 7;
      const h = all.reduce((sum, s) => sum + s.h, 0) + (gap * (all.length - 1)) / 2;
      let y = -h;
      const body = { x: all.reduce((sum, s) => sum + s.x, 0) / all.length, y: (all[0].y + all.at(-1).y) / 2, w, h, slab: true, corner: all[0].corner, all };
      for (const s of all) { s.w = w; s.pile = body; s.down = y + s.h; y += s.h * 2 + gap; }
      return body;
    });
  }
  // Vraies branches : tout ce que les traits relient, y compris par un croisement ou un même départ sur le bord,
  // et les piscines que le site pose sur un trait.
  function gather(spots, lines, piles) {
    const up = new Map();
    const root = (one) => { let top = one; while (up.has(top)) top = up.get(top); return top; };
    const join = (a, b) => { const x = root(a), y = root(b); if (x !== y) up.set(x, y); };
    for (const ends of lines) ends.forEach((end) => { join(end, ends[0]); if (end.on) join(end, end.on.ends[0]); });
    for (const ends of lines) for (const s of spots) if (!ends.includes(s) && ends.length === 2 && s.corner) {
      const { x, y } = beam(s, ends);
      if (Math.hypot(x, y) < 26) { join(s, ends[0]); s.held = [...(s.held ?? []), ends]; }
    }
    for (const body of piles) {
      for (const s of body.all) join(s, body);
      body.held = body.all.flatMap((s) => [...(s.held ?? []), ...lines.filter((ends) => ends.includes(s))]);
    }
    const groups = new Map();
    for (const one of new Set([...spots, ...piles, ...lines.flat()])) { const top = root(one); if (!groups.has(top)) groups.set(top, { all: [], dx: 0, dy: 0, n: 0 }); one.branch = groups.get(top); one.branch.all.push(one); }
    for (const [end] of lines) end.branch.tied = true;
    return [...groups.values()];
  }
  // Écart entre un projet et un trait, et endroit du trait le plus proche (0 à 1).
  function beam(s, [a, b]) {
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return { t, x: s.x - a.x - t * dx, y: s.y - a.y - t * dy };
  }
  // Donne de l'air sans rien étirer : le dessin du site est agrandi pareil dans tous les sens, les ronds gardent leur taille.
  // Si deux branches se gênent, elles s'écartent d'un bloc ; à l'intérieur, chaque trait garde sa direction et sa longueur.
  function breathe(every, piles, knots, lines, branches, core, fixed) {
    const spots = [...every.filter((s) => !s.pile), ...piles];
    const [grow, back] = core ? GROW : [1.12, 0];
    const all = [...spots, ...knots.filter((one) => !one.on)];
    const pairs = lines.filter((ends) => ends.length === 2);
    const avoid = pairs.flatMap((ends) => spots.flatMap((s) => { if (ends.includes(s) || s.held?.includes(ends)) return []; const { x, y } = beam(s, ends); const d = Math.hypot(x, y); return d < 12 || d > 420 ? [] : [[s, ends]]; }));
    for (const s of all) {
      const dx = s.x - CENTER, dy = s.y - CENTER, k = grow - back / (Math.hypot(dx, dy) || 1);
      s.x = CENTER + dx * k;
      s.y = CENTER + dy * k;
      s.low = s.tag ? s.tag.h + 4.5 : 0;
      s.box = { of: s, x: s.x, y: s.y + s.low, w: Math.max(s.w, s.tag?.w ?? 0), h: s.h + s.low };
    }
    const seat = () => {
      for (const s of all) { s.x = s.box.x; s.y = s.box.y - s.low; }
      for (const { x, y, all: inside } of piles) for (const s of inside) { s.x = x; s.y = y + s.down; }
      for (const knot of knots) if (knot.on) { const [a, b] = knot.on.ends; knot.x = a.x + (b.x - a.x) * knot.on.t; knot.y = a.y + (b.y - a.y) * knot.on.t; }
    };
    seat();
    const loose = (one) => (one.box ? 1 : 0);
    const shape = lines.flatMap((ends) => ends.slice(1).map((b, i) => ({ a: ends[i], b, x: b.x - ends[i].x, y: b.y - ends[i].y }))).filter(({ a, b }) => loose(a) + loose(b));
    const push = (s, dx, dy, whole) => {
      if (!whole) { s.box.x += dx; s.box.y += dy; return; }
      s.branch.dx += dx; s.branch.dy += dy; s.branch.n++;
    };
    const heavy = (s) => Math.sqrt(s.branch.all.length);
    const row = all.map((s) => s.box);
    for (let pass = 0; pass < 800; pass++) {
      const blocks = pass < 260; // les branches bougent d'un bloc
      const soft = pass < 480; // puis les projets un par un, retenus par leurs traits ; enfin on s'assure que rien ne se touche
      let hits = 0;
      if (soft) for (const [s, ends] of avoid) {
        const { t, x, y } = beam(s, ends);
        if (t <= 0.02 || t >= 0.98) continue;
        const d = Math.hypot(x, y) || 1;
        const lack = (Math.abs(x) * s.box.w + Math.abs(y) * s.box.h) / d + 16 - d;
        if (lack <= 0) continue;
        const own = ends[0].branch === s.branch;
        if (own && blocks) continue;
        push(s, (x / d) * lack * 0.4, (y / d) * lack * 0.4, !own && blocks);
      }
      // Un rectangle ne cache pas l'endroit où deux traits se rejoignent.
      if (soft && !blocks) for (const s of spots) if (s.corner) for (const knot of knots) {
        const x = s.w + 22 - Math.abs(knot.x - s.x);
        if (x > 0 && Math.abs(knot.y - s.y) < s.h + 14) s.box.x += x * 0.4 * (s.x >= knot.x ? 1 : -1);
      }
      row.sort((a, b) => a.y - a.h - (b.y - b.h));
      for (let i = 0; i < row.length; i++) for (let j = i + 1; j < row.length; j++) {
        const a = row[i], b = row[j];
        if (b.y - b.h > a.y + a.h + 24) break;
        const x = a.w + b.w + 24 - Math.abs(a.x - b.x), y = a.h + b.h + 20 - Math.abs(a.y - b.y);
        if (x <= 0 || y <= 0) continue;
        hits++;
        const whole = blocks && a.of.branch !== b.of.branch;
        if (blocks && !whole) continue;
        const share = whole ? heavy(b.of) / (heavy(a.of) + heavy(b.of)) : 0.5;
        const far = x < y ? [(x + 0.6) * (a.x < b.x || (a.x === b.x && i % 2) ? 1 : -1), 0] : [0, (y + 0.6) * (a.y <= b.y ? 1 : -1)];
        push(a.of, -far[0] * share, -far[1] * share, whole);
        push(b.of, far[0] * (1 - share), far[1] * (1 - share), whole);
      }
      if (core) for (const s of all) {
        const { box } = s;
        const d = Math.hypot(box.x - CENTER, box.y - CENTER) || 1;
        const near = Math.hypot(Math.max(0, Math.abs(box.x - CENTER) - box.w), Math.max(0, Math.abs(box.y - CENTER) - box.h));
        const lack = Math.max(CORE + 40 - near, fixed.some((one) => over(box, one, 22)) ? 14 : 0);
        if (lack > 0) { hits++; push(s, ((box.x - CENTER) / d) * lack, ((box.y - CENTER) / d) * lack, blocks); }
      }
      if (blocks) for (const one of branches) {
        if (one.n) for (const s of one.all) if (s.box) { s.box.x += (one.dx / one.n) * 0.7; s.box.y += (one.dy / one.n) * 0.7; }
        one.dx = one.dy = one.n = 0;
      } else if (soft) for (const { a, b, x, y } of shape) {
        const sum = loose(a) + loose(b), dx = (b.x - a.x - x) * 0.22 / sum, dy = (b.y - a.y - y) * 0.22 / sum;
        if (a.box) { a.box.x += dx; a.box.y += dy; }
        if (b.box) { b.box.x -= dx; b.box.y -= dy; }
      }
      seat();
      if (!hits && !soft) break;
    }
  }
  // Une couleur par branche, dans l'ordre où elles tournent autour du centre.
  function paint(branches) {
    const angle = ({ all }) => Math.atan2(all.reduce((sum, one) => sum + one.y - CENTER, 0), all.reduce((sum, one) => sum + one.x - CENTER, 0));
    branches.filter(({ tied }) => tied).map((one) => [angle(one), one]).sort(([a], [b]) => a - b)
      .forEach(([, one], i) => { one.color = PALETTE[i % PALETTE.length]; for (const s of one.all) s.color = one.color; });
  }

  const written = (className, lines, x, y, size, step) => shape("text", { class: className, "font-size": round(size) }, lines.map((line, i) => { const t = shape("tspan", { x: round(x), y: round(y + i * step) }); t.textContent = line; return t; }));
  function drawSpot(spot) {
    const { p, x, y, w, h, corner } = spot;
    const state = stateOf(p);
    const link = shape("a", {
      class: `i42-node ${state}`, href: linkOf(p), tabindex: state === "unavailable" ? -1 : 0,
      "aria-label": [p.name, labelOf(p.state), p.mark === null ? "" : `mark ${p.mark}`].filter(Boolean).join(", "),
    }, [corner ? shape("rect", { class: "i42-body", x: round(x - w), y: round(y - h), width: round(w * 2), height: round(h * 2), rx: round(corner) }) : shape("circle", { class: "i42-body", cx: round(x), cy: round(y), r: round(w) })]);
    if (spot.color && look.colors === "on") { link.classList.add("i42-tinted"); link.style.setProperty("--branch", spot.color); }
    const mid = heart(p);
    if (spot.slab) {
      const left = x - w + 24 + spot.icon * 0.32;
      if (mid?.path) link.append(shape("path", { class: "i42-sign", d: mid.path, transform: `translate(${round(left)} ${round(y)}) scale(${round(spot.size * 0.42)})` }));
      if (mid?.text) link.append(written("i42-mark", [mid.text], left, y + spot.size * 0.28, spot.size * 0.62, 0));
      link.append(written("i42-name i42-within", spot.text, x + spot.icon / 2, y + spot.size * 0.35, spot.size, 0));
      link.spot = spot;
      spot.node = link;
      return link;
    }
    const inside = look.names === "in";
    if (mid && (!inside || spot.top)) {
      const at = inside ? y - h * 0.56 : y;
      const size = inside ? h * 0.27 : Math.min(w, h * 1.25) * 0.62;
      link.append(mid.text ? written("i42-mark", [mid.text], x, at + size * (inside ? 0.45 : 0.42), size * (inside ? 1.3 : 1.2), 0)
        : shape("path", { class: "i42-sign", d: mid.path, transform: `translate(${round(x)} ${round(at)}) scale(${round(size)})` }));
    }
    if (spot.text) link.append(inside ? written("i42-name", spot.text, x, y + spot.first, spot.size, spot.step) : written("i42-name", spot.text, spot.tag.x, spot.tag.y - spot.tag.h + spot.size * 0.86, spot.size, spot.step));
    link.spot = spot;
    spot.node = link;
    return link;
  }

  function makePlan(list, known) {
    font = getComputedStyle(ui.frame).fontFamily;
    awaitFont();
    const drawn = [...(known ?? [])];
    const placed = list.filter((p) => p.x || p.y).map((p) => {
      const far = ORBITS[p.kind];
      if (!far) return p;
      drawn.push({ x: p.x, y: p.y, r: far, done: p.state === "done" });
      return { ...p, x: p.x + far * Math.SQRT1_2, y: p.y + far * Math.SQRT1_2 };
    }).filter((p) => !known || look.around === "on" || p.ring !== undefined);
    const spots = [];
    for (const p of [...placed].sort((a, b) => ((i, j) => (i < 0 ? 9 : i) - (j < 0 ? 9 : j))(ON_TOP.indexOf(a.state), ON_TOP.indexOf(b.state)))) {
      const same = spots.find((s) => away(s, p) < 8);
      if (same) same.others.push(p); else spots.push({ p, x: p.x, y: p.y, others: [], links: [] });
    }
    if (!spots.length) return { spots, loose: list.filter((p) => !p.x && !p.y), list };

    // Les traits sont ceux de la requête, point par point, comme sur le site. Rien n'est déduit du parent :
    // beaucoup de projets en ont un sans que le site les relie.
    const byId = new Map(list.map((p) => [p.project, p]));
    const paths = [];
    for (const spot of spots) for (const p of [spot.p, ...spot.others]) for (const { parent, points } of p.by) {
      if (points.length < 2 || points.every(([x, y]) => x === points[0][0] && y === points[0][1])) continue;
      const from = byId.get(parent);
      paths.push({ points, done: p.state === "done" && (!from || from.state === "done") });
    }
    const rings = drawn; // seulement ceux du site : tronc commun et stages, aucun ailleurs (piscines…)

    const core = spots.filter((s) => s.p.ring !== undefined);
    const around = spots.filter((s) => s.p.ring === undefined);
    for (const s of spots) outline(s, !core.length || s.p.ring !== undefined);
    // Deux projets « au choix » voisins : ils s'écartent le long de l'anneau s'ils se touchent.
    const free = core.filter((s) => s.p.form !== "module" && s.p.ring);
    for (let pass = 0; pass < 12; pass++) for (const a of free) for (const b of free) {
      if (a === b || a.p.ring !== b.p.ring) continue;
      const lack = Math.max(a.w, a.h) + Math.max(b.w, b.h) + 10 - away(a, b);
      if (lack <= 0) continue;
      const turn = (s, by) => { s.p.angle += by; s.x = CENTER + Math.sin(s.p.angle) * s.p.ring; s.y = CENTER + Math.cos(s.p.angle) * s.p.ring; };
      const by = (lack / a.p.ring / 2 + 0.002) * (Math.sin(a.p.angle - b.p.angle) > 0 ? 1 : -1);
      turn(a, by);
      turn(b, -by);
    }
    const groups = new Map();
    for (const s of core) if (s.p.group) groups.set(s.p.group, [...(groups.get(s.p.group) ?? []), s]);
    const blocks = [...groups.values()].map((all) => {
      const { ring, angle } = all[0].p;
      const size = 75 + all[0].r + 7;
      const parts = all.map((s) => /^(.*?)[-_ ]*module[-_ ]*(.+)$/i.exec(s.p.slug));
      const numbers = parts.map((part) => part?.[2]).filter((one) => /^\d+$/.test(one)).sort();
      all.forEach((s, i) => { s.number = parts[i]?.[2].replace(/^(\d+)-?bis$/, "$1b") ?? ""; });
      return { x: CENTER + Math.sin(angle) * ring, y: CENTER + Math.cos(angle) * ring, w: size, h: size, title: { cpp: "C++", python: "Python" }[parts[0]?.[1]] ?? "", range: numbers.length > 1 ? `${numbers[0]}–${numbers.at(-1)}` : numbers[0] ?? "" };
    });

    // Les numéros des étapes s'alignent tous sur un rayon où il n'y a pas de projet ; les anneaux se remplissent à partir de là.
    const onRing = (radius, turn) => ({ x: CENTER + Math.sin(turn) * radius, y: CENTER - Math.cos(turn) * radius });
    const alone = core.filter((s) => !s.p.group);
    let start = 0;
    let least = Infinity;
    for (let n = 0; known && n < 180; n++) {
      const turn = ((n % 2 ? -1 : 1) * Math.ceil(n / 2) * Math.PI) / 90;
      const cost = known.reduce((sum, ring) => sum + [...alone, ...blocks].reduce((all, one) => all + over({ ...onRing(ring.r, turn), w: 40, h: 25 }, one, 10), 0), 0) + n;
      if (cost < least) { least = cost; start = turn; }
    }
    const steps = known && look.steps === "on" && look.rings !== "off" ? known.map((ring, i) => ({ ...onRing(ring.r, start), w: 40, h: 25, ring, name: `M${i + 1}` })) : [];

    const size = TEXT[look.text];
    if (look.names === "in") for (const s of spots) { if (s.slab) continue; if (s.p.form === "module") Object.assign(s, { text: [s.number], size: s.number.length > 2 ? 24 : 29, first: 10, step: 0, top: false }); else inscribe(s); }
    const { lines, knots } = tie(paths, around, core.length > 0);
    const piles = pile(around);
    const branches = gather(around, lines, piles);
    const named = around.filter((s) => !s.slab);
    const out = look.names === "out";
    const small = core.length ? size * 0.94 : size;
    if (out) {
      settle(alone, [...alone, ...blocks, ...steps], size, [1, 0.88]);
      for (const s of named) { caption(s, small); s.tag = beside(s, SIDES[0]); }
    }
    breathe(around, piles, knots, lines, branches, core.length > 0, [...alone, ...alone.flatMap((s) => (out && s.tag ? [s.tag] : []))]);
    const spans = lines.flatMap((ends) => ends.slice(1).map((end, i) => [ends[i], end]));
    if (out) settle(named, [...spots, ...steps, ...alone.map((s) => s.tag)], small, [1, 0.86, 0.74], spans);

    const wires = lines.map((ends, i) => {
      const node = shape("polyline", { class: `i42-wire${paths[i].done ? " done" : ""}`, points: ends.map(({ x, y }) => `${round(x)},${round(y)}`).join(" ") });
      const [one, two] = [ends[0], ends.at(-1)].map((end) => (end.knot ? undefined : end));
      if (one) one.links.push({ node, other: two === one ? undefined : two });
      if (two && two !== one) two.links.push({ node, other: one });
      return node;
    });
    if (look.colors === "on") {
      paint(branches);
      wires.forEach((node, i) => { const { color } = lines[i][0].branch; if (color) { node.classList.add("i42-tinted"); node.style.setProperty("--branch", color); } });
    }

    const circle = (className, ring) => shape("circle", { class: className, cx: round(ring.x), cy: round(ring.y), r: round(ring.r) });
    const loops = look.rings === "off" && known ? rings.slice(known.length) : rings;
    const orbit = loops.flatMap((ring) => {
      const fills = look.rings === "fill" && ring.share !== undefined;
      const base = circle(`i42-orbit${ring.done ? " done" : ""}`, ring);
      if (!fills || ring.done || !ring.share) return [base];
      const a = onRing(ring.r, start), b = onRing(ring.r, start + ring.share * 2 * Math.PI);
      return [base, shape("path", { class: "i42-share", d: `M${round(a.x)} ${round(a.y)}A${round(ring.r)} ${round(ring.r)} 0 ${ring.share > 0.5 ? 1 : 0} 1 ${round(b.x)} ${round(b.y)}` })];
    });
    const marks = steps.map((step) => shape("g", { class: `i42-ring${step.ring.done ? " done" : step.ring.share ? " begun" : ""}` }, [
      shape("rect", { x: round(step.x - 40), y: round(step.y - 25), width: 80, height: 50, rx: 21 }), written("", [step.name], step.x, step.y + 11, 31, 0),
    ]));
    const frames = blocks.map((one) => shape("g", { class: "i42-block" }, [
      shape("circle", { cx: round(one.x), cy: round(one.y), r: round(one.w) }),
      ...(look.names === "off" ? [] : [look.names === "in" ? written("", [one.title], one.x, one.y + 8, 24, 0) : written("", [one.title, one.range], one.x, one.y - 4, 26, 28)]),
    ]));

    const box = boxOf([...spots, ...spots.flatMap((s) => (look.names === "out" && s.tag ? [s.tag] : []))], 60);
    const middleOf = (key) => [...spots].map((s) => s[key]).sort((a, b) => a - b)[Math.floor(spots.length / 2)];
    const middle = { x: middleOf("x"), y: middleOf("y") };
    // Vue de départ : le tronc commun s'il y en a un, sinon tout, sauf un projet perdu très loin des autres.
    const far = [...spots].map((s) => away(s, middle)).sort((a, b) => a - b)[Math.floor(spots.length * 0.95)] * 1.5 + 200;
    const main = core.length ? boxOf([...alone, ...alone.flatMap((s) => (s.tag ? [s.tag] : [])), { x: CENTER, y: CENTER, w: CORE, h: CORE }], 26) : boxOf(spots.filter((s) => away(s, middle) <= far).flatMap((s) => (s.tag ? [s, s.tag] : [s])), 60);

    const order = (s) => { const i = STATES.findIndex(([key]) => key === s.p.state); return i < 0 ? STATES.length : i; };
    const svg = shape("svg", { class: `i42-graph-svg i42-names-${look.names}`, preserveAspectRatio: "xMidYMid meet" }, [
      shape("g", { "aria-hidden": "true" }, [
        ...backdrop(box), ...(look.back === "shade" ? [...(known ?? [])].reverse().map((ring, i) => circle(`i42-band${i % 2 ? " odd" : ""}`, ring)) : []),
        ...orbit, ...wires, ...marks, ...frames,
      ]),
      shape("g", {}, [...spots].sort((a, b) => order(a) - order(b)).map(drawSpot)),
    ]);
    return {
      spots, svg, list, core: core.length > 0, first: core.find((s) => s.p.state === "in_progress") ?? core.find((s) => s.p.state === "available"), loose: list.filter((p) => !p.x && !p.y), box, main,
    };
  }
  // Fond : des points réguliers, ou un ciel calme, toujours le même.
  function backdrop(box) {
    const wide = { x: box.x - box.width, y: box.y - box.height, width: box.width * 3, height: box.height * 3 };
    if (look.back === "dots") return [shape("defs", {}, [shape("pattern", { id: "i42-dots", width: 84, height: 84, patternUnits: "userSpaceOnUse" }, [shape("circle", { class: "i42-speck", cx: 42, cy: 42, r: 4 })])]), shape("rect", { ...wide, fill: "url(#i42-dots)" })];
    if (look.back !== "stars") return [];
    let seed = 11;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 420 }, () => shape("circle", { class: "i42-speck", cx: Math.round(box.x - box.width * 0.3 + next() * box.width * 1.6), cy: Math.round(box.y - box.height * 0.3 + next() * box.height * 1.6), r: round(2 + next() * 3) }));
  }

  let ui = null;
  let plan = null;
  const view = { x: 0, y: 0, z: 1 };
  const scale = (z = view.z) => Math.min(ui.frame.clientWidth / plan.main.width, ui.frame.clientHeight / plan.main.height) * z;
  // Zoom où tout le graphe tient à l'écran ; on peut reculer encore après.
  const wholeZoom = () => Math.min(1, Math.min(ui.frame.clientWidth / plan.box.width, ui.frame.clientHeight / plan.box.height) / scale(1));
  const minZoom = () => wholeZoom() * 0.35;
  let drawing = 0;
  function draw() {
    if (drawing) return;
    drawing = requestAnimationFrame(() => {
      drawing = 0;
      if (!plan?.svg || early || !ui.frame.clientWidth) return;
      const { x, y, width, height } = plan.box;
      const s = scale();
      const w = ui.frame.clientWidth / s;
      const h = ui.frame.clientHeight / s;
      // Le graphe ne peut pas sortir du cadre.
      const hold = (value, start, size, seen, home) => {
        const middle = start + size / 2;
        const room = Math.max(0, size / 2 - seen / 2) + (view.z > 1 ? seen * 0.3 : 0);
        const rest = view.z >= 1 ? home : middle;
        return Math.max(Math.min(middle - room, rest), Math.min(Math.max(middle + room, rest), value));
      };
      view.x = hold(view.x, x, width, w, plan.main.x + plan.main.width / 2);
      view.y = hold(view.y, y, height, h, plan.main.y + plan.main.height / 2);
      plan.svg.setAttribute("viewBox", `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`);
      plan.svg.style.setProperty("--px", 1 / s); // un pixel d'écran, en unités du plan
      ui.percent.textContent = `${Math.round(view.z * 100)}%`;
      ui.out.disabled = view.z <= minZoom() + 0.001;
      ui.in.disabled = view.z >= MAX_ZOOM - 0.001;
      placeCard();
    });
  }
  // Zoome en gardant fixe le point du plan sous (px, py), en pixels depuis le coin du cadre.
  function zoom(factor, px = ui.frame.clientWidth / 2, py = ui.frame.clientHeight / 2) {
    if (!plan?.svg) return;
    const dx = px - ui.frame.clientWidth / 2;
    const dy = py - ui.frame.clientHeight / 2;
    const before = scale();
    view.z = Math.max(minZoom(), Math.min(MAX_ZOOM, view.z * factor));
    const after = scale();
    view.x += dx / before - dx / after;
    view.y += dy / before - dy / after;
    draw();
  }
  let glide = 0;
  function animate(time, step) {
    cancelAnimationFrame(glide);
    if (calm()) return step(1);
    const start = performance.now();
    const next = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / time));
      step(1 - (1 - t) ** 3);
      if (t < 1) glide = requestAnimationFrame(next);
    };
    glide = requestAnimationFrame(next);
  }
  function smoothZoom(factor, px, py) {
    let done = 0;
    animate(180, (t) => { zoom(factor ** (t - done), px, py); done = t; });
  }
  function moveTo(to, smooth = true) {
    if (!plan?.svg) return;
    const from = { ...view };
    const step = (t) => {
      view.x = from.x + (to.x - from.x) * t;
      view.y = from.y + (to.y - from.y) * t;
      view.z = from.z * (to.z / from.z) ** t;
      draw();
    };
    if (smooth) animate(260, step);
    else { cancelAnimationFrame(glide); step(1); }
  }
  // Vue de départ. Sur un petit écran, on s'approche assez pour lire, autour de ce que tu fais en ce moment.
  let early = false; // demandée avant que le cadre ait une taille : faite dès qu'il en a une
  function fit(smooth = true) {
    if (!plan?.svg) return;
    early = !ui.frame.clientWidth || !ui.frame.clientHeight;
    if (early) return;
    const z = plan.core ? Math.max(1, 0.25 / scale(1)) : 1;
    const near = z > 1.25 && plan.first;
    moveTo({ x: near ? near.x : plan.main.x + plan.main.width / 2, y: near ? near.y : plan.main.y + plan.main.height / 2, z: Math.min(MAX_ZOOM, z) }, smooth);
  }
  const fitAll = () => { if (plan?.svg) moveTo({ x: plan.box.x + plan.box.width / 2, y: plan.box.y + plan.box.height / 2, z: wholeZoom() }); };
  const goTo = (spot, z = Math.max(view.z, 1.6)) => moveTo({ x: spot.x, y: spot.y, z: Math.min(MAX_ZOOM, z) });

  // ---------- Bulle ----------
  const card = { node: null, from: null, timer: 0 };
  // Seulement ce qu'il faut avoir fait : les « must not » répètent les autres versions du même projet.
  const needs = (p) => [...new Set(p.rules.split(/(?<=\.)\s+/).map((rule) => rule.trim()).filter((rule) => /^You must have /.test(rule)))].slice(0, 3)
    .map((rule) => rule.replace(/^You must have /, "").replace(/\.$/, "").replace(/^./, (c) => c.toUpperCase()));
  function fill(p, others) {
    const fact = (label, value, className = "") => el("div", className, [el("span", "", label), el("strong", "", value)]);
    const facts = [
      ...(p.mark === null ? [] : [fact("Mark", String(p.mark), p.state === "fail" ? "late" : "")]),
      ...(p.xp ? [fact("XP", p.xp.toLocaleString("en-US"))] : []),
      ...(p.time ? [fact("Duration", p.time)] : []),
    ];
    const rules = p.state === "unavailable" ? needs(p) : [];
    return [
      el("strong", "i42-card-name", p.name),
      el("div", "i42-graph-tags", [el("span", `i42-graph-state ${p.state}`, labelOf(p.state)), ...(KINDS[p.kind] ? [el("span", "", KINDS[p.kind])] : [])]),
      ...(p.about ? [el("p", "", p.about)] : []),
      ...(facts.length ? [el("div", "i42-card-facts", facts)] : []),
      ...(rules.length ? [el("div", "i42-graph-needs", [el("span", "", "Needed first"), el("ul", "", rules.map((rule) => el("li", "", rule)))])] : []),
      ...(others.length ? [el("div", "i42-graph-needs", [el("span", "", "Same place on the graph"), el("ul", "", others.slice(0, 4).map((o) => el("li", "", `${o.name}, ${labelOf(o.state).toLowerCase()}`)))])] : []),
    ];
  }
  function placeCard() {
    if (!card.from || !card.node) return;
    const spot = (card.from.querySelector(".i42-body") ?? card.from).getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card.node;
    const x = Math.max(10, Math.min(innerWidth - w - 10, spot.left + spot.width / 2 - w / 2));
    const y = spot.top - h - 12 >= 70 ? spot.top - h - 12 : Math.max(10, Math.min(innerHeight - h - 10, spot.bottom + 12));
    card.node.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function light(on) {
    const spot = card.from?.spot;
    if (!spot?.links) return;
    for (const { node, other } of spot.links) { node.classList.toggle("on", on); other?.node?.classList.toggle("i42-tied", on); }
  }
  function showCard(from) {
    if (card.from === from) return;
    light(false);
    card.from = from;
    light(true);
    card.node ??= el("div", "i42-card i42-graph-card", null, { role: "status" });
    card.node.replaceChildren(...fill(from.spot.p, from.spot.others));
    if (!card.node.isConnected) document.body.append(card.node);
    card.node.classList.add("on");
    placeCard();
  }
  function hideCard() {
    clearTimeout(card.timer);
    light(false);
    card.from = null;
    card.node?.classList.remove("on");
  }
  function hover(from) {
    clearTimeout(card.timer);
    if (from === card.from) return;
    if (!from) card.timer = setTimeout(hideCard, 80);
    else card.timer = setTimeout(() => showCard(from), card.from ? 0 : 90);
  }

  // ---------- Souris, doigts, clavier ----------
  const NODE = ".i42-node, .i42-loose a";
  function listen(frame) {
    const pointers = new Map();
    let moved = false;
    let last = null;
    const at = (e) => { const r = frame.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const grip = () => {
      const [a, b] = [...pointers.values()];
      return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
    };
    frame.addEventListener("wheel", (e) => {
      if (!plan?.svg) return;
      e.preventDefault();
      cancelAnimationFrame(glide);
      const p = at(e);
      const delta = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 20 : 1)));
      zoom(Math.exp(-delta * (e.ctrlKey ? 0.012 : 0.004)), p.x, p.y);
    }, { passive: false });
    frame.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return;
      if (!pointers.size) moved = false;
      cancelAnimationFrame(glide);
      pointers.set(e.pointerId, at(e));
      last = grip();
    });
    frame.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) {
        if (e.pointerType === "mouse") hover(e.target.closest?.(".i42-node") ?? null);
        return;
      }
      pointers.set(e.pointerId, at(e));
      const now = grip();
      if (!moved && pointers.size === 1 && Math.hypot(now.x - last.x, now.y - last.y) < 5) return;
      if (!moved) { moved = true; hideCard(); frame.classList.add("i42-drag"); }
      try { frame.setPointerCapture(e.pointerId); } catch {}
      if (plan?.svg) {
        const s = scale();
        view.x -= (now.x - last.x) / s;
        view.y -= (now.y - last.y) / s;
        if (now.d && last.d) zoom(now.d / last.d, now.x, now.y); else draw();
      }
      last = now;
    });
    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size) last = grip(); else frame.classList.remove("i42-drag");
    };
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
    frame.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") hover(null); });
    // Fin de déplacement : pas un clic.
    frame.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    frame.addEventListener("dragstart", (e) => e.preventDefault());
    frame.addEventListener("dblclick", (e) => { if (!e.target.closest("button, .i42-node")) { const p = at(e); smoothZoom(2, p.x, p.y); } });
    frame.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === "+" || e.key === "=") smoothZoom(1.5);
      else if (e.key === "-") smoothZoom(1 / 1.5);
      else if (e.key === "0") fit();
      else if (e.key === "Escape") hideCard();
      else if (pan && plan?.svg) { view.x += (pan[0] * 60) / scale(); view.y += (pan[1] * 60) / scale(); draw(); }
      else return;
      e.preventDefault();
    });
  }
  // Commun au graphe et aux projets listés dessous.
  function listenCards(box) {
    // Au doigt, le premier appui montre la bulle ; le second ouvre le projet.
    box.addEventListener("click", (e) => {
      const node = e.target.closest(NODE);
      if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
      if (!node) return hideCard();
      if (card.from !== node) { e.preventDefault(); showCard(node); }
    });
    box.addEventListener("focusin", (e) => {
      const node = e.target.closest?.(NODE);
      if (!node?.matches(":focus-visible")) return;
      showCard(node);
      const { x, y } = node.spot;
      if (x === undefined || !plan?.svg) return;
      const s = scale();
      if (Math.abs(x - view.x) * s > ui.frame.clientWidth / 2 - 40 || Math.abs(y - view.y) * s > ui.frame.clientHeight / 2 - 40) goTo(node.spot, view.z);
    });
    box.addEventListener("focusout", hideCard);
  }

  // ---------- Recherche et filtres ----------
  let state = "";
  let layer = "";
  let found = [];
  let step = -1;
  function filter() {
    if (!plan) return;
    const words = simple(ui.search.value.trim()).split(/\s+/).filter(Boolean);
    const inside = layers.find(([name]) => name === layer)?.[1];
    const fits = (p) => (!state || p.state === state) && (!inside || inside.has(p.project)) && words.every((word) => simple(`${p.name} ${p.slug}`).includes(word));
    const active = Boolean(words.length || state || inside);
    found = [];
    for (const spot of plan.spots) {
      const ok = active && [spot.p, ...spot.others].some(fits);
      spot.node.classList.toggle("i42-off", active && !ok);
      if (ok) found.push(spot);
    }
    for (const node of ui.loose.querySelectorAll("a")) node.hidden = active && !fits(node.spot.p);
    const loose = [...ui.loose.querySelectorAll("a")].filter((node) => !node.hidden).length;
    ui.loose.hidden = !loose;
    plan.svg?.classList.toggle("i42-sorting", active);
    // Le plus proche du nom cherché d'abord.
    const typed = words.join(" ");
    if (typed) found.sort((a, b) => Number(!simple(a.p.name).startsWith(typed)) - Number(!simple(b.p.name).startsWith(typed)) || a.p.name.length - b.p.name.length);
    step = -1;
    const total = active ? plan.list.filter(fits).length : 0;
    ui.status.textContent = active ? (total ? `${total} project${total === 1 ? "" : "s"}${words.length && found.length ? ". Press Enter to go to it." : ""}` : "No project matches.") : stale ? "Couldn't refresh. This is the last saved graph." : `${plan.list.filter((p) => p.state === "done").length} of ${plan.list.length} done`;
    for (const tab of ui.states.children) tab.setAttribute("aria-pressed", String(tab.dataset.key === state));
  }
  function nextFound(back) {
    if (!found.length) return;
    step = (step + (back ? -1 : 1) + found.length) % found.length;
    goTo(found[step]);
    showCard(found[step].node);
  }

  // ---------- Page ----------
  function tab(key, text, count, pick) {
    const node = el("button", "", [...(STATES.some(([s]) => s === key) ? [el("i", key)] : []), text, ...(count === null ? [] : [el("span", "", String(count))])], { type: "button", "data-key": key });
    node.addEventListener("click", pick);
    return node;
  }
  function show(raw) {
    hideCard();
    const { list, rings, version: shown } = arrange(raw);
    const of = `${store.picked} ${shown}`;
    const first = !plan?.svg || plan.of !== of;
    plan = { ...makePlan(list, rings), of, raw };
    if (!ui.panel.hidden) fillPanel();
    ui.version.hidden = !shown;
    if (shown) ui.version.value = shown;
    ui.stage.replaceChildren(plan.svg ?? el("p", "i42-map-note", "No project has a place on this graph."));
    ui.stage.removeAttribute("aria-busy");
    ui.zoomer.hidden = !plan.svg;
    ui.all.hidden = !plan.core;
    ui.home.textContent = plan.core ? "Common core" : "Reset";
    // Projets que le site ne place nulle part sur le graphe : listés dessous.
    const order = (p) => { const i = STATES.findIndex(([key]) => key === p.state); return i < 0 ? 9 : i; };
    const loose = [...plan.loose].sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name, "en", { numeric: true }));
    ui.loose.replaceChildren(el("span", "", "Not placed on the graph"), ...loose.map((p) => {
      const node = el("a", "", [el("i", STATES.some(([key]) => key === p.state) ? p.state : "unavailable"), p.name], { href: linkOf(p) });
      node.spot = { p, others: [] };
      return node;
    }));
    const has = STATES.filter(([key]) => list.some((p) => p.state === key));
    if (!has.some(([key]) => key === state)) state = "";
    const pick = (key) => () => { state = state === key ? "" : key; filter(); };
    ui.states.replaceChildren(tab("", "All", null, pick("")), ...has.map(([key, text]) => tab(key, text, list.filter((p) => p.state === key).length, pick(key))));
    ui.states.hidden = false;
    filter();
    if (first) fit(false); else draw();
  }
  function wait() {
    plan = null;
    hideCard();
    ui.states.hidden = ui.loose.hidden = ui.zoomer.hidden = true;
    ui.status.textContent = "Loading the projects…";
    ui.stage.setAttribute("aria-busy", "true");
    const dots = [[0, 1], [70, 5], [130, 8], [190, 12]].flatMap(([d, n]) => Array.from({ length: n }, (_, i) => shape("circle", { cx: d * Math.cos((i / n) * 6.283 + d), cy: d * Math.sin((i / n) * 6.283 + d), r: 13 })));
    ui.stage.replaceChildren(shape("svg", { class: "i42-graph-wait", viewBox: "-230 -230 460 460", "aria-hidden": "true" }, dots));
  }
  // Le graphe d'origine reprend la place, et refait sa taille.
  function giveUp() {
    hideCard();
    root.classList.remove("i42-graphing");
    ui?.box.remove();
    ui = null;
    dispatchEvent(new Event("resize"));
  }
  let turn = 0;
  async function open(id) {
    const mine = ++turn;
    if (store.picked !== id) version = "";
    store.picked = id;
    for (const node of ui.cursus.children) node.setAttribute("aria-selected", String(node.dataset.key === id));
    if (ui.pick) ui.pick.value = id;
    ui.version.hidden = !TRUNKS[id];
    const kept = store.lists[id];
    stale = false;
    if (kept) show(kept); else wait();
    try {
      const list = await read(id);
      if (mine !== turn || !ui) return;
      if (!list.length) throw 0;
      const changed = JSON.stringify(list) !== JSON.stringify(kept);
      store.lists = Object.fromEntries([...Object.entries(store.lists).filter(([key]) => key !== id).slice(-2), [id, list]]);
      save();
      if (changed || !plan) show(list);
    } catch {
      if (mine !== turn || !ui) return;
      if (kept) { stale = true; filter(); return; }
      giveUp();
    }
  }

  // ---------- Panneau de réglages ----------
  let saving = 0;
  function change(next, keep = true) {
    look = cleanLook(next);
    dress();
    if (plan?.raw) show(plan.raw);
    if (!keep) return;
    clearTimeout(saving);
    saving = setTimeout(() => { saving = 0; try { const holy = chosen(); if (Object.keys(holy).length) chrome.storage.sync.set({ holy }); else chrome.storage.sync.remove("holy"); } catch {} }, 250);
  }
  // Couleur des projets faits : l'accent du style, ou celle choisie ici, avec un signe toujours lisible dessus.
  function dress() {
    if (!ui) return;
    const [r, g, b] = (look.tint.match(/[\da-f]{2}/gi) ?? []).map((part) => { const v = parseInt(part, 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    for (const [name, value] of [["--g-accent", look.tint], ["--g-on", look.tint && (0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? "#0c1416" : "#fff")]]) {
      if (value) ui.box.style.setProperty(name, value); else ui.box.style.removeProperty(name);
    }
    if (!ui.panel.hidden) fillPanel();
  }
  function toggle(open) {
    ui.panel.hidden = !open;
    ui.tune.setAttribute("aria-expanded", String(open));
    if (open) { fillPanel(); ui.panel.querySelector("button")?.focus({ preventScroll: true }); if (ui.panel.offsetTop > ui.frame.offsetTop + 10) ui.panel.scrollIntoView({ block: "nearest" }); } else ui.tune.focus({ preventScroll: true });
  }
  function fillPanel() {
    const same = (one) => Object.entries(cleanLook(one)).every(([key, value]) => look[key] === value);
    // Mis à jour sur place : le bouton qu'on vient de presser garde le focus.
    if (!ui.panel.children.length) {
      const press = (text, action, test) => { const node = el("button", "", text, { type: "button" }); node.addEventListener("click", action); node.test = test; return node; };
      const group = (title, className, nodes) => el("div", "i42-graph-row", [el("span", "", title), el("div", className, nodes)], { role: "group", "aria-label": title });
      const picker = el("input", "", null, { type: "color", "aria-label": "Another colour", title: "Another colour" });
      picker.addEventListener("input", () => change({ ...look, tint: picker.value }));
      ui.picker = picker;
      const close = el("button", "i42-graph-close", "Close", { type: "button" });
      close.addEventListener("click", () => toggle(false));
      ui.reset = el("button", "i42-graph-tune", "Reset", { type: "button" });
      ui.reset.addEventListener("click", () => change({}));
      ui.panel.append(
        el("div", "i42-graph-panel-head", [el("strong", "", "Customize graph"), close]),
        group("Start from", "i42-graph-ready", READY.map(([name, set]) => press(name, () => change(set), () => same(set)))),
        ...CHOICES.map(([key, title, ...values]) => { const row = group(title, "i42-floors", (SHOWN[key] ? SHOWN[key].map((one) => values.find(([value]) => value === one)) : values).map(([value, text]) => press(text, () => change({ ...look, [key]: value }), () => look[key] === value))); row.core = ["rings", "steps", "around"].includes(key); return row; }),
        group("Finished projects", "i42-graph-tints", [...TINTS.map(([value, name]) => {
          const node = press("", () => change({ ...look, tint: value }), () => look.tint === value);
          node.style.setProperty("--tint", value || "var(--i-accent)");
          node.title = name;
          node.setAttribute("aria-label", name);
          return node;
        }), picker]),
        ui.reset,
      );
    }
    for (const row of ui.panel.children) if (row.core) row.hidden = plan?.core === false; // sans tronc commun, ces réglages n'ont pas d'effet
    for (const node of ui.panel.querySelectorAll("button")) if (node.test) node.setAttribute("aria-pressed", String(node.test()));
    const other = look.tint && !TINTS.some(([value]) => value === look.tint);
    ui.picker.classList.toggle("on", Boolean(other));
    if (look.tint) ui.picker.value = look.tint;
    ui.reset.disabled = same({});
  }

  function build(canvas) {
    const button = (label, content, action) => {
      const node = el("button", "", content, { type: "button", "aria-label": label, title: label });
      node.addEventListener("click", action);
      return node;
    };
    const search = el("input", "form-control", null, { type: "search", placeholder: "Find a project", "aria-label": "Find a project", autocomplete: "off", spellcheck: "false" });
    ui = {
      search, stage: el("div", "i42-stage"), percent: el("span", "", "100%"),
      status: el("p", "i42-map-status", null, { role: "status" }),
      cursus: el("div", "i42-floors", null, { role: "tablist", "aria-label": "Cursus" }),
      states: el("div", "i42-floors i42-graph-states", null, { role: "group", "aria-label": "Status" }),
      loose: el("div", "i42-loose"),
    };
    ui.out = button("Zoom out", "−", () => smoothZoom(1 / 1.6));
    ui.in = button("Zoom in", "+", () => smoothZoom(1.6));
    ui.home = button("Back to the first view", "Reset", () => fit());
    ui.all = button("Show every project", "Everything", fitAll);
    ui.zoomer = el("div", "i42-zoom", [ui.out, ui.percent, ui.in, ui.home, ui.all]);
    ui.frame = el("div", "i42-frame", [ui.stage, ui.zoomer], { tabindex: "0", role: "group", "aria-label": "Holy Graph. Scroll to zoom, drag to move, arrow keys to look around." });
    const left = [];
    if (cursus.length > 1 && cursus.length <= 4) {
      ui.cursus.append(...cursus.map(([id, name]) => { const node = tab(id, name, null, () => open(id)); node.setAttribute("role", "tab"); return node; }));
      ui.cursus.addEventListener("keydown", (e) => {
        const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        const all = [...ui.cursus.children];
        const next = move && all[(all.indexOf(document.activeElement) + move + all.length) % all.length];
        if (next) { next.click(); next.focus(); }
      });
      left.push(ui.cursus);
    } else if (cursus.length > 4) {
      ui.pick = el("select", "form-control", cursus.map(([id, name]) => el("option", "", name, { value: id })), { "aria-label": "Cursus" });
      ui.pick.addEventListener("change", () => open(ui.pick.value));
      left.push(ui.pick);
    }
    ui.version = el("select", "form-control", VERSIONS.map(([key, name]) => el("option", "", name, { value: key })), { "aria-label": "Common core version" });
    ui.version.addEventListener("change", () => { version = ui.version.value; if (plan?.raw) show(plan.raw); });
    left.push(ui.version);
    if (layers.length) {
      const select = el("select", "form-control", [el("option", "", "All topics", { value: "" }), ...layers.map(([name]) => el("option", "", name, { value: name }))], { "aria-label": "Topic" });
      select.addEventListener("change", () => { layer = select.value; filter(); });
      left.push(select);
    }
    search.addEventListener("input", () => { hideCard(); filter(); });
    search.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); nextFound(e.shiftKey); }
      else if (e.key === "Escape") { if (search.value) { search.value = ""; hideCard(); filter(); } else search.blur(); }
    });
    ui.panel = el("aside", "i42-graph-panel", null, { "aria-label": "Customize graph", id: "i42-graph-panel" });
    ui.panel.hidden = true;
    ui.panel.addEventListener("keydown", (e) => { if (e.key === "Escape") toggle(false); });
    ui.tune = el("button", "i42-graph-tune", "Customize graph", { type: "button", "aria-expanded": "false", "aria-controls": "i42-graph-panel" });
    ui.tune.addEventListener("click", () => toggle(ui.panel.hidden));
    ui.box = el("section", "i42-map i42-graph container-inner-item boxed", [
      el("div", "i42-map-head", [el("div", "i42-graph-picks", left), el("div", "i42-graph-picks", [search, ui.tune])]),
      el("div", "i42-map-head", [ui.states, ui.status]),
      el("div", "i42-graph-view", [ui.frame, ui.panel]), ui.loose,
    ], { "aria-label": "Holy Graph" });
    // Les raccourcis du graphe d'origine (s, c, h…) écoutent toute la page : ils ne doivent pas gêner la frappe ici.
    for (const type of ["keydown", "keypress", "keyup"]) ui.box.addEventListener(type, (e) => e.stopPropagation());
    canvas.before(ui.box);
    document.fonts.load(faceOf(getComputedStyle(ui.frame).fontFamily)).catch(() => {}); // prête avant le premier dessin
    for (const node of [canvas, ...document.querySelectorAll("#graph_cursus, #graph_cursus_versions, .graph-elem, #graph_description, #graph_help, .graph-legend")]) (node.closest(".twitter-typeahead") ?? node).classList.add("i42-graph-old");
    canvas.parentElement.classList.add("i42-graph-host");
    listen(ui.frame);
    listenCards(ui.frame);
    listenCards(ui.loose);
    ui.loose.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") hover(e.target.closest("a")); });
    ui.loose.addEventListener("pointerleave", () => hover(null));
    new ResizeObserver(() => { if (early) fit(false); draw(); }).observe(ui.frame);
    dress();
  }

  // ---------- Démarrage ----------
  let started = false;
  function start() {
    if (started || !root.classList.contains("i42")) return;
    started = true;
    root.classList.add("i42-graphing"); // avant le premier affichage : l'ancien graphe n'apparaît pas une fraction de seconde
    const ready = () => {
      const canvas = document.querySelector("canvas#view, canvas.graph-canvas");
      campus = document.querySelector("#graph_campus")?.value ?? "";
      const options = [...document.querySelectorAll("#graph_cursus option")].filter((o) => /^\d+$/.test(o.value));
      if (!canvas || !/^\d+$/.test(campus) || !options.length) return root.classList.remove("i42-graphing"); // page inattendue : on n'y touche pas
      quest = canvas.dataset.quest ?? "";
      cursus = options.map((o) => [o.value, o.textContent.trim()]);
      layers = [...document.querySelectorAll("#graph_layer option")].flatMap((o) => { try { const ids = JSON.parse(o.value); return Array.isArray(ids) && ids.length ? [[o.textContent.trim(), new Set(ids)]] : []; } catch { return []; } });
      // Autre compte ou autre campus sur ce navigateur : on ne montre pas ses projets.
      const login = globalThis.I42?.myLogin?.() ?? "";
      if (store.login !== `${login}@${campus}`) store = { login: `${login}@${campus}`, picked: "", lists: {} };
      if (!cursus.some(([id]) => id === store.picked)) store.picked = (options.find((o) => o.hasAttribute("selected")) ?? options[0]).value;
      build(canvas);
      wait();
      loaded.then(() => {
        if (!ui) return;
        dress();
        open(store.picked);
        // Changé dans un autre onglet ou sur un autre ordinateur.
        chrome.storage.onChanged.addListener((changes, area) => {
          if (area !== "sync" || !changes.holy || saving || !ui) return;
          const next = cleanLook(changes.holy.newValue);
          if (JSON.stringify(next) !== JSON.stringify(look)) change(next, false);
        });
      });
      addEventListener("scroll", hideCard, { passive: true });
      document.addEventListener("keydown", (e) => {
        if (!ui || !root.classList.contains("i42") || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select, [contenteditable]")) return;
        if (e.key === "/" || e.key === "s") { e.preventDefault(); e.stopImmediatePropagation(); ui.search.focus(); }
      }, true);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready, { once: true }); else ready();
  }
  start();
  new MutationObserver(() => {
    start();
    if (!root.classList.contains("i42")) hideCard();
    if (ui) requestAnimationFrame(() => { draw(); if (!root.classList.contains("i42")) dispatchEvent(new Event("resize")); }); // le graphe d'origine reprend sa taille
  }).observe(root, { attributes: true, attributeFilter: ["class"] });
})();
