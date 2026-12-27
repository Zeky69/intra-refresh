// Carte « Milestones » : où en est la personne dans le tronc commun, et combien de jours il lui reste.
(() => {
  const I42 = globalThis.I42;
  const { $, h, ring, bar, head, BOTH } = I42.kit;
  const { day } = I42.cardMath;

  // d.at vaut -1 quand le tronc commun est terminé ; d.left vaut null quand il n'y a pas d'échéance.
  const over = (d) => d.at < 0;
  const milestoneName = (d) => (over(d) ? "Common Core completed" : `Milestone ${d.steps[d.at].n}`);
  const dueText = (d) => (d.due === null || over(d)
    ? ""
    : `${d.late ? "Was due" : "Due"} ${day(d.due, { weekday: "long", day: "numeric", month: "long" })}`);
  const daysText = (d) => (d.late ? `day${d.left === -1 ? "" : "s"} late` : `day${d.left === 1 ? "" : "s"} left`);
  // Dans le dernier pace, le compte à rebours est en rouge, comme sur le site.
  const mood = (d) => `${d.late ? " late" : ""}${d.critical ? " critical" : ""}`;
  const red = (d) => (d.critical ? "v-critical" : "");
  const paceText = (d) => (d.pace && !over(d) ? `Pace ${d.pace}` : "");
  const line = (...parts) => parts.filter(Boolean).join(" · ");
  const daysCount = (d) => String(Math.abs(d.left));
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
        h("span", red(d), over(d) || d.left === null ? "" : `${daysCount(d)} ${daysText(d)}`),
      ]),
      h("div", "v-path", d.steps.map((s) => {
        const step = h("div", stepClass(s), [h("i", "", s.done ? "✓" : s.n), h("span", "", `M${s.n}`)]);
        step.title = `Milestone ${s.n}: ${s.done ? "validated" : s.current ? "in progress" : "to do"}`;
        return step;
      })),
      h("p", "v-foot", [h("span", "", dueText(d)), h("span", "", line(paceText(d), eta))]),
    ];
  }
  function list(d) {
    const now = d.left === null ? "In progress" : `${daysCount(d)} ${daysText(d)}`;
    return [
      head("Milestones", line(paceText(d), `${d.done} of ${d.steps.length}`)),
      h("ol", "v-steps", d.steps.map((s) => h("li", stepClass(s), [
        h("i", "", s.done ? "✓" : s.n),
        h("strong", "", `Milestone ${s.n}`),
        h("span", s.current ? red(d) : "", s.done ? "Validated" : s.current ? now : "To do"),
      ]))),
    ];
  }
  function dial(d) {
    const big = over(d) ? `${d.done}` : d.left === null ? `M${d.steps[d.at].n}` : daysCount(d);
    const small = over(d) ? "validated" : d.left === null ? "" : daysText(d);
    return [h("div", "v-center", [
      ring(d.part, big, small, mood(d).trim()),
      h("strong", "v-title", milestoneName(d)),
      h("p", "v-sub", line(dueText(d), paceText(d))),
      dots(d),
    ])];
  }
  const big = (d, none) => h("div", `v-big${mood(d)}`, over(d) ? "Done" : d.left === null ? none : daysCount(d));
  const days = (d) => [h("div", "v-center", [
    big(d, "–"),
    h("p", "v-sub", [
      h("span", red(d), over(d) ? "Common Core" : d.left === null ? "No deadline" : daysText(d)),
      ...(paceText(d) ? [` · ${paceText(d)}`] : []),
    ]),
  ])];
  function count(d) {
    const title = over(d) || d.left === null ? milestoneName(d) : `${daysText(d)} for M${d.steps[d.at].n}`;
    return [
      h("div", "v-count", [
        over(d) ? big(d) : big(d, `M${d.steps[d.at].n}`),
        h("div", "", [h("strong", `v-title ${red(d)}`.trim(), title), h("p", "v-sub", line(dueText(d), paceText(d)))]),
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
