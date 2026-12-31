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

  // ---------- Arrivées : ouvrir un profil. L'animation prend tout l'écran, puis le profil se range dans son cadre ----------
  // Les vraies animations de l'extension (arrivees.js). Si la machine ne peut pas les dessiner, la même arrivée en vidéo.
  const screen = $(".screen"), profile = $(".profile"), film = $(".screen video");
  const visits = [...document.querySelectorAll(".visits button")];
  const RETURN = { duration: 640, easing: "cubic-bezier(.3, 0, .1, 1)" };
  const thumb = ({ dataset: { id } }) => `/video/${id}.webp`;
  let chosen = null, show = null, homing = null, onlyFilm = Boolean(navigator.connection?.saveData), player = null;

  // Le profil agrandi couvre l'écran ; il garde ses proportions, le bas dépasse s'il le faut.
  function spread() {
    const at = screen.getBoundingClientRect(), k = Math.max(innerWidth / at.width, innerHeight / at.height);
    return `translate(${(innerWidth - at.width * k) / 2 - at.x}px, ${-at.y}px) scale(${k})`;
  }
  function settle() {
    if (homing || !profile.classList.contains("wide")) return;
    homing = profile.animate([{ transform: spread(), borderRadius: "0px" }, { transform: "none", borderRadius: getComputedStyle(screen).borderRadius }], RETURN);
    homing.finished.catch(() => {}).then(() => { profile.classList.remove("wide"); profile.style.transform = ""; homing = null; });
  }
  const leave = () => { show?.skip(); settle(); film.classList.remove("wide"); };

  const loadPlayer = () => (player ??= new Promise((done, fail) => {
    const script = Object.assign(document.createElement("script"), { src: screen.dataset.player, onload: done, onerror: fail });
    script.dataset.engine = screen.dataset.engine;
    document.head.append(script);
  }));
  const get = (button) => loadPlayer().then(() => ARRIVEES.fetch(button.dataset.id, button.dataset.mark)).catch(() => {});

  async function real(button, wide, still) {
    await loadPlayer();
    const next = await ARRIVEES.prepare({ id: button.dataset.id, mark: button.dataset.mark, place: JSON.parse(button.dataset.place), profile, host: screen, wide, still });
    if (chosen !== button) return next.drop();
    show = next;
    film.pause(); film.hidden = true; profile.hidden = false;
    if (wide) {
      screen.scrollIntoView({ block: "end", behavior: "instant" });
      profile.style.transform = spread();
      profile.classList.add("wide");
    }
    next.play(settle);
  }
  async function filmed(button, wide, still) {
    globalThis.ARRIVEES?.close();
    film.hidden = false; profile.hidden = true;
    film.poster = thumb(button);
    film.src = `/video/${button.dataset.id}.mp4`;
    await new Promise((done, fail) => { film.addEventListener("canplay", done, { once: true }); film.addEventListener("error", fail, { once: true }); film.load(); });
    if (chosen !== button) return;
    if (still) { film.currentTime = 4.5; return; }
    if (wide) { screen.scrollIntoView({ block: "end", behavior: "instant" }); film.classList.add("wide"); }
    await film.play();
  }
  film.addEventListener("timeupdate", () => { if (film.currentTime > 3.4) film.classList.remove("wide"); });

  async function visit(button, { wide = false, still = false } = {}) {
    leave();
    homing?.finish();
    chosen = button;
    for (const other of visits) { other.setAttribute("aria-pressed", String(other === button)); other.classList.toggle("wait", other === button); }
    try {
      if (onlyFilm) await filmed(button, wide, still);
      else await real(button, wide, still).catch((error) => { console.debug("Arrivée en vidéo :", error.message); if (chosen !== button) return; onlyFilm = true; return filmed(button, wide, still); });
    } catch {} finally { button.classList.remove("wait"); }
  }
  for (const node of [profile, film]) node.addEventListener("click", leave);
  addEventListener("keydown", (event) => { if (event.key === "Escape") leave(); });
  for (const event of ["wheel", "resize"]) addEventListener(event, () => { if ($(".screen > .wide")) leave(); }, { passive: true });
  for (const button of visits) {
    for (const event of ["pointerenter", "focus"]) button.addEventListener(event, () => { if (!onlyFilm) get(button); });
    button.addEventListener("click", () => {
      for (const input of document.querySelectorAll(".seeds input")) input.checked = false;
      paint(button.dataset.color); // tout le site prend la couleur du thème
      const wide = innerWidth >= innerHeight && !calm.matches; // écran en hauteur : dans le cadre, où l'arrivée se voit en entier
      if (!wide) screen.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
      visit(button, { wide, still: calm.matches });
    });
  }
  // En approchant : le premier se prépare. À l'écran : il s'ouvre une fois, dans son cadre.
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect();
    profile.style.backgroundImage = `url(${thumb(visits[0])})`;
    if (!onlyFilm) get(visits[0]);
  }, { rootMargin: "600px" }).observe(screen);
  if (!onlyFilm) new IntersectionObserver(([entry], watch) => { if (entry.isIntersecting) { watch.disconnect(); if (!chosen) visit(visits[0], { still: calm.matches }); } }, { threshold: .6 }).observe(screen);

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
