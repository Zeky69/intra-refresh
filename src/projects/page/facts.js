// Page d'un projet : ses chiffres (« 207 attempts by 171 distinct students… ») en tuiles.
(() => {
  const P = I42.projectPage;
  const { el } = P;
  const { clean, count, many } = P.text;

  const retries = (all, n) => `with ${many(n, "retr").replace(/retrs?$/, n === "1" ? "retry" : "retries")}`;
  // [forme de la phrase, titre de la tuile, ce qu'on garde de la fin]
  const FACTS = [
    [/^([\d,. ]+) attempts?\b(.*)$/i, "Attempts", (rest) => rest.replace(/\bdistinct |\s*\bever\b/g, "")],
    [/^Finished ([\d,. ]+) times?\b(.*)$/i, "Finished", (rest) => rest.replace(/\((\d+) retr(?:y|ies)\)/, retries)],
    [/^([\d,. ]+) students? currently\b(.*)$/i, "Working on it now", (rest) => rest.replace(/^.*?(?=\bin \d)|^.*$/, "")],
    [/^([\d,. ]+) teams? waiting\b(.*)$/i, "Teams waiting for evaluation", () => ""],
  ];

  P.facts = (source) => {
    const tiles = el("div", "i42-numbers", FACTS.map(([, label]) => el("div", "wait", [
      el("b", "", "0"), el("span", "", label), el("small", "", "…"),
    ])));
    source.before(tiles);
    const read = () => {
      const lines = [...source.querySelectorAll("p")];
      if (!lines.length) return false;
      const found = [];
      for (const line of lines) {
        const text = clean(line.textContent);
        const fact = FACTS.find(([shape]) => shape.test(text));
        line.classList.toggle("i42-told", Boolean(fact) || !text);
        if (!fact) continue;
        const [, number, rest] = text.match(fact[0]);
        found.push(el("div", "", [
          el("b", "", count(number.replace(/\D/g, ""))),
          el("span", "", fact[1]),
          el("small", "", clean(fact[2](rest)).replace(/\d{4,}/g, count)),
        ]));
      }
      source.classList.toggle("i42-more-told", lines.some((line) => !line.classList.contains("i42-told"))); // il reste des lignes à lire sous les chiffres
      tiles.replaceChildren(...found);
      tiles.hidden = !found.length;
      return true;
    };
    if (read()) return;
    const watch = new MutationObserver(() => { if (read()) watch.disconnect(); });
    watch.observe(source, { childList: true, subtree: true });
    addEventListener("load", () => setTimeout(() => { if (!read()) tiles.hidden = true; }, 6000));
  };
})();
