// Nouvelle carte « About me » : quelques mots, montrés aux autres quand le profil est partagé. Le texte se met en forme (cards/rich.js) et se règle.
(() => {
  const I42 = globalThis.I42;
  const { h, head } = I42.kit;

  const WEIGHTS = { light: 300, normal: 400, medium: 550, bold: 700, black: 850 };
  const SIZE = { text: 14, quote: 20, center: 14 }; // la taille d'origine de chaque disposition
  const own = (key, label, options, base) => ({ key, label, type: "choice", options: [["", base], ...options] });
  const range = (key, label, min, max, base, unit, more) => ({ key, label, type: "range", min, max, base, unit, auto: true, ...more });

  function words(text, o, className = "") {
    const node = h("div", `v-about ${className}`.trim(), I42.rich.draw(text));
    const { style } = node;
    // Sur une carte étroite ou un téléphone, un très grand texte se réduit au lieu de se couper à chaque lettre.
    if (o.tsize) style.fontSize = `min(${o.tsize}px, ${o.tsize > 24 ? "15cqw" : "100cqw"})`;
    if (o.tline) style.lineHeight = String(o.tline / 100);
    else if (o.tsize > 24) style.lineHeight = "1.25";
    if (o.tspace) style.letterSpacing = `${o.tspace / 100}em`;
    if (Object.hasOwn(WEIGHTS, o.tweight ?? "")) style.fontWeight = WEIGHTS[o.tweight];
    if (o.talign) style.textAlign = o.talign;
    if (o.tcolor) style.color = o.tcolor;
    if (o.tplace) style.marginBlock = { top: "0 auto", middle: "auto", bottom: "auto 0" }[o.tplace];
    return node;
  }

  // Jamais touché : « About me ». Vidé : pas de titre du tout, comme avec la case « Show the title » décochée.
  const TITLE = "About me";
  const titleOf = (o) => (o.title === false ? "" : (o.label ?? TITLE).trim());

  I42.WIDGETS.about = {
    name: "About me", hint: "A few words, shown to others if you share your profile",
    grow: true, min: [5, 7], size: [8, 16],
    sample: () => "Hello! I like graphics and compilers. Ask me about Fly-in.",
    read: (o) => o.text || "Write a few words about you in the settings of this card.",
    fields: [
      { key: "label", label: "Title", type: "text", base: TITLE, placeholder: "No title", blank: true },
      { key: "text", label: "Text", type: "rich", max: 600, placeholder: "Write a few words" },
      ...Object.entries(SIZE).map(([style, base]) => range("tsize", "Text size", 10, 80, base, "px", { when: (o, now) => now === style })),
      { key: "font", label: "Font", type: "choice", get options() { return I42.board.FONTS; } },
      own("tweight", "Thickness", [["light", "Light"], ["normal", "Normal"], ["medium", "Medium"], ["bold", "Bold"], ["black", "Black"]], "Layout's own"),
      own("talign", "Alignment", [["left", "Left"], ["center", "Centre"], ["right", "Right"], ["justify", "Justified"]], "Layout's own"),
      { ...own("tplace", "Place in the card", [["middle", "Middle"], ["bottom", "Bottom"]], "Top"), when: (o, now) => now !== "center" },
      range("tline", "Line spacing", 90, 240, 155, "%"),
      range("tspace", "Letter spacing", -5, 30, 0, "%"),
      { key: "tcolor", label: "Text colour", type: "color" },
    ],
    styles: {
      text: { name: "Text", draw: (d, o) => [titleOf(o) && head(titleOf(o)), words(d, o)] },
      quote: { name: "Large", draw: (d, o) => [words(d, o, "big")] },
      center: { name: "Centred", draw: (d, o) => [
        h("div", "v-center", [titleOf(o) && h("strong", "v-title", titleOf(o)), words(d, o)].filter(Boolean)),
      ] },
    },
  };
})();
