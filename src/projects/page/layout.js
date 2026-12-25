// Page d'un projet et page d'équipe : titre, étiquettes et blocs d'équipe.
(() => {
  const P = I42.projectPage;
  const { el } = P;
  const { clean, count, many } = P.text;

  // « about 150 hours » -> « About 150 hours », « 15836 XP » -> « 15,836 XP »
  const tag = (part) => (/^\d+ XP$/.test(part) ? `${count(part.split(" ")[0])} XP` : part[0].toUpperCase() + part.slice(1));

  // « Group – about 150 hours – 15836 XP » et « between 2 and 3 students » passent en étiquettes sous le titre.
  function header(show) {
    const title = show.querySelector(".project-header");
    const items = [...show.querySelectorAll(".project-summary > .project-summary-item")];
    const line = items.find((i) => !i.querySelector("a, button, form")
      && /\bXP\b|\bhours?\b|\bdays?\b/.test(i.textContent) && /^\s*(solo|group)\b/i.test(i.textContent));
    const size = items.find((i) => i.querySelector(".icon-contacts-2") && !i.querySelector("a, button, form"));
    const sizeText = clean(size?.textContent);
    const people = sizeText.match(/between (\d+) and (\d+)/) ?? sizeText.match(/contain (?:exactly )?(\d+)/);
    const tags = line ? clean(line.textContent).split(/\s*[–-]\s+/).filter(Boolean).map(tag) : [];
    if (people) tags.splice(1, 0, people[2] ? `${people[1]} to ${people[2]} students` : many(people[1], "student"));
    if (!title || !tags.length) return;
    title.append(el("ul", "i42-chips", tags.map((t) => el("li", "", t))));
    line.classList.add("i42-told");
    if (people) size.classList.add("i42-told");
  }

  // Les listes « Network<br>Gaming<br> » deviennent des étiquettes.
  function chips(list) {
    const words = [...list.childNodes].filter((n) => n.nodeType === 3).map((n) => clean(n.data)).filter(Boolean);
    if (!words.length || list.querySelector(":scope > :not(br)")) return;
    list.classList.add("i42-told");
    list.after(el("ul", "i42-chips", words.map((w) => el("li", "", w))));
  }

  const STEPS = { "locked?": "Locked", "closed?": "Closed", "corrected?": "Evaluated" };
  function team(node) {
    node.classList.add("container-inner-item", "boxed");
    const label = (n) => clean(n.getAttribute("data-original-title") || n.getAttribute("title"));
    for (const dot of node.querySelectorAll(".team-status-dot")) {
      const step = STEPS[label(dot)];
      if (step) dot.dataset.i42Step = step;
    }
    for (const user of node.querySelectorAll(".team-user-item > a[href*='/users/']")) {
      user.dataset.i42Login = user.getAttribute("href").split("/users/")[1].split(/[/?#]/)[0];
    }
    for (const rating of node.querySelectorAll(".feedback-item")) {
      const text = label(rating);
      if (text) rating.dataset.i42Label = /rated/i.test(text) ? "Rating" : { Punctuality: "Punctual" }[text] ?? text;
    }
  }

  Object.assign(P, { header, chips, team });
})();
