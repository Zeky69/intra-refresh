// Clusters : les zones à part (portables, salle 24/24, cantina), mesurées sur le plan et listées dessous.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { el } = I42.dom;
  const { PROFILE, state } = C;

  // ---------- Mesures ----------
  const union = (boxes, margin) => {
    const x = Math.min(...boxes.map((b) => b.x)) - margin;
    const y = Math.min(...boxes.map((b) => b.y)) - margin;
    return {
      x, y,
      width: Math.max(...boxes.map((b) => b.right)) + margin - x,
      height: Math.max(...boxes.map((b) => b.bottom)) + margin - y,
    };
  };
  const inside = (a, b) => a.x >= b.x - 1 && a.right <= b.right + 1 && a.y >= b.y - 1 && a.bottom <= b.bottom + 1;
  const gap = (a, b) => Math.hypot(Math.max(0, a.x - b.right, b.x - a.right), Math.max(0, a.y - b.bottom, b.y - a.bottom));

  // Sépare les rangées (k0r1p1…) des autres zones : portables, salle 24/24, cantina.
  function measure(entry) {
    const inverse = entry.svg.getScreenCTM().inverse();
    const place = (node) => {
      const b = node.getBBox();
      const m = inverse.multiply(node.getScreenCTM());
      const xs = [];
      const ys = [];
      for (const [x, y] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
        xs.push(m.a * x + m.c * y + m.e);
        ys.push(m.b * x + m.d * y + m.f);
      }
      return { x: Math.min(...xs), y: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
    };
    // Les personnes sont peut-être déjà dessinées : leurs textes ne comptent pas dans les mesures.
    const texts = (node) => [...node.querySelectorAll("text")].filter((t) => !t.closest(".i42-person"));
    const seats = [...entry.seats].map(([id, node]) => ({ id, node, box: place(node), row: /r\d+[ps]\d+$/i.test(id) }));
    const whole = place(entry.svg);
    entry.box = union([whole], 12);
    entry.main = entry.box;
    entry.zones = [];
    const rows = seats.filter((s) => s.row);
    const frames = [...entry.svg.querySelectorAll("rect:not([class])")].map((node) => ({ node, box: place(node) }));
    if (!rows.length || !frames.length) return; // autre campus : tout le plan a la même importance
    const rowGroups = new Set(rows.map((s) => s.node.parentNode));
    const titles = texts(entry.svg)
      .filter((t) => t.textContent.trim().length > 2 && !rowGroups.has(t.parentNode))
      .map((node) => ({ node, box: place(node) }));
    for (const frame of frames) {
      const own = seats.filter((s) => !s.row && inside(s.box, frame.box));
      if (!own.length) continue;
      const title = titles.filter((t) => !t.taken).sort((a, b) => gap(a.box, frame.box) - gap(b.box, frame.box))[0];
      if (title) title.taken = true;
      const parts = [frame.node, ...own.map((s) => s.node), ...(title ? [title.node] : [])];
      entry.zones.push({
        name: title?.node.textContent.trim() || own[0].id.replace(/_?p?\d+$/, ""),
        seats: own.map((s) => s.id), parts, box: union([frame.box, ...(title ? [title.box] : [])], 10),
      });
    }
    const labels = [...rowGroups].filter((g) => g !== entry.svg).flatMap(texts).map(place);
    if (entry.zones.length) entry.main = union([...rows.map((s) => s.box), ...labels], 14);
    entry.zones.forEach((z) => {
      z.parts.forEach((part) => part.classList.add("i42-side"));
      z.seats.forEach((seat) => entry.shown?.get(seat)?.node.classList.add("i42-side"));
    });
  }

  // ---------- Liste sous le plan ----------
  // Une zone secondaire : son nom, qui s'y trouve, et un clic pour la voir sur le plan.
  function buildZone(zone) {
    zone.count = el("span", "", "");
    zone.faces = el("div", "i42-faces", "");
    const button = el("button", "", [el("strong", "", zone.name), zone.count]);
    button.type = "button";
    button.title = `Show ${zone.name} on the map`;
    button.addEventListener("click", () => C.show(zone.box, true));
    return el("div", "i42-zone", [button, zone.faces]);
  }

  function buildFace(person) {
    const face = el("a", "i42-face", person.login.slice(0, 2));
    face.href = `${PROFILE}/users/${encodeURIComponent(person.login)}`;
    face.setAttribute("aria-label", `${person.login}, ${person.host}`);
    if (person.cdn_uri) {
      const image = new Image();
      image.alt = "";
      image.src = person.cdn_uri;
      face.append(image);
    }
    face.person = person;
    return face;
  }

  function showZones() {
    const { floor, people } = state;
    for (const zone of floor?.zones ?? []) {
      const here = zone.seats.map((seat) => floor.shown?.get(seat)?.person).filter(Boolean);
      zone.count.textContent = !people ? "" : here.length ? `${here.length} connected` : "Empty";
      const key = here.map((p) => p.login).join(" ");
      if (zone.key === key) continue;
      zone.key = key;
      zone.node.classList.toggle("empty", !here.length);
      zone.faces.replaceChildren(...here.slice(0, 8).map(buildFace), ...(here.length > 8 ? [el("span", "", `+${here.length - 8}`)] : []));
    }
  }

  Object.assign(C, { measure, buildZone, showZones });
})();
