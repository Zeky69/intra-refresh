// Cartes : lecture de l'agenda et des évaluations de l'accueil.
// Les fichiers de ce dossier rendent des données simples, ou null si la page ne les montre pas.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, text } = I42.kit;
  const { eventTime, stampOf } = I42.cardMath;

  function readAgenda(root) {
    const found = $$(".event-item", root).map((item) => {
      const when = eventTime(text($(".date-month", item)), text($(".date-day", item)), text($(".event-time", item)));
      if (!when) return null;
      const exam = item.dataset.eventKind === "exam";
      const name = text($(".event-name", item));
      const sub = text($(".event-subname", item));
      return {
        at: when.at, exam,
        title: exam ? name : sub || name, sub: exam ? sub : name, hour: when.hour,
        length: text($(".event-date", item)), place: text($(".event-location", item)),
        color: getComputedStyle(item).color, open: () => $(".event-button", item)?.click(),
      };
    }).filter(Boolean).sort((a, b) => a.at - b.at);
    return found.length || $("#events-list", root) ? found : null;
  }

  function readEvals(root) {
    const box = $("#collapseEvaluations", root);
    if (!box) return null;
    // La fenêtre « … is missing » du site est rangée entre les lignes : ce n'est pas une évaluation.
    return [...box.children].filter((item) => text(item) && !item.matches(".modal")).map((item) => {
      const body = ($(".project-item-text", item) ?? item).cloneNode(true);
      for (const node of $$(".i42-eval, [data-long-date], .time, .project-item-actions, .pull-right", body)) node.remove();
      return {
        at: stampOf($("[data-long-date]", item)?.dataset.longDate), body, text: text(body), said: I42.evals.read(body),
        actions: $$(".project-item-actions a, .project-item-actions button", item),
      };
    }).sort((a, b) => a.at - b.at);
  }

  I42.cardData = { readAgenda, readEvals };
})();
