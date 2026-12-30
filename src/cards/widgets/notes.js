// Nouvelle carte « Notes » : un endroit où écrire.
(() => {
  const I42 = globalThis.I42;
  const { head } = I42.kit;
  const { kept } = I42;
  const titled = (d, o, id) => [head(o.label || "Notes"), kept.noteArea(id)];

  I42.WIDGETS.notes = {
    name: "Notes", hint: "A place to write things down", min: [5, 9], size: [8, 22],
    // La note n'est pas dans la donnée lue : la carte ne se redessine pas pendant qu'on écrit.
    read: (o, id) => (kept.guest() ? { text: kept.valueOf(id) ?? "" } : kept.ready),
    styles: {
      plain: { name: "Plain", draw: titled },
      paper: { name: "Sticky note", draw: (d, o, id) => [kept.noteArea(id)] },
      lined: { name: "Notebook", draw: titled },
    },
    fields: [{ key: "label", label: "Name", type: "text", placeholder: "Notes" }],
  };
})();
