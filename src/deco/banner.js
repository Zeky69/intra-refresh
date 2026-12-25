// La bannière de ton profil, vue par les autocollants et le dessin : où elle est, et ce qui y est déjà écrit.
//   I42.spots.banner()    la bannière, seulement sur un profil (/users/…)
//   I42.spots.measure()   { root, area, scrolls, boxes } : sa taille, et la place de tout ce qui s'y voit
(() => {
  const I42 = globalThis.I42;
  if (!I42?.board) return;
  const { $, el } = I42.dom;
  const OURS = ".i42-ink, .i42-stickers, .i42-tools, .improved-intra-banner, script, style";
  const here = I42.board.page === "profile"; // l'accueil garde sa bannière telle quelle
  const banner = () => (here ? $(".container-item.profile-item .profile-banner") : null);

  // Place d'un élément dans la bannière, même quand un effet la penche ou l'agrandit un peu.
  function within(root) {
    const from = root.getBoundingClientRect();
    const scale = from.width / root.offsetWidth || 1;
    return (rect) => ({ x: (rect.left - from.left) / scale, y: (rect.top - from.top) / scale, w: rect.width / scale, h: rect.height / scale });
  }
  const painted = (style) => style.backgroundImage !== "none" || !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.backgroundColor);

  // Tout ce qui se voit dans la bannière : textes, images, barres, icônes.
  function boxesOf(root) {
    const place = within(root);
    const boxes = [];
    const range = document.createRange();
    const keep = (rect) => {
      const box = place(rect);
      if (box.w > 1 && box.h > 1 && box.w * box.h < root.offsetWidth * root.offsetHeight * 0.5) boxes.push(box);
    };
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          if (!child.data.trim()) continue;
          range.selectNodeContents(child);
          for (const { left, top, width, height } of range.getClientRects()) keep({ left, top: top + height * 0.15, width, height: height * 0.7 }); // sans l'air de l'interligne
        } else if (child.nodeType === 1) {
          if (child.matches(OURS) || (node === root && child.getAttribute("aria-hidden") === "true")) continue;
          const rect = child.getBoundingClientRect();
          if (!rect.width || !rect.height) { walk(child); continue; }
          if (!child.childNodes.length || child.matches("svg, img, canvas, select, button, input") || painted(getComputedStyle(child))) keep(rect);
          if (!child.matches("svg, select")) walk(child);
        }
      }
    };
    walk(root);
    return boxes;
  }
  function measure() {
    const root = banner();
    if (!root) return null;
    const view = $(":scope > .i42-view", root);
    // scrolls : le texte défile dans la bannière, un autocollant posé au-dessus le couvrirait tôt ou tard.
    return { root, area: { w: root.clientWidth, h: root.clientHeight }, scrolls: Boolean(view) && view.scrollHeight > view.clientHeight + 2, boxes: boxesOf(root) };
  }
  // Depuis l'accueil : ouvrir « Customize » sur son profil.
  function goProfile(words) {
    const link = el("a", "i42-go", words);
    link.href = `/users/${encodeURIComponent(I42.myLogin())}#customize`;
    return el("p", "i42-note", [link]);
  }
  I42.spots = { goProfile, measure, banner };
})();
