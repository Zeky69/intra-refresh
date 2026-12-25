// Nouvelle carte « Focus timer » : un minuteur, gardé même si la page est fermée.
(() => {
  const I42 = globalThis.I42;
  const { $, h, ring, bar } = I42.kit;
  const { timerState, timerButtons } = I42.kept;
  const { digits } = I42.cardMath;
  const AROUND = 2 * Math.PI * 44; // tour de l'anneau (kit.js, ring)

  // Les vues sont dessinées à 00:00 : tick() pose le temps restant juste après, puis chaque seconde.
  I42.WIDGETS.timer = {
    name: "Focus timer", hint: "Work without checking the time", min: [5, 12], size: [6, 24],
    fields: [{ key: "minutes", label: "Minutes", type: "number", min: 1, max: 180, base: 25 }],
    read: (o, id) => {
      const s = timerState(id, o);
      return { running: s.running, over: !s.left, length: s.length };
    },
    styles: {
      ring: { name: "Ring", draw: (d, o, id) => [
        h("div", "v-center", [ring(100, "00:00", ""), timerButtons(id, o)]),
      ] },
      digits: { name: "Digits", draw: (d, o, id) => [
        h("div", "v-center", [h("div", "v-big", "00:00"), timerButtons(id, o)]),
      ] },
      bar: { name: "Bar", draw: (d, o, id) => [
        h("div", "v-head", [h("strong", "", "Focus"), h("span", "v-time", "00:00")]), bar(100), timerButtons(id, o),
      ] },
    },
    tick(view, o, id) {
      const s = timerState(id, o);
      const node = $(".v-ring strong, .v-big, .v-time", view);
      if (node && node.firstChild.data !== digits(s.left)) node.firstChild.data = digits(s.left);
      const done = s.left / s.length;
      $(".v-ring .on", view)?.setAttribute("stroke-dasharray", `${done * AROUND} ${AROUND}`);
      $(".v-ring", view)?.style.setProperty("--i-ring", done);
      const fill = $(".v-bar i", view);
      if (fill) fill.style.width = `${done * 100}%`;
      if (!s.left && $(".v-buttons .main", view)?.textContent === "Pause") I42.refresh(true);
    },
  };
})();
