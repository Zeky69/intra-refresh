// Recherche rapide : comparer un texte tapé à des noms, et classer. Aucun accès à la page : se charge aussi dans Node pour les tests.
(() => {
  const I42 = (globalThis.I42 ??= {});

  // Note d'un nom, de la meilleure à la moins bonne. Un surnom (« map » pour Clusters) vaut un demi-point de moins que le vrai nom.
  const EXACT = 5;
  const START = 4;
  const WORD = 3;
  const INITIALS = 2;
  const INSIDE = 1.5;
  const LOOSE = 1;
  const KINDS = ["page", "shortcut", "action", "friend", "person", "project"];

  // « ft_printf » → ft, printf ; « NetPractice » → net, practice. Sans accents, majuscules ni ponctuation.
  function fold(text) {
    const words = String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/([a-z\d])([A-Z])/g, "$1 $2").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return {
      words,
      joined: words.join(""),
      // Un nombre compte en entier : « c09 » trouve « C Piscine C 09 ».
      initials: words.map((word) => (/^\d/.test(word) ? word : word[0])).join(""),
    };
  }

  // Chaque mot tapé commence un mot du nom, chacun le sien.
  function eachWord(typed, words) {
    const left = [...words];
    return typed.every((part) => {
      const at = left.findIndex((word) => word.startsWith(part));
      if (at >= 0) left.splice(at, 1);
      return at >= 0;
    });
  }

  // Les lettres dans l'ordre, en partant du début d'un mot et sans trop d'écart : sinon un login ressemblerait à la moitié des projets.
  function loosely(typed, words) {
    if (typed.length < 3) return false;
    return words.some((_, i) => {
      const text = words.slice(i).join("");
      if (text[0] !== typed[0]) return false;
      let at = 0;
      for (const letter of typed) {
        at = text.indexOf(letter, at) + 1;
        if (!at) return false;
      }
      return at <= typed.length * 2;
    });
  }

  // 0 : ne correspond pas.
  function score(typed, name) {
    if (!typed.joined || !name.joined) return 0;
    if (name.joined === typed.joined) return EXACT;
    if (name.joined.startsWith(typed.joined)) return START;
    if (name.words.some((_, i) => name.words.slice(i).join("").startsWith(typed.joined)) || eachWord(typed.words, name.words)) return WORD;
    if (typed.joined.length > 1 && name.initials.includes(typed.joined)) return INITIALS;
    if (typed.joined.length > 2 && name.joined.includes(typed.joined)) return INSIDE;
    return loosely(typed.joined, name.words) ? LOOSE : 0;
  }

  // items : { id, kind, name, words: [surnoms], running }. recent : identifiants, du plus récent au plus ancien.
  // Les noms découpés sont gardés d'une frappe à l'autre.
  const folded = new WeakMap();
  function namesOf(item) {
    if (!folded.has(item)) folded.set(item, { name: fold(item.name), words: (item.words ?? []).map(fold) });
    return folded.get(item);
  }
  function pointsOf(item, typed) {
    const { name, words } = namesOf(item);
    const nick = Math.max(0, ...words.map((word) => score(typed, word)));
    return Math.max(score(typed, name), nick >= WORD ? nick - 0.5 : 0);
  }
  // Le texte commence un mot du nom ou d'un surnom : ce n'est pas une ressemblance.
  const sure = (item, text) => pointsOf(item, fold(text)) >= WORD - 0.5;
  function rank(items, text, recent = []) {
    const typed = fold(text);
    const age = (id) => { const at = recent.indexOf(id); return at < 0 ? recent.length : at; };
    return items.flatMap((item) => {
      const points = pointsOf(item, typed);
      return points ? [{ item, points, age: age(item.id), size: namesOf(item).name.joined.length }] : [];
    }).sort((a, b) => b.points - a.points
      || Number(Boolean(b.item.running)) - Number(Boolean(a.item.running))
      || a.age - b.age
      || KINDS.indexOf(a.item.kind) - KINDS.indexOf(b.item.kind)
      || a.size - b.size
      || a.item.name.localeCompare(b.item.name, "en", { numeric: true })).map(({ item }) => item);
  }

  const isLogin = (text) => /^[a-z][a-z0-9_-]+$/.test(text);

  I42.palette = { fold, score: (text, name) => score(fold(text), fold(name)), rank, sure, isLogin };
})();
