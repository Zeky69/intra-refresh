// Panneau de la bannière : choisir, changer ou retirer l'image de bannière et la photo de profil.
// L'image est réduite ici, dans le navigateur ; ce passage retire aussi ce que l'appareil photo y a écrit (lieu, date).
// Rien n'est enregistré avant « Done » : voir keepSkin (history.js).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B || !I42.pictures) return;
  const { el: h } = I42.dom;
  const { state, button, icon, say, optionsOf, typeOf } = B;
  const { isPicture, pictureId, GIF_MAX } = globalThis.I42_CLEAN;
  // max : largeur et hauteur ; size : poids visé, en octets.
  const KINDS = {
    banner: { name: "Banner picture", max: [1920, 2400], size: 45e4 },
    photo: { name: "Profile picture", max: [720, 900], size: 15e4 },
  };
  // Essais, du plus beau au plus léger : [échelle, qualité].
  const TRIES = [[1, 0.86], [1, 0.72], [0.8, 0.66], [0.6, 0.6], [0.4, 0.5]];
  let busy = "";
  let problem = "";

  const dataOf = (blob) => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
  async function shrink(file, { max, size }) {
    const picture = await createImageBitmap(file); // échoue si ce n'est pas une image lisible
    try {
      if (file.type === "image/gif" && file.size <= GIF_MAX) return await dataOf(file); // gardé tel quel : il reste animé
      const fit = Math.min(1, max[0] / picture.width, max[1] / picture.height);
      let blob = null;
      for (const [scale, quality] of TRIES) {
        const canvas = new OffscreenCanvas(Math.max(1, Math.round(picture.width * fit * scale)), Math.max(1, Math.round(picture.height * fit * scale)));
        const pen = canvas.getContext("2d");
        pen.imageSmoothingQuality = "high";
        pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
        blob = await canvas.convertToBlob({ type: "image/webp", quality });
        if (blob.size <= size) break;
      }
      return await dataOf(blob);
    } finally { picture.close(); }
  }

  // TAG : tout ce qu'un choix change se défait d'un seul Undo.
  const TAG = "picture";
  function wear(kind, id, tag) {
    const { [kind]: gone, ...rest } = I42.pictures.ids();
    I42.deco.set("pictures", id ? { ...rest, [kind]: id } : rest, tag);
  }
  // Une image qu'on vient de choisir doit se voir : ce qui la cachait s'efface. Undo le remet.
  function uncover(kind) {
    const item = state.edit.items.find(({ id }) => typeOf(id) === "banner");
    if (!item) return;
    const { photo, hide = [] } = optionsOf(item);
    if (kind === "banner") {
      if (photo) B.setOption(item.id, "photo", undefined, TAG);
      const { cover, ...fx } = I42.state.fx ?? {};
      if (cover) B.wear({ fx }, TAG);
    } else if (hide.includes("photo")) B.setOption(item.id, "hide", hide.filter((part) => part !== "photo"), TAG);
  }
  async function choose(kind, file) {
    const { edit } = state;
    [busy, problem] = [kind, ""];
    B.drawPanel();
    try {
      const data = await shrink(file, KINDS[kind]);
      if (!isPicture(data)) throw new Error("too large");
      const id = await pictureId(data);
      if (state.edit !== edit) return; // « Customize » a été fermé entre-temps
      I42.pictures.add({ [id]: data });
      edit.tag = "";
      uncover(kind);
      wear(kind, id, TAG);
      say(`${KINDS[kind].name} changed.`);
    } catch {
      problem = "This file cannot be used. Try a JPEG, PNG, WebP or GIF picture.";
    } finally {
      busy = "";
      if (state.edit) B.drawPanel();
    }
  }

  function row(kind) {
    const { name } = KINDS[kind];
    const id = I42.pictures.ids()[kind];
    const url = I42.pictures.urlOf(id);
    const thumb = h("span", `i42-pic ${kind}`, url ? "" : [icon("plus")], { "aria-hidden": "true" });
    if (url) thumb.style.backgroundImage = `url("${url}")`;
    const input = Object.assign(h("input", ""), { type: "file", accept: "image/*", hidden: true });
    input.dataset.picture = kind;
    input.addEventListener("change", () => { if (input.files[0]) choose(kind, input.files[0]); });
    const pick = button("", busy === kind ? "Preparing…" : id ? "Change" : "Choose a picture", () => input.click());
    pick.setAttribute("aria-label", `${pick.textContent}: ${name}`);
    pick.disabled = Boolean(busy);
    pick.dataset.key = `picture-${kind}`;
    const drop = id ? [button("", "Remove", () => { problem = ""; wear(kind, ""); say(`${name} removed.`); })] : [];
    for (const node of drop) { node.setAttribute("aria-label", `Remove: ${name}`); node.dataset.key = `picture-${kind}-off`; }
    return h("div", "", [thumb, h("div", "", [h("strong", "", name), h("div", "", [pick, ...drop, input])])]);
  }
  // Appelé par panel-banner.js : la photo dans l'onglet « Picture », la bannière ailleurs.
  B.pictures = () => [
    h("div", "i42-pics", [row(state.edit.part === "photo" ? "photo" : "banner")]),
    problem ? h("p", "i42-pics-note", problem, { role: "alert" })
      : h("p", "i42-pics-note", "Only people with Intra Refresh can see it, and only if you share your profile."),
  ];
})();
