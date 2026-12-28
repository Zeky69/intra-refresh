// Page d'un projet : textes et nombres. Aucun accès à la page : se charge aussi dans Node, pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});

  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const count = (n) => Number(n).toLocaleString("en-US");
  const many = (n, word) => `${count(n)} ${word}${Number(n) === 1 ? "" : "s"}`;
  // Jamais « 100% » ni « 0% » quand il manque ou reste quelque chose.
  function percent(value) {
    if (value <= 0) return "0%";
    if (value < 1) return "<1%";
    if (value > 99 && value < 99.95) return `${Math.min(value, 99.9).toFixed(1)}%`;
    return `${Math.round(value)}%`;
  }
  // Taille d'une équipe, d'après les lignes du résumé : [minimum, maximum], [1, 1] pour un projet seul, null si rien ne le dit.
  function teamSize(lines) {
    const texts = lines.map(clean);
    const said = texts.map((text) => text.match(/team must contain between (\d+) and (\d+)/i) ?? text.match(/team must contain (?:exactly )?(\d+)/i)).find(Boolean);
    if (said) return [Number(said[1]), Number(said[2] ?? said[1])];
    return texts.some((text) => /^solo\b/i.test(text)) ? [1, 1] : null;
  }
  // Pour comparer deux noms de campus : sans accents, sans espaces, sans majuscules.
  const simple = (text) => text.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();

  I42.projectPage = { text: { clean, count, many, percent, simple, teamSize } };
})();
