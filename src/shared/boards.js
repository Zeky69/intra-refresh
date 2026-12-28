// La disposition de départ de l'accueil et du profil : les cartes là où le site les met. Une carte par ligne : id x y largeur hauteur style.
// Lue par « Layouts » (board/presets.js) et par les mini-plans de la fenêtre de l'extension.
(() => {
  const read = (text) => text.trim().split("\n").map((line) => {
    const [id, x, y, w, height, s] = line.trim().split(/\s+/);
    return { id, x: +x, y: +y, w: +w, h: +height, ...(s ? { s } : {}) };
  });
  globalThis.I42_BOARDS = {
    read,
    home: read(`
      banner 0 0 24 20
      milestone 0 20 24 21
      agenda 0 41 9 44
      evals 9 41 8 22
      projects 9 63 8 22
      friends 17 41 7 44
      logtime 0 85 24 32
      wins 0 117 9 26
      skills 9 117 8 34
      expertises 17 117 7 16
    `),
    profile: read(`
      banner 0 0 24 27
      milestone 0 27 24 21
      logtime 0 48 12 29
      marks 12 48 12 48
      skills 0 77 12 50
      projects 12 96 12 31
    `),
  };
})();
