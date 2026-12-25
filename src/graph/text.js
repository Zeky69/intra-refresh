// Holy Graph : largeur d'un texte dans la police de la page.
(() => {
  const G = I42.graph;
  if (!G) return;
  const newPen = () => document.createElement("canvas").getContext("2d");
  let pen = newPen();
  let font = "";
  const widths = new Map(); // mesurer un texte coûte cher : une seule fois par texte et par police

  const long = (text, size) => {
    const key = `${font}|${text}`;
    if (!widths.has(key)) { pen.font = `600 100px ${font || "sans-serif"}`; widths.set(key, pen.measureText(text).width / 100); }
    return widths.get(key) * size;
  };
  const faceOf = (family) => `600 100px ${(family || "sans-serif").split(",")[0]}`;

  // Police pas encore chargée : les mesures seraient fausses. On redessine dès qu'elle arrive.
  function useFont(family) {
    font = family;
    const face = faceOf(font); // la première seulement : une police de secours du site qui échoue ferait tout échouer
    if (document.fonts.check(face)) return;
    document.fonts.load(face).then(() => {
      if (!document.fonts.check(face)) return;
      widths.clear();
      pen = newPen();
      if (G.state.plan?.raw) G.show(G.state.plan.raw);
    }, () => {});
  }

  Object.assign(G, { long, faceOf, useFont });
})();
