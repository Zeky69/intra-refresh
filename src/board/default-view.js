// Page à la carte : la vue par défaut. La mesurer à l'écran, y revenir pour toute la page ou pour une seule carte.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { $, $$ } = I42.dom;
  const { CARDS } = I42;
  const { state, grid, page, copy, COLUMNS, ROW, WIDE, defOf, isWidget, optionsOf, firstStyle, styleOf } = B;
  const { container, switchedOff, gap, clear, commit, change, say } = B;

  // Vue par défaut → liste de cartes, d'après ce qui est à l'écran.
  function measure() {
    const root = container();
    const frame = root.getBoundingClientRect();
    // Sur la v3, la page garde en marge intérieure la place du menu et de la barre du haut. En grille, cette place est dehors : on ne la compte pas.
    const inner = I42.onV3 ? getComputedStyle(root) : null;
    const [left, up] = inner ? [parseFloat(inner.paddingLeft), parseFloat(inner.paddingTop)] : [0, 0];
    const origin = { left: frame.left + left, top: frame.top + up };
    const room = root.clientWidth - left;
    const g = gap();
    const native = (item) => (defOf(item.id).native ? { ...item, s: defOf(item.id).native } : item); // écrit en clair : sans style, c'est la carte de l'ancien profil
    if (room < WIDE) return copy(B.PRESETS[page][0].items).map(native);
    const unit = (room - g) / COLUMNS;
    const list = [];
    for (const [type, def] of Object.entries(CARDS)) {
      if (!def.pages.includes(page) || switchedOff(type)) continue;
      const node = def.find(page);
      const box = (type === "banner" ? $(".profile-banner", node) : node)?.getBoundingClientRect();
      if (!box?.width) continue;
      const x = Math.min(COLUMNS - def.min[0], Math.max(0, Math.round((box.left - origin.left - g) / unit)));
      const w = Math.min(COLUMNS - x, Math.max(def.min[0], Math.round((box.right - origin.left) / unit) - x));
      list.push({ id: type, x, top: box.top - origin.top, bottom: box.bottom - origin.top + g, w });
    }
    // Des bords alignés à l'écran restent alignés dans la grille, et aucune carte ne perd de hauteur.
    const lines = [];
    for (const px of list.flatMap((item) => [item.top, item.bottom]).sort((a, b) => a - b)) {
      const last = lines.at(-1);
      if (!last || px - last.px > 4) lines.push({ px, row: last ? last.row + Math.max(1, Math.ceil((px - last.px - 1) / ROW)) : 0 });
    }
    const rowOf = (px) => lines.reduce((best, line) => (Math.abs(line.px - px) < Math.abs(best.px - px) ? line : best)).row;
    const items = list.map(({ top, bottom, ...item }) => native({ ...item, y: rowOf(top), h: rowOf(bottom) - rowOf(top) }));
    return grid.settle(grid.inOrder(items));
  }

  // Retour exact à la vue par défaut : on la réaffiche, puis on la mesure.
  function reset() {
    const { edit } = state;
    for (const node of $$(".i42-tools")) node.remove();
    clear(container());
    state.needs.clear();
    const fresh = measure();
    edit.pristine = JSON.stringify(fresh);
    commit(fresh);
  }

  // Une seule carte : son style, ses couleurs et sa hauteur d'origine. Elle garde sa place, et ce que la personne y a écrit.
  const LOOK = ["bg", "size", "color", "title", "grow"];
  function plainOptions(item) {
    if (!isWidget(item.id)) return {};
    return Object.fromEntries(Object.entries(optionsOf(item)).filter(([key]) => !LOOK.includes(key)));
  }
  const isWorn = (item) => styleOf(item) !== firstStyle(item.id)
    || Object.keys(optionsOf(item)).length > Object.keys(plainOptions(item)).length;
  function resetCard(id) {
    const item = state.edit.items.find((one) => one.id === id);
    const o = plainOptions(item);
    const height = isWidget(id) ? defOf(id).size?.[1] : B.PRESETS[page][0].items.find((one) => one.id === id)?.h;
    change(id, { s: firstStyle(id), o: Object.keys(o).length ? o : undefined, h: height ?? item.h });
    B.drawPanel();
    say(`${defOf(id).name} is back to its default look.`);
  }

  Object.assign(B, { measure, reset, isWorn, resetCard });
})();
