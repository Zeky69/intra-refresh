// Nouvelle carte « Next event » : le prochain évènement ou examen de l'agenda.
(() => {
  const I42 = globalThis.I42;
  const { h, action, empty, HOME } = I42.kit;
  const { readAgenda } = I42.cardData;
  const { day, whenText } = I42.cardMath;

  function read(o) {
    const root = I42.CARDS.agenda.find();
    const list = root && readAgenda(root);
    if (!list) return null;
    const wanted = (e) => e.at > Date.now() - 36e5 && (!o.exam || e.exam); // commencé il y a moins d'une heure : encore affiché
    return list.find(wanted) ?? { none: true };
  }

  const guard = (draw) => (d) => (d.none ? [empty("Nothing planned.")] : draw(d));
  const tinted = (node, d) => { node.style.setProperty("--c", d.color); return node; };
  const where = (d) => [d.hour, d.place].filter(Boolean).join(", ");

  const ticket = (d) => [tinted(action("v-ticket", [
    h("div", "", [
      h("span", "", day(d.at, { weekday: "short" })),
      h("strong", "", String(new Date(d.at).getDate())),
      h("span", "", day(d.at, { month: "short" })),
    ]),
    h("div", "", [h("strong", "", d.title), h("span", "", where(d))]),
  ], d.open), d)];
  const countdown = (d) => [h("div", "v-center", [
    h("div", "v-big", whenText(d.at)),
    action("v-plain", d.title, d.open),
    h("p", "v-sub", where(d)),
  ])];
  const line = (d) => [tinted(action("v-event big", [
    h("i", ""),
    h("strong", "", d.title),
    h("span", "v-right", whenText(d.at)),
  ], d.open), d)];

  I42.WIDGETS.next = {
    name: "Next event", hint: "The next exam or event of your agenda", pages: HOME, min: [5, 9], size: [8, 16],
    fields: [{ key: "exam", label: "Exams only", type: "check" }],
    // « In 12 min » change avec le temps : la vue est refaite chaque minute.
    read, key: (d) => [d.at, d.title, d.place, Math.floor(Date.now() / 6e4)],
    styles: {
      ticket: { name: "Ticket", draw: guard(ticket) },
      countdown: { name: "Countdown", draw: guard(countdown) },
      line: { name: "One line", draw: guard(line) },
    },
  };
})();
