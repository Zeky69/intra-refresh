// Clusters : le plan d'un étage, les personnes sur leurs places, et le lien direct vers une place.
(() => {
  const C = I42.clusters;
  if (!C) return;
  const { el, svg: shape } = I42.dom;
  const { PROFILE, state, plural } = C;
  const post = (host) => host.replace(/[. :]/g, ""); // même règle que le site

  // ---------- Plan ----------
  function asSeat(rect) {
    rect.removeAttribute("style");
    rect.setAttribute("class", "i42-seat");
    rect.setAttribute("rx", 2.5);
  }

  async function readFloor(entry) {
    const answer = await fetch(entry.url);
    if (!answer.ok) throw 0;
    const source = new DOMParser().parseFromString(await answer.text(), "image/svg+xml").documentElement;
    if (source.localName !== "svg") throw 0;
    const svg = document.importNode(source, true);
    svg.querySelectorAll("script, style, foreignObject, title").forEach((e) => e.remove());
    for (const node of svg.querySelectorAll("*")) {
      for (const { name } of [...node.attributes]) if (/^on/i.test(name)) node.removeAttribute(name);
    }
    entry.seats = new Map();
    for (const rect of svg.querySelectorAll("rect[id]")) {
      if (!/[a-z0-9]/i.test(rect.id)) continue;
      entry.seats.set(rect.id, rect);
      asSeat(rect);
    }
    // Places dessinées sans numéro : même apparence, mais non comptées.
    const size = Math.max(0, ...[...entry.seats.values()].map((rect) => parseFloat(rect.getAttribute("width")) || 0));
    for (const rect of svg.querySelectorAll("rect:not([class])")) {
      if (parseFloat(rect.getAttribute("width")) > size) continue;
      asSeat(rect);
    }
    for (const image of svg.querySelectorAll("image")) {
      if (image.id || !(image.getAttribute("href") || image.getAttribute("xlink:href"))) image.remove(); // places vides
    }
    svg.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id")); // le script du site cherche ces identifiants : on ne les double pas
    svg.setAttribute("class", "i42-plan-svg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    for (const name of ["width", "height", "style"]) svg.removeAttribute(name);
    entry.svg = svg;
  }

  function openFloor(entry) {
    const { ui } = state;
    C.hideCard();
    state.floor = entry;
    state.floors.forEach((f) => {
      f.tab.setAttribute("aria-selected", String(f === entry));
      f.tab.tabIndex = f === entry ? 0 : -1;
    });
    ui.stage.replaceChildren(entry.svg ?? el("p", "i42-map-note", entry.failed ? "This map could not be loaded." : ""));
    if (entry.svg && !entry.box && entry.svg.getBBox().width) C.measure(entry);
    ui.zones.replaceChildren(...(entry.zones ?? []).map((zone) => zone.node ??= C.buildZone(zone)));
    ui.zones.hidden = !entry.zones?.length;
    C.fit(false);
    showPeople();
  }

  // ---------- Personnes ----------
  function statusText() {
    const { people, floors, floor, broken, trouble } = state;
    if (trouble) return "";
    if (!people || !floors.length) return broken ? "Could not load who is connected." : "Loading…";
    if (!floor?.seats) return "";
    const taken = floor.shown?.size ?? 0;
    return `${taken} connected, ${plural(floor.seats.size - taken, "free seat")}`;
  }

  function showPeople() {
    const { ui, people } = state;
    if (!ui) return;
    ui.map.classList.toggle("i42-loading", !people);
    const campus = state.choice || state.homeId;
    const here = (people ?? []).filter((p) => !campus || String(p.campus_id) === campus);
    const me = document.querySelector(".main-navbar-user-nav .dropdown > a > span")?.textContent.trim();
    for (const entry of state.floors) {
      if (!entry.seats) continue;
      const wanted = new Map(here.map((p) => [post(p.host), p]).filter(([seat]) => entry.seats.has(seat)));
      entry.shown ??= new Map();
      for (const [seat, { person, node }] of entry.shown) {
        const next = wanted.get(seat);
        if (next?.login === person.login) { Object.assign(person, next); wanted.delete(seat); }
        else { node.remove(); entry.shown.delete(seat); }
      }
      for (const [seat, person] of wanted) {
        const node = buildPerson(person, entry, seat, person.login === me);
        entry.shown.set(seat, { person, node });
      }
      entry.count.textContent = people ? String(entry.shown.size) : "";
    }
    if (state.floor?.box) C.showZones();
    ui.status.textContent = statusText();
    if (C.card.seat && !C.card.seat.isConnected) C.hideCard();
    goToHash();
  }

  function buildPerson(person, entry, seat, mine) {
    const rect = entry.seats.get(seat);
    const [x, y, w, h] = ["x", "y", "width", "height"].map((name) => parseFloat(rect.getAttribute(name)) || 0);
    const link = shape("a", {
      href: `${PROFILE}/users/${encodeURIComponent(person.login)}`,
      class: `i42-person${mine ? " mine" : ""}`,
      "aria-label": `${person.login}, ${person.host}`,
    });
    link.append(shape("rect", { x, y, width: w, height: h, rx: 2.5, class: "i42-back" }));
    if (person.cdn_uri) {
      link.append(shape("image", {
        x: x + 0.6, y: y + 0.6, width: w - 1.2, height: h - 1.2, href: person.cdn_uri, preserveAspectRatio: "xMidYMid slice",
      }));
    } else {
      link.append(shape("text", { x: x + w / 2, y: y + h / 2 + 2.4, class: "i42-initials" }, [person.login.slice(0, 2)]));
    }
    const squeeze = person.login.length > 8 ? { textLength: w - 2.4, lengthAdjust: "spacingAndGlyphs" } : {};
    link.append(
      shape("rect", { x: x + 0.6, y: y + h - 5, width: w - 1.2, height: 4.4, class: "i42-shade" }),
      shape("text", { x: x + w / 2, y: y + h - 1.6, class: "i42-login", ...squeeze }, [person.login]),
      shape("rect", { x, y, width: w, height: h, rx: 2.5, class: "i42-edge" }),
    );
    link.person = person;
    if (entry.zones?.some((zone) => zone.seats.includes(seat))) link.classList.add("i42-side");
    // Après les places de sa rangée, pour que son contour passe au-dessus des voisines.
    rect.parentNode.append(link);
    return link;
  }

  // ---------- Lien direct ----------
  // Lien « /clusters#k2r1p8 » : ouvre le bon étage et fait clignoter la place.
  function goToHash() {
    if (state.choice) return; // les places d'un autre campus peuvent porter le même nom
    const target = post(decodeURIComponent(location.hash.slice(1)));
    if (target === state.hash) return;
    const entry = target ? state.floors.find((f) => f.seats?.has(target)) : null;
    if (target && !entry) return;
    state.hash = target;
    if (!entry) return;
    if (state.floor !== entry) openFloor(entry);
    if (!entry.box) return;
    const rect = entry.seats.get(target);
    const box = rect.getBBox();
    C.show({ x: box.x - 40, y: box.y - 40, width: box.width + 80, height: box.height + 80 }, false);
    const mark = shape("rect", { x: box.x, y: box.y, width: box.width, height: box.height, rx: 2.5, class: "i42-target" });
    rect.parentNode.append(mark);
    setTimeout(() => mark.remove(), 5000);
  }

  Object.assign(C, { readFloor, openFloor, showPeople, goToHash });
})();
