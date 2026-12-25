// Nouvelle carte « Clock » : l'heure et la date.
(() => {
  const I42 = globalThis.I42;
  const { $, h, svg } = I42.kit;
  const { day, clock, midnight } = I42.cardMath;

  // Les vues sont dessinées à 00:00 : tick() pose l'heure juste après, puis chaque seconde.
  const digital = () => [h("div", "v-center", [
    h("div", "v-big", "00:00"),
    h("p", "v-sub", day(Date.now(), { weekday: "long", day: "numeric", month: "long" })),
  ])];
  const analog = () => [
    svg("svg", { class: "v-clock", viewBox: "-50 -50 100 100", role: "img", "aria-label": "Clock" }, [
      svg("circle", { r: 47 }),
      ...Array.from({ length: 12 }, (_, i) => svg("line", { y1: -42, y2: i % 3 ? -39 : -35, transform: `rotate(${i * 30})` })),
      svg("line", { class: "hour", y1: 4, y2: -23 }),
      svg("line", { class: "minute", y1: 4, y2: -35 }),
      svg("line", { class: "second", y1: 7, y2: -37 }),
      svg("circle", { class: "dot", r: 2.2 }),
    ]),
  ];
  const page = () => [h("div", "v-page", [
    h("span", "", day(Date.now(), { weekday: "long" })),
    h("strong", "", String(new Date().getDate())),
    h("span", "", day(Date.now(), { month: "long" })),
    h("b", "", "00:00"),
  ])];

  I42.WIDGETS.clock = {
    name: "Clock", hint: "The time, at a glance", min: [4, 9], size: [6, 19],
    read: () => midnight(),
    styles: {
      digital: { name: "Digital", draw: digital },
      analog: { name: "Analog", draw: analog },
      page: { name: "Day page", draw: page },
    },
    tick(view) {
      const now = new Date();
      const node = $(".v-big, .v-page b", view);
      if (node) node.firstChild.data = clock(now);
      const [hh, mm, ss] = [now.getHours(), now.getMinutes(), now.getSeconds()];
      const turns = { hour: hh * 30 + mm / 2, minute: mm * 6 + ss / 10, second: ss * 6 };
      for (const name in turns) $(`.${name}`, view)?.setAttribute("transform", `rotate(${turns[name]})`);
    },
  };
})();
