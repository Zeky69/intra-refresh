// Page de correction : un récapitulatif juste avant l'envoi, pour ne pas laisser un « No » par oubli (le site coche « No » d'avance).
// Il lit les réponses et mène à la question. Il ne répond, ne coche et n'envoie jamais rien.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, el, button, calm } = I42.dom;
  if (location.hostname !== "projects.intra.42.fr" || !/^\/scale_teams\/\d+\/edit\/?$/.test(location.pathname)) return;

  let texts = null;
  let panel = null;
  let shown = ""; // ce que le récapitulatif montre : on ne le refait que s'il change
  const seen = new WeakSet(); // questions où la personne a cliqué : un « No » choisi n'est pas un oubli
  const clean = (node) => node?.textContent.replace(/\s+/g, " ").trim() ?? "";
  const isBonus = (title) => /\bbonus\b/i.test(title);

  // ---------- Lecture ----------
  // Oui : le bouton vert du site, ou le premier des deux.
  function readYesNo(radios) {
    const labelOf = (radio) => radio.labels?.[0];
    const yes = radios.find((radio) => labelOf(radio)?.classList.contains("btn-success")) ?? radios[0];
    return { ok: yes.checked, kind: radios.some((radio) => radio.checked) ? "no" : "none" };
  }
  function readAnswer(answers) {
    const range = $('input[type="range"]', answers);
    if (range) return { ok: Number(range.value) > (Number(range.min) || 0), kind: "zero" };
    const radios = $$('input[type="radio"]', answers);
    return radios.length > 1 ? readYesNo(radios) : null;
  }
  // Dans l'ordre de la page : { name, bonus, ok, kind, node }. Une réponse d'un genre inconnu est laissée de côté.
  function readQuestions(form) {
    const list = [];
    for (const section of $$(".scale-section-item", form)) {
      if (section.closest(".hidden")) continue; // un drapeau comme « Empty work » retire les questions
      const title = clean($(".section-header h3", section));
      let name = null;
      for (const node of $$(".scale-question-name, .scale-question-answers", section)) {
        if (node.matches(".scale-question-name")) { name = node; continue; }
        const answer = readAnswer(node);
        if (!answer) continue;
        const label = clean(name) || title;
        list.push({ ...answer, name: label, bonus: isBonus(title) || isBonus(label), node: name ?? node, answers: node });
      }
    }
    return list;
  }

  // ---------- Dessin ----------
  function goTo({ node, answers }) {
    node.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
    $("input:checked, input", answers)?.focus({ preventScroll: true });
    for (const old of $$(".i42-recap-here")) old.classList.remove("i42-recap-here");
    answers.classList.add("i42-recap-here");
    setTimeout(() => answers.classList.remove("i42-recap-here"), 2400);
  }
  const stateOf = ({ kind, answers }) => (kind === "no" && !seen.has(answers) ? texts.recapLeft : { no: texts.recapNo, none: texts.recapNone, zero: texts.recapZero }[kind]);
  function part(title, list, bonus) {
    const done = list.filter((question) => question.ok).length;
    const bar = el("i", "");
    bar.style.width = `${(done / list.length) * 100}%`;
    const rows = list.filter((question) => !question.ok).map((question) => {
      const forgotten = !seen.has(question.answers);
      return el("li", "", [button(forgotten && !bonus ? "left" : "", [el("span", "", question.name), el("em", "", stateOf(question))], () => goTo(question))]);
    });
    return el("section", `i42-recap-part${done === list.length ? " full" : ""}${bonus ? " bonus" : ""}`, [
      el("div", "i42-recap-head", [el("strong", "", title), el("b", "", `${done} / ${list.length}`)]),
      el("div", "i42-recap-bar", [bar]),
      rows.length ? el("ul", "", rows) : el("p", "", texts.recapFull),
    ]);
  }
  function draw(submit, questions) {
    const key = JSON.stringify([texts.recapTitle, questions.map((q) => [q.name, q.bonus, q.ok, q.kind, seen.has(q.answers)])]);
    if (panel?.isConnected && key === shown) return;
    shown = key;
    const main = questions.filter((question) => !question.bonus);
    const extra = questions.filter((question) => question.bonus);
    const next = el("div", "i42-recap scale-div", [
      el("h3", "", texts.recapTitle),
      ...(main.length ? [part(texts.recapMain, main, false)] : []),
      ...(extra.length ? [part("Bonus", extra, true)] : []),
    ]);
    if (panel?.isConnected) panel.replaceWith(next);
    else submit.before(next);
    panel = next;
  }

  function update() {
    const submit = $(".scale-team-container .scale-final-submit");
    const form = submit?.closest("form");
    const questions = form && texts && I42.state.on ? readQuestions(form) : [];
    if (!questions.length) { panel?.remove(); panel = null; return; }
    follow(form);
    draw(submit, questions);
  }

  // ---------- Suivi ----------
  let followed = null;
  function follow(form) {
    if (followed === form) return;
    followed = form;
    const touch = (event) => {
      const answers = event.target.closest?.(".scale-question-answers");
      // Un clic sur le libellé suffit : « No » déjà coché ne prévient de rien, et c'est pourtant un choix.
      if (event.isTrusted && answers && (event.type !== "click" || event.target.closest("label, input, .rangeslider"))) seen.add(answers);
      I42.scan();
    };
    for (const type of ["click", "input", "change"]) form.addEventListener(type, touch);
    // Le curseur du site ne prévient que son propre script : on suit la barre qu'il redessine.
    const watch = new MutationObserver(I42.scan);
    for (const answers of $$(".scale-question-answers", form)) watch.observe(answers, { attributes: true, attributeFilter: ["style"], subtree: true });
  }

  chrome.storage.sync.get({ lang: "" }, ({ lang }) => {
    const { TEXTS, pick } = globalThis.I42_LANGS;
    texts = TEXTS[pick(lang, chrome.i18n.getUILanguage())];
    I42.scan();
  });
  I42.onScan(update);
  I42.settings.onChanged(update);
})();
