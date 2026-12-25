// Nouvelle carte « About me » : quelques mots, montrés aux autres quand le profil est partagé.
(() => {
  const I42 = globalThis.I42;
  const { h, head } = I42.kit;

  I42.WIDGETS.about = {
    name: "About me", hint: "A few words, shown to others if you share your profile",
    grow: true, min: [5, 7], size: [8, 16],
    sample: () => "Hello! I like graphics and compilers. Ask me about Fly-in.",
    read: (o) => o.text || "Write a few words about you in the settings of this card.",
    fields: [
      { key: "label", label: "Title", type: "text", placeholder: "About me" },
      { key: "text", label: "Text", type: "area", max: 600, placeholder: "Write a few words" },
    ],
    styles: {
      text: { name: "Text", draw: (d, o) => [head(o.label || "About me"), h("p", "v-about", d)] },
      quote: { name: "Large", draw: (d) => [h("p", "v-about big", d)] },
      center: { name: "Centred", draw: (d, o) => [
        h("div", "v-center", [h("strong", "v-title", o.label || "About me"), h("p", "v-about", d)]),
      ] },
    },
  };
})();
