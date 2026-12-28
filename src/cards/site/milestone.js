// Carte « Milestones » : où en est la personne dans le tronc commun, et combien de jours il lui reste.
(() => {
  const I42 = globalThis.I42;
  const { $, h, ring, bar, head, BOTH } = I42.kit;
  const { day } = I42.cardMath;

  // Pendant un freeze (d.frozen), le grand chiffre est celui du freeze, en bleu glace ; les jours de milestone qui resteront après sont écrits dessous.
  // d.at vaut -1 quand le tronc commun est terminé ; d.left vaut null quand il n'y a pas d'échéance.
  const over = (d) => d.at < 0;
  const milestoneName = (d) => (over(d) ? "Common Core completed" : `Milestone ${d.steps[d.at].n}`);
  const dueText = (d) => (d.due === null || over(d)
    ? ""
    : `${d.late ? "Was due" : "Due"} ${day(d.due, { weekday: "long", day: "numeric", month: "long" })}`);
  const leftText = (d) => (d.late ? `day${d.left === -1 ? "" : "s"} late` : `day${d.left === 1 ? "" : "s"} left`);
  const daysText = (d) => (d.frozen ? `day${d.frozen.days === 1 ? "" : "s"} frozen` : leftText(d));
  const daysCount = (d) => String(d.frozen ? d.frozen.days : Math.abs(d.left));
  const counting = (d) => Boolean(d.frozen) || (!over(d) && d.left !== null); // y a-t-il des jours à compter ?
  // Dans le dernier pace, le compte à rebours est en rouge, comme sur le site.
  const mood = (d) => (d.frozen ? " critical frozen" : `${d.late ? " late" : ""}${d.critical ? " critical" : ""}`);
  const red = (d) => (d.frozen ? "v-critical v-frozen" : d.critical ? "v-critical" : "");
  const paceText = (d) => (d.pace && !over(d) ? `Pace ${d.pace}` : "");
  const after = (d) => I42.milestones.afterFreeze(d);
  const afterText = (d) => after(d).map((node) => `${node.textContent} after`).join("");
  const line = (...parts) => parts.filter(Boolean).join(" · ");
  const stepClass = (s) => (s.done ? "done" : s.current ? "current" : "");
  const dots = (d) => h("div", "v-dots", d.steps.map((s) => {
    const dot = h("i", stepClass(s));
    dot.title = `Milestone ${s.n}`;
    return dot;
  }));

  function path(d) {
    const eta = d.eta ? `Common Core ETA ${day(d.eta, { day: "numeric", month: "short", year: "numeric" })}` : "";
    return [
      h("div", "v-head", [
        h("strong", "", milestoneName(d)),
        h("span", red(d), counting(d) ? `${daysCount(d)} ${daysText(d)}` : ""),
      ]),
      h("div", "v-path", d.steps.map((s) => {
        const step = h("div", stepClass(s), [h("i", "", s.done ? "✓" : s.n), h("span", "", `M${s.n}`)]);
        step.title = `Milestone ${s.n}: ${s.done ? "validated" : s.current ? "in progress" : "to do"}`;
        return step;
      })),
      h("p", "v-foot", [h("span", "", dueText(d)), h("span", "", line(afterText(d), paceText(d), eta))]),
    ];
  }
  function list(d) {
    const now = counting(d) ? `${daysCount(d)} ${daysText(d)}` : "In progress";
    return [
      head("Milestones", line(paceText(d), `${d.done} of ${d.steps.length}`)),
      h("ol", "v-steps", d.steps.map((s) => h("li", stepClass(s), [
        h("i", "", s.done ? "✓" : s.n),
        h("strong", "", `Milestone ${s.n}`),
        h("span", s.current ? red(d) : "", s.done ? "Validated" : s.current ? [now, ...after(d)] : "To do"),
      ]))),
    ];
  }
  function dial(d) {
    const circle = (...args) => { const node = ring(...args); node.lastChild.append(...after(d)); return node; };
    const big = counting(d) ? daysCount(d) : over(d) ? `${d.done}` : `M${d.steps[d.at].n}`;
    const small = counting(d) ? daysText(d) : over(d) ? "validated" : "";
    return [h("div", "v-center", [
      circle(d.frozen ? 100 : d.part, big, small, mood(d).trim()),
      h("strong", "v-title", milestoneName(d)),
      h("p", "v-sub", line(dueText(d), paceText(d))),
      dots(d),
    ])];
  }
  const big = (d, none) => h("div", `v-big${mood(d)}`, counting(d) ? daysCount(d) : over(d) ? "Done" : none);
  const days = (d) => [h("div", "v-center", [
    big(d, "–"),
    h("p", "v-sub", [
      h("span", red(d), counting(d) ? daysText(d) : over(d) ? "Common Core" : "No deadline"),
      ...[afterText(d), paceText(d)].filter(Boolean).map((part) => ` · ${part}`),
    ]),
  ])];
  function count(d) {
    const title = over(d) || !counting(d) ? milestoneName(d) : `${daysText(d)} ${d.frozen ? "on" : "for"} M${d.steps[d.at].n}`;
    return [
      h("div", "v-count", [
        over(d) ? big(d) : big(d, `M${d.steps[d.at].n}`),
        h("div", "", [h("strong", `v-title ${red(d)}`.trim(), title), h("p", "v-sub", line(afterText(d), dueText(d), paceText(d)))]),
      ]),
      bar(d.part),
    ];
  }

  I42.CARDS.milestone = {
    name: "Milestones", pages: BOTH, min: [5, 12], own: true, ours: true, wide: true, whole: true, setting: "track",
    find: () => $(".i42-track"),
    read: () => I42.track(),
    styles: {
      classic: { name: "Timeline", tall: 21, min: [10, 14] },
      path: { name: "Path", tall: 20, draw: path },
      list: { name: "Checklist", tall: 40, draw: list },
      dial: { name: "Dial", tall: 30, draw: dial },
      days: { name: "Days left", tall: 14, draw: days },
      count: { name: "Countdown", tall: 15, draw: count },
    },
  };
})();
