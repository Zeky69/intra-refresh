// Un clic sur la photo de la bannière l'ouvre en grand, dans sa version d'origine.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, h, text } = I42.kit;
  const { userOf, loginHere } = I42.cardData;
  const PHOTO = ".profile-banner .user-image, .profile-banner [data-part='photo']";

  const canZoom = (node) =>
    document.documentElement.classList.contains("i42") && !node.closest("[inert], .i42-panel, .i42-plain") && !$(".i42-toolbar");
  const urlOf = (node) =>
    $("img", node)?.src || getComputedStyle(node).backgroundImage.match(/url\("?(.+?)"?\)/)?.[1] || "";

  function zoomable(node) {
    if (node.dataset.i42Zoom || !urlOf(node)) return;
    node.dataset.i42Zoom = "1";
    node.tabIndex = 0;
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", "Show the photo full size");
  }

  async function zoom(node) {
    const shown = urlOf(node);
    if (!shown || $(".i42-photo")) return;
    const picture = new Image();
    picture.alt = text($(".profile-banner .name, .profile-banner .v-name")) || "Profile photo";
    picture.src = shown;
    const close = h("button", "", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    const box = h("dialog", "i42-photo", [picture, close]);
    box.setAttribute("aria-label", "Profile photo");
    box.addEventListener("click", () => box.close());
    box.addEventListener("close", () => { box.remove(); node.focus({ preventScroll: true }); });
    document.body.append(box);
    box.showModal();
    if (I42.pictures.photo()) return; // une photo choisie : c'est déjà la bonne
    // La bannière affiche parfois une version réduite : l'originale la remplace dès qu'elle est chargée.
    try {
      const best = (await userOf(loginHere(), AbortSignal.timeout(10000)))?.image?.link;
      if (!best || best === shown) return;
      const large = new Image();
      large.onload = () => { picture.src = best; };
      large.src = best;
    } catch {}
  }

  const photoAt = (event) => {
    const node = event.target.closest?.(PHOTO);
    return node && canZoom(node) ? node : null;
  };
  document.addEventListener("pointerover", (event) => { const node = photoAt(event); if (node) zoomable(node); });
  // Une fois la page affichée : lire l'image de la photo avant ferait calculer toute la page d'origine, juste avant de la changer.
  addEventListener("load", () => (globalThis.requestIdleCallback ?? setTimeout)(() => { for (const node of $$(PHOTO)) zoomable(node); }));
  document.addEventListener("click", (event) => { const node = photoAt(event); if (node) zoom(node); });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!event.target.matches?.(PHOTO) || !canZoom(event.target)) return;
    event.preventDefault();
    zoom(event.target);
  });
})();
