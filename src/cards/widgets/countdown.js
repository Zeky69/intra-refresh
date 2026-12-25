// Nouvelle carte « Countdown » : les jours qui restent avant une date choisie.
(() => {
  const I42 = globalThis.I42;
  const { h, ring, bar, head, empty } = I42.kit;
  const { DAY, day, readCountdown } = I42.cardMath;

  // Sans date choisie, chaque style le demande.
  const guard = (draw) => (d) => (d.none ? [empty("Choose a date in the settings of this card.")] : draw(d));
  const count = (d) => String(Math.abs(d.left));

  I42.WIDGETS.countdown = {
    name: "Countdown", hint: "Days left before a date you choose", min: [4, 9], size: [6, 20],
    sample: () => ({ left: 42, at: Date.now() + 42 * DAY, label: "Holidays", part: 58, small: "days left" }),
    fields: [
      { key: "label", label: "Name", type: "text", placeholder: "End of the Common Core" },
      { key: "date", label: "Date", type: "date" },
    ],
    read: (o) => readCountdown(o) ?? { none: true },
    styles: {
      number: { name: "Number", draw: guard((d) => [
        h("div", "v-center", [h("div", "v-big", count(d)), h("p", "v-sub", d.small), h("strong", "v-title", d.label)]),
      ]) },
      ring: { name: "Ring", draw: guard((d) => [
        h("div", "v-center", [ring(d.part, count(d), d.small), h("strong", "v-title", d.label)]),
      ]) },
      bar: { name: "Bar", draw: guard((d) => [
        head(d.label, `${count(d)} ${d.small}`),
        bar(d.part),
        h("p", "v-foot", day(d.at, { weekday: "long", day: "numeric", month: "long", year: "numeric" })),
      ]) },
    },
  };
})();
