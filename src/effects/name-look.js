// Le nom de la bannière : sa police, sa couleur et sa taille, avec ou sans effet. Les règles sont dans styles/effects/names.css.
(() => {
  const { fx } = globalThis.I42;
  const root = document.documentElement;
  const read = () => {
    const look = { font: fx.more("nameFont"), color: fx.more("nameColor"), size: fx.more("nameSize") };
    return Object.values(look).some((value) => value !== undefined) ? look : "";
  };
  fx.detail("name look", read, ({ font, color, size }) => {
    const words = [font && `font-${font}`, color && "color", size && "size"].filter(Boolean);
    root.dataset.i42Name = words.join(" ");
    if (color) root.style.setProperty("--n-color", color);
    if (size) root.style.setProperty("--n-size", size / 100);
    return () => { delete root.dataset.i42Name; root.style.removeProperty("--n-color"); root.style.removeProperty("--n-size"); };
  });
})();
