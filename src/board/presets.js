// Panneau « Layouts » : les mises en page toutes prêtes.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { el: h } = I42.dom;
  const { page, copy, button, say, commit } = B;

  // Une carte par ligne : id x y largeur hauteur style.
  const layout = (text) => text.trim().split("\n").map((line) => {
    const [id, x, y, w, height, s] = line.trim().split(/\s+/);
    return { id, x: +x, y: +y, w: +w, h: +height, ...(s ? { s } : {}) };
  });
  const PRESETS = {
    home: [
      { name: "Default", hint: "The page as it was", items: layout(`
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
      `) },
      { name: "Compact", hint: "Everything on one screen", items: layout(`
        banner 0 0 24 12 slim
        milestone 0 12 8 17 count
        evals 8 12 8 17
        projects 16 12 8 17 chips
        agenda 0 29 9 31 rows
        logtime 9 29 9 31 week
        friends 18 29 6 31 rows
      `) },
      { name: "Focus", hint: "Your work first, nothing else", items: layout(`
        banner 0 0 24 12 slim
        projects 0 12 12 24 focus
        evals 12 12 12 24 next
        todo-focus 0 36 8 30
        timer-focus 8 36 8 30
        milestone 16 36 8 30 dial
      `) },
      { name: "Together", hint: "Your friends and the clusters first", items: layout(`
        banner 0 0 24 26 cover
        friends 0 26 16 22 faces
        floors-together 16 26 8 22
        agenda 0 48 12 44 line
        evals 12 48 12 21 tiles
        projects 12 69 12 23 tiles
        milestone 0 92 24 20 path
      `) },
    ],
    profile: [
      { name: "Default", hint: "The page as it was", items: layout(`
        banner 0 0 24 27
        milestone 0 27 24 21
        logtime 0 48 12 29
        marks 12 48 12 48
        skills 0 77 12 50
        projects 12 96 12 31
      `) },
      { name: "Portrait", hint: "Centred, one thing at a time", items: layout(`
        banner 2 0 20 44 center
        milestone 2 44 20 20 path
        skills 2 64 10 40 radar
        marks 12 64 10 40
        logtime 2 104 20 34
      `) },
      { name: "Dashboard", hint: "All the figures at a glance", items: layout(`
        banner 0 0 24 14 slim
        milestone 0 14 7 30 dial
        logtime 7 14 10 30 bars
        skills 17 14 7 60
        marks 0 44 10 30 bars
        projects 10 44 7 30
      `) },
    ],
  };

  // Un bouton par mise en page, avec son plan en miniature.
  function layouts() {
    return [h("div", "i42-gallery", B.PRESETS[page].map(({ name, hint, items }, i) => {
      const rows = Math.max(...items.map((item) => item.y + item.h));
      const plan = h("div", "i42-plan", items.map((item) => {
        const box = h("i", "");
        Object.assign(box.style, {
          left: `${(item.x / 24) * 100}%`, top: `${(item.y / rows) * 100}%`,
          width: `${(item.w / 24) * 100}%`, height: `${(item.h / rows) * 100}%`,
        });
        return box;
      }));
      const node = button("i42-entry", [plan, h("div", "", [h("strong", "", name), h("span", "", hint)])], () => {
        if (i === 0) B.reset(); else commit(copy(items));
        B.drawPanel();
        say(`${name} layout.`);
      }, `${name} layout`);
      node.removeAttribute("title");
      node.dataset.key = `layout-${i}`;
      return node;
    }))];
  }

  Object.assign(B, { PRESETS, layouts });
})();
