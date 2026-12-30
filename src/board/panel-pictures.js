// Panneau de la bannière : choisir, changer ou retirer l'image de bannière et la photo de profil.
// L'image est réduite ici, dans le navigateur ; ce passage retire aussi ce que l'appareil photo y a écrit (lieu, date).
// Rien n'est enregistré avant « Done » : voir keepSkin (history.js).
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B || !I42.pictures) return;
  const { el: h } = I42.dom;
  const { state, button, icon, say, optionsOf, typeOf } = B;
  const { isPicture, pictureId, pictureLink, GIF_MAX, PICTURE_MAX } = globalThis.I42_CLEAN;
  // max : largeur et hauteur ; size : poids visé, en octets. whole : l'originale gardée ici, plus grande, pour zoomer sans flou.
  const KINDS = {
    banner: { name: "Banner picture", max: [1600, 2000], size: 16e4, whole: { max: [3200, 4000], size: 9e5 } },
    photo: { name: "Profile picture", max: [560, 700], size: 4e4, whole: { max: [1800, 2250], size: 5e5 } },
  };
  // Essais, du plus beau au plus léger : [échelle, qualité].
  const TRIES = [[1, 0.8], [1, 0.68], [1, 0.55], [0.8, 0.55], [0.6, 0.5], [0.4, 0.5]];
  const UNREADABLE = "This file cannot be used. Try a JPEG, PNG, WebP or GIF picture.";
  const TOO_HEAVY = "This GIF is too heavy, even once reduced. Choose one under 3 MB.";
  const VIDEO = "This file is a video, even if its name says GIF. Convert it to a real GIF first.";
  const NO_LINK = "This link does not lead to a picture. Open the picture alone in a tab, then copy its address: it starts with https://.";
  let busy = "";
  let problem = "";

  const dataOf = (blob) => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
  // part : le morceau à garder, [x, y, largeur, hauteur].
  async function encode(picture, { max, size }, part = [0, 0, picture.width, picture.height]) {
    const fit = Math.min(1, max[0] / part[2], max[1] / part[3]);
    let blob = null;
    for (const [scale, quality] of TRIES) {
      const canvas = new OffscreenCanvas(Math.max(1, Math.round(part[2] * fit * scale)), Math.max(1, Math.round(part[3] * fit * scale)));
      const pen = canvas.getContext("2d");
      pen.imageSmoothingQuality = "high";
      pen.drawImage(picture, ...part, 0, 0, canvas.width, canvas.height);
      blob = await canvas.convertToBlob({ type: "image/webp", quality });
      if (blob.size <= size) break;
    }
    return dataOf(blob);
  }
  // Le nom d'un fichier peut mentir : beaucoup de « GIF » pris sur le web sont des vidéos. Ses premiers octets, eux, disent vrai.
  async function kindOf(file) {
    const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (head.startsWith("GIF8")) return "gif";
    const video = head.startsWith("\x1aE\xdf\xa3") || (head.slice(4, 8) === "ftyp" && !/^(avi[fs]|hei|hev|mif1|msf1)/.test(head.slice(8)));
    return video ? "video" : "";
  }
  // Rend l'image à montrer et, si elle a dû être réduite, une plus grande pour la recadrer. light : un GIF allégé, toujours animé.
  async function shrink(file, kind, alive) {
    const real = await kindOf(file);
    if (real === "video") throw new Error(VIDEO);
    const picture = await createImageBitmap(file); // échoue si ce n'est pas une image lisible
    try {
      if ((real === "gif" || file.type === "image/gif") && file.size <= GIF_MAX) return { data: await dataOf(new Blob([file], { type: "image/gif" })) }; // gardé tel quel : il reste animé
      if (real === "gif") {
        const blob = await B.gif.lighten(file, { max: kind.max, most: GIF_MAX, alive }).catch(() => { throw new Error(TOO_HEAVY); });
        if (blob) return { data: await dataOf(blob), light: true };
      }
      const big = picture.width > kind.max[0] || picture.height > kind.max[1];
      const [data, whole] = await Promise.all([encode(picture, kind), big ? encode(picture, kind.whole) : ""]);
      return { data, whole };
    } finally { picture.close(); }
  }

  // TAG : tout ce qu'un choix change se défait d'un seul Undo.
  const TAG = "picture";
  // at : sa place, [x, y] ; une nouvelle image repart de la place habituelle.
  function wear(kind, id, tag, at) {
    const deco = { ...I42.state.deco };
    for (const [key, value] of [["pictures", id], ["crop", id && at]]) {
      const { [kind]: gone, ...rest } = deco[key] ?? {};
      const next = value ? { ...rest, [kind]: value } : rest;
      if (Object.keys(next).length) deco[key] = next; else delete deco[key];
    }
    B.wear({ deco }, tag);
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
      const [{ data, whole, light }] = await Promise.all([shrink(file, KINDS[kind], () => state.edit === edit), I42.pictures.readSources()]);
      if (!isPicture(data)) throw new Error(data.length > PICTURE_MAX ? TOO_HEAVY : UNREADABLE);
      const id = await pictureId(data);
      if (state.edit !== edit) return; // « Customize » a été fermé entre-temps
      if (isPicture(whole)) I42.pictures.source(id, { data: whole, zoom: 1 });
      I42.pictures.add({ [id]: data });
      edit.tag = "";
      uncover(kind);
      wear(kind, id, TAG);
      say(`${KINDS[kind].name} changed.${light ? " The GIF was reduced to fit, and still moves." : ""}`);
    } catch ({ message }) {
      if (state.edit !== edit) return;
      problem = [TOO_HEAVY, VIDEO].includes(message) ? message : UNREADABLE;
    } finally {
      busy = "";
      if (state.edit) B.drawPanel();
    }
  }

  // Un lien : rien n'est copié ici, l'image vient du site à chaque visite. On la charge une fois avant de la poser, pour ne pas garder un lien mort.
  const loads = (url) => new Promise((done, fail) => {
    const picture = new Image();
    const late = setTimeout(() => { picture.src = ""; fail(); }, 20000);
    picture.onload = () => { clearTimeout(late); if (picture.naturalWidth) done(); else fail(); };
    picture.onerror = () => { clearTimeout(late); fail(); };
    picture.src = url;
  });
  async function link(kind, words) {
    const { edit } = state;
    const url = pictureLink(words.trim().replace(/^http:/i, "https:"));
    if (url && url === I42.pictures.ids()[kind]) return;
    [busy, problem] = [kind, ""];
    B.drawPanel();
    try {
      if (!url) throw new Error();
      await loads(url);
      if (state.edit !== edit) return;
      edit.tag = "";
      uncover(kind);
      wear(kind, url, TAG);
      say(`${KINDS[kind].name} changed.`);
    } catch { if (state.edit === edit) problem = NO_LINK; } finally {
      busy = "";
      if (state.edit) B.drawPanel();
    }
  }
  function linkRow(kind) {
    const id = I42.pictures.ids()[kind];
    const input = Object.assign(h("input", ""), { type: "url", placeholder: "https://", maxLength: 1500, value: I42.pictures.isLink(id) ? id : "", id: `i42-picture-link-${kind}` });
    input.dataset.key = `picture-link-${kind}`;
    const use = button("", "Use this link", () => link(kind, input.value));
    use.dataset.key = `picture-link-${kind}-use`;
    const ready = () => { use.disabled = Boolean(busy) || !input.value.trim(); };
    input.addEventListener("input", ready);
    input.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); if (!use.disabled) use.click(); } });
    ready();
    const name = h("label", "", "Or paste the link of a picture or GIF");
    name.htmlFor = input.id;
    return h("div", "i42-field i42-pic-link", [name, h("div", "", [input, use]),
      ...(I42.pictures.isLink(id) ? [h("p", "i42-pics-note", "Up to 50 MB: over that, only you see it. Others get it from the 42 Intra Refresh server, so the website that hosts it does not see who opens your profile. If it is removed there, it goes away here too.")] : [])]);
  }

  function row(kind) {
    const { name } = KINDS[kind];
    const id = I42.pictures.ids()[kind];
    const url = I42.pictures.urlOf(id);
    const thumb = h("span", `i42-pic ${kind}`, url ? "" : [icon("plus")], { "aria-hidden": "true" });
    const at = I42.state.deco?.crop?.[kind];
    if (url) Object.assign(thumb.style, { backgroundImage: `url("${url}")`, backgroundPosition: at ? at.map((n) => `${n / 10}%`).join(" ") : "" });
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
  // kind : « photo » dans l'onglet « Picture » (panel-photo.js), « banner » dans l'onglet « Banner » (panel-banner.js).
  B.pictureTools = { encode, wear, KINDS };
  B.pictures = (kind) => [
    h("div", "i42-pics", [row(kind)]), linkRow(kind), ...(busy ? [] : B.crop(kind)),
    problem ? h("p", "i42-pics-note", problem, { role: "alert" })
      : h("p", "i42-pics-note", "Only people with 42 Intra Refresh can see it, and only if you share your profile."),
  ];
})();
