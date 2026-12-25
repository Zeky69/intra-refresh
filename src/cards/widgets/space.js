// Nouvelle carte « Empty space » : un vide, un trait ou un titre entre deux cartes.
(() => {
  const I42 = globalThis.I42;
  const { h } = I42.kit;

  I42.WIDGETS.space = {
    name: "Empty space", hint: "Leaves a gap between two cards", min: [1, 1], size: [6, 10], bare: true,
    read: () => true,
    styles: {
      blank: { name: "Blank", draw: () => [] },
      line: { name: "Line", draw: () => [h("hr", "v-rule")] },
      title: { name: "Section title", draw: (d, o) => [h("h3", "v-section", o.label || "Section")] },
    },
    fields: [{ key: "label", label: "Title", type: "text", placeholder: "Section" }],
  };
})();
