// Formulaire de feedback : des boutons de 0 à 4 pilotent les curseurs d'origine, qui restent les champs envoyés.
// L'extension ne valide jamais le formulaire à ta place.
// Il est dans ta langue : il t'aide à noter, il ne fait pas partie de la page.
(() => {
  const { $, $$, el } = I42.dom;
  let texts = null;
  chrome.storage.sync.get({ lang: "" }, ({ lang }) => {
    const { TEXTS, pick } = globalThis.I42_LANGS;
    texts = TEXTS[pick(lang, chrome.i18n.getUILanguage())];
    I42.scan();
  });

  // Les boutons d'une question. onRate est appelé à chaque note donnée.
  function buildRate(range, label, onRate) {
    const WORDS = texts.words;
    const min = Number(range.min) || 0;
    const total = Number(range.max) - min + 1;
    const word = (i) => (total === WORDS.length ? WORDS[i] : i === 0 ? WORDS[0] : i === total - 1 ? WORDS.at(-1) : "");
    const steps = Math.min(6, total - 1);
    const bars = Array.from({ length: steps }, (_, i) => {
      const bar = el("i", "");
      bar.style.setProperty("--i-k", steps > 1 ? i / (steps - 1) : 1);
      return bar;
    });
    const verdict = el("span", "", texts.rate);
    const group = el("div", "i42-rate");
    const buttons = [];
    for (let n = min; n <= Number(range.max); n++) {
      const button = el("button", "", String(n));
      button.type = "button"; // surtout pas "submit"
      button.setAttribute("aria-label", [String(n), word(n - min)].filter(Boolean).join(", "));
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        range.value = n;
        range.dispatchEvent(new Event("input", { bubbles: true }));
        range.dispatchEvent(new Event("change", { bubbles: true }));
        buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
        bars.forEach((bar, i) => bar.classList.toggle("on", i < Math.round(((n - min) / (total - 1)) * bars.length)));
        verdict.textContent = word(n - min) || String(n);
        group.classList.add("set");
        onRate();
      });
      buttons.push(button);
    }
    const shown = el("div", "i42-verdict", [el("span", "i42-bars", bars), verdict]);
    shown.setAttribute("aria-hidden", "true");
    group.append(shown, el("div", "i42-cells", buttons));
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", label || texts.mark);
    return group;
  }

  function enhanceFeedback() {
    const form = $("#feedback_form:not([data-i42])");
    if (!form || !texts || !I42.state.on) return;
    form.dataset.i42 = "";
    const ranges = $$('input[type="range"]', form);
    const pips = ranges.map(() => el("i", ""));
    const message = el("span", "");
    const status = el("p", "i42-rated", [el("span", "i42-pips", pips), message]);
    status.setAttribute("role", "status");
    const rated = new Set();
    const count = () => {
      const left = ranges.length - rated.size;
      message.textContent = left ? texts.rated(rated.size, ranges.length) : texts.complete;
      pips.forEach((pip, i) => pip.classList.toggle("on", rated.has(ranges[i])));
      status.classList.toggle("complete", !left);
    };
    for (const range of ranges) {
      const question = $(".help-block", range.parentElement);
      const [, main, hint] = question?.textContent.match(/^\s*([^(]+?)\s*(\(.*\))?\s*$/) ?? [];
      if (hint) question.replaceChildren(`${main} `, el("span", "i42-hint", hint));
      (question || range).after(buildRate(range, main, () => { rated.add(range); count(); }));
    }
    if (ranges.length) { count(); $('[type="submit"]', form)?.before(status); }
  }

  I42.onScan(enhanceFeedback);
})();
