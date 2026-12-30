// Notifications, une par ligne : quand (ou une icône), quoi, où.
// Le texte d'origine reste dans la page si l'extension est coupée.
(() => {
  const { $, $$, el } = I42.dom;
  const { MINUTE, HOUR, DAY, age, parseDate, shortDate, today } = I42.format;
  const { state } = I42;

  const subject = (text) => ({
    event: text.match(/^Event (.+?)\s+is now available on your campus\.?$/)?.[1],
    project: text.match(/^Project "(.+)" is now available/)?.[1],
  });
  function line({ icon, title, sub, when, id }) {
    const view = el("div", "i42-notif", [
      el("div", "i42-notif-tile", [icon]), el("div", "i42-notif-text", [el("strong", "", title), el("span", "", sub)]), el("time", "", when),
    ]);
    if (id) view.dataset.event = id;
    return view;
  }

  // ---------- Le menu de la v3 ----------
  // Fait par React à chaque ouverture : on ajoute notre ligne dans chaque lien, et la sienne se cache (pages/v3.css). Il donne le jour, pas l'heure.
  function ageOfDay(date) {
    const at = parseDate(date);
    if (at === null) return date;
    const days = Math.round((today() - at) / DAY);
    return days <= 0 ? "today" : days < 7 ? `${days} d` : shortDate(new Date(at));
  }
  function renderV3() {
    if (!state.on) return;
    const all = $('[role="menu"] a[href$="/notifications"]');
    const box = all?.closest('[role="menu"]');
    if (!box) return;
    if (!box.classList.contains("i42-v3-notifs")) box.classList.add("notifications-container", "i42-v3-notifs");
    for (const link of $$('[role="menuitem"] a', box)) {
      if (link === all || $(":scope > .i42-notif", link)) continue;
      const [kind, date, text] = $$("p", link).map((node) => node.textContent.trim().replace(/\s+/g, " "));
      if (!text) continue;
      const { event, project } = subject(text);
      link.append(line({
        icon: I42.glyph(event ? "agenda" : project ? "projects" : "bell"), title: event ?? project ?? kind, sub: event || project ? kind : text,
        when: ageOfDay(date), id: event && link.href.match(/\/events\/(\d+)/)?.[1],
      }));
    }
    readEvents(box);
  }

  function renderNotifications() {
    const box = $(".notifications-container");
    if (!box || !state.on) return;
    for (const item of $$(".menu-drop-item:not([data-i42])", box)) {
      item.dataset.i42 = "";
      const content = $(".menu-drop-content", item);
      const text = content?.querySelector(".menu-drop-text")?.textContent.trim().replace(/\s+/g, " ");
      if (!text || $(".menu-drop-actions, .menu-drop-progress, .menu-drop-image", item)) continue; // boutons, images : on ne touche pas
      const kind = $(".menu-drop-title", content)?.textContent.trim() ?? "";
      const { event, project } = subject(text);
      const id = event && $("a", item)?.href.match(/\/events\/(\d+)/)?.[1];
      const sent = new Date($("[data-short-date]", content)?.dataset.shortDate ?? NaN);
      const icon = event ? "iconf-calendar-1" : project ? "icon-network-2-1" : "iconf-bell";
      const view = line({ icon: el("span", icon, ""), title: event ?? project ?? kind, sub: event || project ? kind : text, when: age(sent), id });
      content.after(view);
      item.classList.add("i42-notif-item");
    }
    if (box.classList.contains("open")) readEvents(box);
  }

  // ---------- Date et lieu des événements ----------
  let events = null; // id -> { at, end, place, seen }, lu une fois sur la page de l'événement puis gardé

  function showEvent(view, event) {
    delete view.dataset.event;
    view.classList.remove("i42-asking");
    if (!event?.at) return;
    const at = new Date(event.at);
    const ended = event.end < Date.now();
    $(".i42-notif-tile", view).replaceChildren(
      el("strong", "", String(at.getDate())),
      el("span", "", at.toLocaleDateString("en-GB", { month: "short" })),
    );
    const hour = at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const when = `${at.toLocaleDateString("en-GB", { weekday: "short" })} ${hour}`;
    $(".i42-notif-text span", view).textContent = ended ? "Ended" : [when, event.place].filter(Boolean).join(", ");
    view.classList.toggle("ended", ended);
  }

  let reading = false;
  async function readEvents(box) {
    if (reading) return;
    const waiting = $$(".i42-notif[data-event]", box);
    if (!waiting.length) return;
    reading = true;
    events ??= (await chrome.storage.local.get({ eventDates: {} })).eventDates;
    for (const [id, event] of Object.entries(events)) if (event.end > Date.now() && Date.now() - event.seen > DAY) delete events[id];
    const missing = waiting.filter((view) => {
      const known = events[view.dataset.event];
      if (known) showEvent(view, known);
      return !known;
    });
    // La page de l'événement ne se lit que depuis les profils ; ailleurs, on montre ce qui est déjà connu.
    if (!I42.onProfiles) missing.splice(0).forEach((view) => showEvent(view, null));
    missing.forEach((view) => view.classList.add("i42-asking"));
    const next = async () => {
      for (let view; (view = missing.shift()); ) {
        const id = view.dataset.event;
        const event = await readEvent(id).catch(() => null);
        if (event) events[id] = event;
        showEvent(view, event);
      }
    };
    const asked = missing.length;
    await Promise.all([next(), next(), next(), next()]);
    if (asked) {
      const recent = Object.entries(events).sort((a, b) => b[0] - a[0]).slice(0, 60);
      chrome.storage.local.set({ eventDates: Object.fromEntries(recent) });
    }
    reading = false;
    if ($(".i42-notif[data-event]", box)) readEvents(box);
  }

  const UNITS = { minute: MINUTE, heure: HOUR, hour: HOUR, jour: DAY, day: DAY };
  async function readEvent(id) {
    const response = await fetch(`${I42.PROFILE}/events/${id}`, { credentials: "include", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return null;
    const details = $("aside.details", new DOMParser().parseFromString(await response.text(), "text/html"));
    const parts = [...(details?.querySelectorAll("span") ?? [])];
    const start = parts.find((part) => part.dataset.longDate)?.dataset.longDate.match(/^(\S+) (\S+) ([+-]\d\d):?(\d\d)$/);
    if (!start) return null;
    const at = Date.parse(`${start[1]}T${start[2]}${start[3]}:${start[4]}`);
    const length = parts
      .map((part) => part.textContent.trim().match(/^(?:environ |about )?(\d+|une?|an?|one) (minute|heure|hour|jour|day)s?$/))
      .find(Boolean);
    const unit = UNITS[length?.[2]] ?? HOUR;
    const place = ($(".event-location", details)?.textContent ?? "")
      .replace(/[\p{Extended_Pictographic}\uFE0F]/gu, "").trim().replace(/\s+/g, " ").split(/ [–-] |, /)[0];
    return { at, end: at + (length ? Number(length[1]) || 1 : 2) * unit, place, seen: Date.now() };
  }

  I42.onScan(I42.onV3 ? renderV3 : renderNotifications);
})();
