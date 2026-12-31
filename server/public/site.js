// Couleur du site, choix du style (la section Styles le porte), mini-page à réorganiser, et adresse à copier selon le navigateur.
(() => {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const $ = (selector) => document.querySelector(selector);

  // ---------- Couleur : le site suit, et le 42 se redessine ----------
  const big = $(".hero .mark");
  const paint = (color) => { root.style.setProperty("--seed", color); try { sessionStorage.setItem("seed", color); } catch {} };
  for (const input of document.querySelectorAll(".seeds input")) {
    input.addEventListener("change", () => {
      paint(input.value);
      for (const drawn of big.getAnimations({ subtree: true })) { drawn.cancel(); drawn.play(); }
    });
    try { if (sessionStorage.getItem("seed") === input.value) { input.checked = true; paint(input.value); } } catch {}
  }

  // ---------- Signature de fin : elle s'écrit quand on y arrive ----------
  const signature = $(".signature");
  if (!calm.matches) new IntersectionObserver(([entry], watch) => { if (entry.isIntersecting) { signature.classList.add("drawn"); watch.disconnect(); } }, { threshold: .35 }).observe(signature);

  // ---------- Langues : le menu se ferme en cliquant ailleurs ou avec Échap ----------
  const langs = $(".langs");
  document.addEventListener("click", (event) => { if (!langs.contains(event.target)) langs.open = false; });
  langs.addEventListener("keydown", (event) => { if (event.key === "Escape") { langs.open = false; langs.firstElementChild.focus(); } });

  // ---------- Styles ----------
  const stage = $(".stage");
  const picture = $(".stage picture");
  const [small, large] = [picture.querySelector("source"), picture.querySelector("img")];
  const mobile = matchMedia("(max-width: 640px)");
  const source = (look) => `/img/${look}${mobile.matches ? "-mobile" : ""}.webp`;
  const ready = new Map();
  function load(look) {
    const url = source(look);
    if (!ready.has(url)) { const image = new Image(); image.src = url; ready.set(url, image.decode().catch(() => {})); }
    return ready.get(url);
  }
  let wanted = "origine";
  async function wear(look) {
    wanted = look;
    await load(look);
    if (wanted !== look) return; // un autre style a été choisi entre-temps
    const change = () => {
      stage.dataset.look = look;
      small.srcset = `/img/${look}-mobile.webp`;
      large.src = `/img/${look}.webp`;
    };
    if (document.startViewTransition && !calm.matches) document.startViewTransition(change); else change();
    try { sessionStorage.setItem("look", look); } catch {}
  }
  for (const input of document.querySelectorAll(".stage .pick input")) {
    input.addEventListener("change", () => { wear(input.value); input.parentElement.scrollIntoView({ block: "nearest", inline: "center", behavior: calm.matches ? "auto" : "smooth" }); });
    input.parentElement.addEventListener("pointerenter", () => load(input.value));
  }
  let kept = "";
  try { kept = sessionStorage.getItem("look") ?? ""; } catch {}
  const before = kept && [...document.querySelectorAll(".stage .pick input")].find((input) => input.value === kept);
  if (before) { before.checked = true; wear(kept); }

  // ---------- Mini-page : on échange deux cartes ----------
  const board = $(".board");
  const live = $(".live");
  const tiles = () => [...board.children];
  function swap(a, b) {
    const from = new Map(tiles().map((tile) => [tile, tile.getBoundingClientRect()]));
    a.style.transform = "";
    const mark = document.createComment("");
    a.replaceWith(mark);
    b.replaceWith(a);
    mark.replaceWith(b);
    if (calm.matches) return;
    for (const tile of [a, b]) {
      const [old, now] = [from.get(tile), tile.getBoundingClientRect()];
      tile.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .8, .2, 1)" });
    }
  }
  board.addEventListener("pointerdown", (event) => {
    const tile = event.target.closest(".tile");
    // Au doigt, seule la poignée déplace : le reste laisse défiler la page.
    if (!tile || event.button || (event.pointerType !== "mouse" && !event.target.closest(".grip"))) return;
    const [x, y] = [event.clientX, event.clientY];
    let over = null;
    tile.setPointerCapture(event.pointerId);
    tile.classList.add("held");
    const move = (e) => {
      tile.style.transform = `translate(${e.clientX - x}px, ${e.clientY - y}px)`;
      const next = tiles().find((other) => { const r = other.getBoundingClientRect(); return other !== tile && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; }) ?? null;
      if (next !== over) { over?.classList.remove("over"); next?.classList.add("over"); over = next; }
    };
    const drop = (e) => {
      tile.removeEventListener("pointermove", move);
      for (const name of ["pointerup", "pointercancel"]) tile.removeEventListener(name, drop);
      tile.classList.remove("held");
      over?.classList.remove("over");
      if (over && e.type === "pointerup") return swap(tile, over);
      const away = tile.style.transform;
      tile.style.transform = "";
      if (away && !calm.matches) tile.animate([{ transform: away }, { transform: "none" }], { duration: 200, easing: "ease-out" });
    };
    tile.addEventListener("pointermove", move);
    for (const name of ["pointerup", "pointercancel"]) tile.addEventListener(name, drop);
  });
  board.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key];
    const tile = event.target.closest(".tile");
    if (!step || !tile) return;
    event.preventDefault();
    const list = tiles();
    const other = list[list.indexOf(tile) + step];
    if (!other) return;
    swap(tile, other);
    tile.focus();
    live.textContent = `${tile.getAttribute("aria-label")} : ${tiles().indexOf(tile) + 1} / ${list.length}`;
  });

  // ---------- Arrivées : ouvrir un profil. L'animation prend tout l'écran, puis se range dans son cadre ----------
  const film = $(".screen video");
  const visits = [...document.querySelectorAll(".visits button")];
  const REVEALED = 3.35; // secondes : l'animation est finie, le profil est là
  const RETURN = { duration: 620, easing: "cubic-bezier(.3, 0, .1, 1)" };
  let chosen = null, homing = null;
  // Du plein écran vers le cadre.
  function settle() {
    if (homing || !film.classList.contains("wide")) return;
    const to = film.parentElement.getBoundingClientRect();
    homing = film.animate([
      { inset: "auto", top: 0, left: 0, width: `${innerWidth}px`, height: `${innerHeight}px`, borderRadius: "0px" },
      { inset: "auto", top: `${to.top}px`, left: `${to.left}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: getComputedStyle(film.parentElement).borderRadius },
    ], RETURN);
    homing.finished.catch(() => {}).then(() => { film.classList.remove("wide"); homing = null; });
  }
  const loaded = () => new Promise((done, fail) => {
    if (film.readyState >= 3) return done();
    film.addEventListener("canplay", done, { once: true });
    film.addEventListener("error", fail, { once: true });
  });
  async function visit(button, wide) {
    chosen = button;
    homing?.finish();
    film.classList.remove("wide");
    for (const other of visits) { other.setAttribute("aria-pressed", String(other === button)); other.classList.toggle("wait", other === button); }
    const url = `/video/${button.dataset.id}.mp4`;
    film.poster = `/video/${button.dataset.id}.webp`;
    if (!film.src.endsWith(url)) film.src = url;
    film.preload = "auto";
    if (film.readyState === 0) film.load();
    try { film.currentTime = 0; await loaded(); } catch { button.classList.remove("wait"); return; }
    if (chosen !== button) return; // un autre a été choisi entre-temps
    button.classList.remove("wait");
    if (wide) {
      film.parentElement.scrollIntoView({ block: "end", behavior: "instant" });
      film.classList.add("wide");
    }
    film.play().catch(settle);
  }
  film.addEventListener("timeupdate", () => { if (film.currentTime >= REVEALED) settle(); });
  for (const event of ["ended", "error", "click"]) film.addEventListener(event, settle);
  addEventListener("keydown", (event) => { if (event.key === "Escape") settle(); });
  for (const event of ["wheel", "resize"]) addEventListener(event, settle, { passive: true });
  for (const button of visits) button.addEventListener("click", () => {
    for (const input of document.querySelectorAll(".seeds input")) input.checked = false;
    paint(button.dataset.color); // tout le site prend la couleur du thème
    // Mouvement réduit : le profil déjà ouvert, sans animation. Écran en hauteur : l'arrivée reste dans le cadre, qui est vu en entier.
    if (calm.matches) return still(button);
    if (innerWidth < innerHeight) film.parentElement.scrollIntoView({ block: "center", behavior: "smooth" });
    visit(button, innerWidth >= innerHeight);
  });
  async function still(button) {
    await visit(button, false);
    film.pause();
    film.currentTime = REVEALED + 1;
  }
  // En approchant : l'image du premier. À l'écran : il s'ouvre une fois, dans son cadre.
  new IntersectionObserver(([entry], watch) => { if (entry.isIntersecting) { film.poster ||= `/video/${visits[0].dataset.id}.webp`; watch.disconnect(); } }, { rootMargin: "600px" }).observe(film.parentElement);
  if (!calm.matches && !navigator.connection?.saveData) {
    new IntersectionObserver(([entry], watch) => { if (entry.isIntersecting) { watch.disconnect(); if (!chosen) visit(visits[0], false); } }, { threshold: .6 }).observe(film.parentElement);
  }

  // ---------- Installation ----------
  const agent = navigator.userAgent;
  const phone = /Android|iPhone|iPad/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1);
  const warn = $(".warn");
  if (phone) warn.textContent = warn.dataset.phone;
  else if (/Safari\//.test(agent) && !/Chrome\//.test(agent)) warn.textContent = warn.dataset.other;
  else if (/Firefox\//.test(agent)) {
    const get = $(".hero .get");
    for (const other of document.querySelectorAll(".hero .second, .hero .wait, .hero .ver")) other.remove(); // le Store et son numéro de version ne concernent pas Firefox
    get.href = get.dataset.firefox;
    get.textContent = get.dataset.label;
    $('.browsers [value="firefox"]').checked = true;
  }
  // « La dernière version » mène à ses étapes, déjà choisies.
  $(".hero .second")?.addEventListener("click", () => { $('.browsers [value="chrome"]').checked = true; $('.versions [value="latest"]').checked = true; });
  for (const copy of document.querySelectorAll(".address button")) {
    const text = copy.textContent;
    copy.addEventListener("click", async () => {
      const address = copy.previousElementSibling;
      try { await navigator.clipboard.writeText(address.textContent); copy.textContent = copy.dataset.done; } catch { getSelection().selectAllChildren(address); return; }
      setTimeout(() => { copy.textContent = text; }, 1600);
    });
  }
})();
