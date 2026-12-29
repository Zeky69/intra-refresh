// Frise des milestones, reprise de la V3 : la carte sous la bannière. Les données viennent de milestones-v3.js.
(() => {
  const { $, $$, el, svg } = I42.dom;
  const { showDate, parseDate, plural } = I42.format;
  const { goalDate, lastPace, freeze, otherLogin } = I42.page;
  const { state, onMyProfile } = I42;
  const M = I42.milestones;

  // La frise à montrer : la tienne, ou celle de la personne affichée.
  const shownTimeline = () => (onMyProfile() ? state.timeline : state.timelines[otherLogin()] ?? null);
  // La deadline, le dernier pace et le freeze viennent de la bannière du site.
  const infoOf = (t) => M.trackInfo(t, parseDate(goalDate("milestone")), lastPace(), freeze());

  function buildRing(percent, value, unit, label) {
    const circle = { cx: 60, cy: 60, r: 54, pathLength: 100 };
    const part = Math.max(0, Math.min(100, percent));
    const drawing = svg("svg", { viewBox: "0 0 120 120", "aria-hidden": "true" }, [svg("circle", circle)]);
    if (part > 0) drawing.append(svg("circle", { ...circle, class: "on", "stroke-dasharray": `${part} 100` }));
    const node = el("div", "i42-ring", [drawing, el("strong", "", value), el("span", "", unit)], { role: "img", "aria-label": label, title: label });
    node.style.setProperty("--i-ring", part / 100); // lu par styles/effects/rings.css
    return node;
  }

  // Pendant le chargement : la même carte avec des données factices masquées, donc exactement la même taille.
  function buildWait() {
    const steps = [2, 7, 18, 17, 6, 39, 11].map((w, i) => ({ label: `M.${i}`, w, done: false }));
    const months = Array.from({ length: 16 }, () => ({ label: "Jan", w: 6 }));
    const card = buildCard({ eta: "01/01/2027", pace: "15", elapsed: 0, total: 22, steps, months, now: 0, at: Date.now() });
    card.classList.add("i42-wait");
    for (const node of $$("[title], [role]", card)) for (const name of ["title", "role", "aria-label"]) node.removeAttribute(name);
    for (const child of card.children) child.setAttribute("aria-hidden", "true");
    card.setAttribute("role", "status");
    card.setAttribute("aria-label", "Loading milestones");
    return card;
  }

  function buildFailed() {
    const link = el("a", "i42-sync", "Open intra v3");
    link.href = M.v3Page();
    link.target = "_blank";
    const text = "Milestones could not be loaded. Check that you are signed in to the v3 intra.";
    return el("section", "i42-track i42-track-empty", [el("p", "", text), link]);
  }

  // Pendant un freeze, l'anneau a deux étages : les jours de freeze en bleu glace, un trait, puis les jours de milestone qui resteront après.
  // Rend une liste, vide s'il n'y a pas d'échéance. Sert aussi à la vue « Dial » (cards/site/milestone.js).
  function afterFreeze({ frozen, critical }) {
    if (!frozen || frozen.after === null) return [];
    const { after } = frozen;
    return [el("em", `i42-after${critical ? " critical" : ""}`, `${plural(Math.abs(after), "day")} ${after < 0 ? "late" : "left"}`)];
  }
  function buildDial(t, info) {
    const { at, done, left, late, critical, frozen } = info;
    if (frozen) {
      const rest = afterFreeze(info);
      const dial = buildRing(100, String(frozen.days), `day${frozen.days === 1 ? "" : "s"} frozen`, `Frozen until ${showDate(frozen.until)}${rest.length ? `, then ${rest[0].textContent} for the milestone` : ""}`);
      dial.append(...rest);
      dial.classList.add("critical", "frozen");
      return dial;
    }
    if (at < 0) return buildRing(100, `${done}/${t.steps.length}`, "milestones", "Every milestone is validated");
    if (left === null) return null;
    const count = Math.abs(left);
    const dial = buildRing(
      t.total ? 100 - (left / t.total) * 100 : 0,
      String(count),
      `day${count === 1 ? "" : "s"} ${late ? "late" : "left"}`,
      late ? `Deadline passed ${plural(count, "day")} ago` : `${plural(count, "day")} left before the milestone deadline`,
    );
    if (late) dial.classList.add("late");
    if (critical) dial.classList.add("critical");
    return dial;
  }

  function buildCard(t) {
    const info = infoOf(t);
    const { at, done, due, late, eta, pace, frozen } = info;
    const dial = buildDial(t, info);

    const facts = [["Frozen until", frozen && showDate(frozen.until)], ["Common Core ETA", eta && showDate(eta)], ["Pace", pace], ["Validated", `${done} of ${t.steps.length}`]]
      .filter(([, value]) => value)
      .map(([label, value]) => el("div", "", [el("span", "", label), el("strong", "", value)]));

    const steps = info.steps.map((s) => {
      const node = el("div", `i42-step${s.done ? " done" : s.current ? " current" : ""}`, [el("b", "", `M${s.n}`), el("i", "")]);
      node.style.width = `${s.width}%`;
      node.style.setProperty("--i-spent", `${s.spent}%`);
      node.title = `Milestone ${s.n}: ${s.done ? "validated" : s.current ? "in progress" : "to do"}`;
      return node;
    });
    const months = info.months.map((m) => {
      const node = el("span", "", m.w < 3 ? "" : m.label);
      node.style.flexGrow = m.w;
      return node;
    });
    const day = due !== null && new Date(due).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    return el("section", `i42-track${dial ? " i42-dialed" : ""}`, [
      ...(dial ? [dial] : []),
      el("div", "i42-track-head", [
        el("div", "", [
          el("div", "i42-title", at < 0 ? "Common Core completed" : `Milestone ${info.steps[at].n}`),
          ...(at >= 0 && day ? [el("p", "i42-sub", `${late ? "Was due" : "Due"} ${day}`)] : []),
        ]),
        el("div", "i42-facts", facts),
      ]),
      el("div", "i42-scroll", [el("div", "i42-chart", [el("div", "i42-steps", steps), el("div", "i42-months", months)])]),
    ]);
  }

  // Le site remplit sa bannière après coup : la frise suit, seulement si ce qu'elle montre change.
  let said = "";
  let drawn = "";
  const summary = (t) => { const { due, critical, pace, frozen } = infoOf(t); return `${due} ${critical} ${pace} ${frozen?.days} ${frozen?.until}`; };
  function bannerMoved(t) {
    const now = `${goalDate("milestone")} ${lastPace()} ${freeze()?.days}`;
    if (now === said) return false;
    said = now;
    return Boolean(t) && summary(t) !== drawn;
  }

  // La frise déjà en place garde son élément : l'enlever puis en remettre une autre faisait recalculer tout ce qui la suit dans la page.
  let last = null; // { classes, children } de la dernière carte construite
  function lay(card, old, banner) {
    const now = { classes: [...card.classList], children: [...card.childNodes] };
    if (!old || !last || old.previousElementSibling !== banner) { old?.remove(); banner.after(card); } else {
      old.classList.remove(...last.classes);
      old.classList.add(...now.classes);
      for (const node of last.children) node.remove();
      old.prepend(...now.children); // ce que board/ y a ajouté (vue, poignées, bord) reste
    }
    last = now;
  }
  function renderTrack(force) {
    if (force) M.state.ready = true;
    const old = $(".i42-track");
    if (old && !force && !bannerMoved(shownTimeline())) return;
    const banner = $(".container-item.profile-item");
    if (!banner || !state.on || !state.track || !(onMyProfile() || otherLogin())) return void old?.remove();
    const t = shownTimeline();
    drawn = t ? summary(t) : "";
    const card = t ? buildCard(t) : state.failed ? buildFailed() : buildWait();
    if (old?.matches(".i42-wait") && !card.matches(".i42-wait")) card.classList.add("i42-in");
    lay(card, old, banner);
  }

  Object.assign(M, { shownTimeline, renderTrack, afterFreeze });
  // Pour les autres styles de la carte (src/cards/).
  I42.track = () => { const t = shownTimeline(); return t && state.track ? infoOf(t) : null; };

  I42.onScan(() => renderTrack());
  I42.settings.onLoaded(() => renderTrack(true));
  I42.settings.onChanged((changes) => {
    if (["on", "track", "timeline", "timelines"].some((key) => key in changes)) renderTrack(true);
  });
})();
