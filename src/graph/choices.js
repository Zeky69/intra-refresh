// Holy Graph : les réglages du dessin (chrome.storage.sync, clé « holy »). Le panneau qui les montre est dans panel.js.
(() => {
  const G = I42.graph;
  if (!G) return;
  const S = G.state;

  // [clé, titre, [valeur, texte]…] : la première valeur est celle par défaut.
  const CHOICES = [
    ["names", "Project names", ["in", "Inside"], ["out", "Outside"], ["off", "Hidden"]],
    ["sign", "In the circles", ["none", "Nothing"], ["icon", "Icon"], ["mark", "Mark"]],
    ["colors", "Branch colours", ["off", "Off"], ["on", "On"]],
    ["rings", "Rings", ["fill", "Fill up"], ["whole", "When done"], ["off", "Hidden"]],
    ["steps", "Milestone labels", ["on", "On"], ["off", "Off"]],
    ["circles", "Circle size", ["m", "Medium"], ["s", "Small"], ["l", "Large"]],
    ["text", "Text size", ["s", "Small"], ["m", "Medium"], ["l", "Large"]],
    ["back", "Background", ["shade", "Shaded"], ["plain", "Plain"], ["dots", "Dots"], ["stars", "Stars"]],
    ["around", "Around the core", ["on", "All projects"], ["off", "Nothing"]],
  ];
  const SHOWN = { circles: ["s", "m", "l"] }; // ordre à l'écran quand la valeur par défaut est au milieu
  const TINTS = [
    ["", "Your accent colour"], ["#00babc", "42 cyan"], ["#6ea8fe", "Blue"], ["#b794f6", "Purple"],
    ["#f08fb4", "Pink"], ["#f2a65a", "Orange"], ["#8fce7e", "Green"],
  ];
  const READY = [
    ["Default", {}],
    ["Names outside", { names: "out", sign: "icon", text: "m" }],
    ["Like the intra", { text: "m", rings: "whole", steps: "off", back: "plain", tint: "#00babc" }],
    ["Colourful", { names: "out", sign: "icon", text: "m", colors: "on" }],
    ["Marks", { names: "out", sign: "mark", text: "m", circles: "l" }],
    ["Constellation", { names: "out", text: "m", circles: "s", rings: "whole", steps: "off", back: "stars" }],
  ];

  const cleanLook = (saved) => {
    const out = {};
    for (const [key, , ...values] of CHOICES) out[key] = values.some(([value]) => value === saved?.[key]) ? saved[key] : values[0][0];
    out.tint = /^#[\da-f]{6}$/i.test(saved?.tint) ? saved.tint.toLowerCase() : "";
    return out;
  };
  const usual = cleanLook({});
  S.look = usual;
  // Seulement ce qui change du dessin par défaut.
  const chosen = () => Object.fromEntries(Object.entries(S.look).filter(([key, value]) => value !== usual[key]));
  const loaded = new Promise((done) => {
    try { chrome.storage.sync.get({ holy: null }, ({ holy } = {}) => { S.look = cleanLook(holy); done(); }); } catch { done(); }
  });

  Object.assign(G, { CHOICES, SHOWN, TINTS, READY, cleanLook, chosen, loaded });
})();
