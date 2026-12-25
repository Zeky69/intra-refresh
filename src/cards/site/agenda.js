// Carte « Agenda » : les évènements et les examens à venir.
(() => {
  const I42 = globalThis.I42;
  const { h, action, empty, HOME, block, boxed } = I42.kit;
  const { readAgenda } = I42.cardData;
  const { plural, day, midnight, dayTitle, byDay } = I42.cardMath;
  const tinted = (node, color) => { node.style.setProperty("--c", color); return node; };

  const eventRow = (e) => tinted(action("v-event", [
    h("i", ""),
    h("span", "v-when", day(e.at, { day: "numeric", month: "short" })),
    h("strong", "", e.title),
    h("span", "v-right", e.hour),
  ], e.open), e.color);

  function line(d) {
    if (!d.length) return [empty("No events.")];
    return byDay(d).map(([at, list]) => h("div", "v-day", [
      h("strong", "", dayTitle(at)),
      ...list.map((e) => tinted(action("v-point", [
        h("span", "v-when", e.hour),
        h("div", "", [h("strong", "", e.title), h("span", "", [e.length, e.place].filter(Boolean).join(", "))]),
      ], e.open), e.color)),
    ]));
  }

  // ---------- Style « Month » ----------
  let month = null; // mois affiché ; null = celui du premier évènement
  let picked = null; // jour choisi dans le calendrier
  function dayCell(date, events) {
    const mine = events.filter((e) => midnight(e.at) === date.getTime());
    const name = String(date.getDate());
    const label = `${day(date, { day: "numeric", month: "long" })}, ${plural(mine.length, "event")}`;
    const pick = () => { picked = date.getTime(); I42.refresh(true); };
    const cell = mine.length ? tinted(action("", name, pick, label), mine[0].color) : h("span", "", name);
    if (date.getTime() === midnight()) cell.classList.add("today");
    if (date.getTime() === picked) cell.classList.add("picked");
    if (date.getDate() === 1) cell.style.gridColumnStart = ((date.getDay() + 6) % 7) + 1;
    return cell;
  }
  function monthView(events) {
    const first = month ?? new Date(events[0]?.at ?? Date.now()).setDate(1);
    const start = new Date(first);
    const [year, index] = [start.getFullYear(), start.getMonth()];
    const count = new Date(year, index + 1, 0).getDate();
    const move = (n) => () => { month = new Date(year, index + n, 1).getTime(); picked = null; I42.refresh(true); };
    const cells = Array.from({ length: count }, (_, i) => dayCell(new Date(year, index, i + 1), events));
    const inMonth = events.filter((e) => new Date(e.at).getMonth() === index && new Date(e.at).getFullYear() === year);
    const list = picked ? inMonth.filter((e) => midnight(e.at) === picked) : inMonth;
    return [h("div", "v-month", [
      h("div", "v-calendar", [
        h("div", "v-month-head", [
          action("", "‹", move(-1), "Previous month"),
          h("strong", "", day(first, { month: "long", year: "numeric" })),
          action("", "›", move(1), "Next month"),
        ]),
        h("div", "v-days", [..."MTWTFSS"].map((letter) => h("b", "", letter)).concat(cells)),
      ]),
      list.length ? h("div", "v-rows", list.map(eventRow)) : empty("No events this month."),
    ])];
  }

  I42.CARDS.agenda = {
    name: "Agenda", pages: HOME, min: [6, 14],
    find: block("agenda"), mount: boxed,
    read: readAgenda, key: (d) => [d.map((e) => [e.at, e.title, e.place]), month, picked],
    styles: {
      classic: { name: "Dates" },
      line: { name: "Timeline", draw: line },
      rows: { name: "Compact", draw: (d) => (d.length ? [h("div", "v-rows", d.map(eventRow))] : [empty("No events.")]) },
      month: { name: "Month", draw: monthView },
    },
  };
})();
