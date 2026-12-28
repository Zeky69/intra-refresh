// Page « Feedbacks logs » : combien il y en a par partie, le détail de chaque note, et les commentaires avec leurs retours à la ligne.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, el } = I42.dom;
  if (location.hostname !== "projects.intra.42.fr" || !/^\/users\/[^/]+\/feedbacks\/?$/.test(location.pathname)) return;

  // « Nice: 4 / 4 Rigorous: 3 / 4 », la bulle du site : [{ name, got, max }].
  const readDetails = (text) => [...(text ?? "").matchAll(/([^:\d\s/][^:\n]*?)\s*:\s*(\d+)\s*\/\s*(\d+)/g)].map(([, name, got, max]) => ({ name: name.trim(), got: Number(got), max: Number(max) }));

  // Le site entoure chaque commentaire de lignes vides : sans elles, on peut garder les vrais retours à la ligne.
  function tidy(comment) {
    const [first, last] = [comment.firstChild, comment.lastChild];
    if (first?.nodeType === Node.TEXT_NODE) first.data = first.data.trimStart();
    if (last?.nodeType === Node.TEXT_NODE) last.data = last.data.trimEnd();
    comment.dataset.i42Text = "";
  }
  function explain(feedback) {
    feedback.dataset.i42Read = "";
    const rating = $(".rating", feedback);
    const details = readDetails(rating?.dataset.originalTitle || rating?.title);
    const parts = details.map(({ name, got, max }) => el("span", got < max ? "low" : "", [`${name} `, el("b", "", `${got}/${max}`)]));
    if (parts.length) feedback.dataset.i42Read = "details"; // la bulle du site répéterait la même chose par-dessus le texte
    $(".comment", feedback)?.before(el("p", "i42-fb-details", [el("span", "", "Feedback"), ...parts]));
  }
  function count(list) {
    for (const title of $$(":scope > h2:not([data-i42-read])", list)) {
      title.dataset.i42Read = "";
      let n = 0;
      for (let node = title.nextElementSibling; node && node.tagName !== "H2"; node = node.nextElementSibling) n += node.matches(".scaleteam-list-item") ? 1 : 0;
      if (n) title.append(el("span", "i42-fb-count", String(n)));
    }
  }

  function clear() {
    for (const node of $$(".i42-fb-details, .i42-fb-count")) node.remove();
    for (const node of $$(".table-list--list [data-i42-read]")) delete node.dataset.i42Read;
  }
  function update() {
    if (!I42.state.on) return clear();
    if (document.readyState === "loading") return; // une partie encore incomplète serait mal comptée
    const list = $(".table-list--list");
    if (!list) return;
    for (const comment of $$(".scaleteam-list-item .comment:not([data-i42-text])", list)) tidy(comment);
    for (const feedback of $$(".scaleteam-list-item .feedback:not([data-i42-read])", list)) explain(feedback);
    count(list);
  }
  I42.onScan(update);
  I42.settings.onChanged(update);
  document.addEventListener("DOMContentLoaded", update);
})();
