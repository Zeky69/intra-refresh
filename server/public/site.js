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

  // ---------- Arrivées : la vidéo n'est demandée qu'en approchant, et ne joue qu'à l'écran ----------
  const film = $(".openings video");
  new IntersectionObserver(([entry], watch) => { if (entry.isIntersecting) { film.poster = film.dataset.poster; watch.disconnect(); } }, { rootMargin: "600px" }).observe(film);
  // Mouvement réduit ou économie de données : elle attend un clic sur lecture. Mise en pause à la main, elle le reste.
  if (!calm.matches && !navigator.connection?.saveData) {
    let ours = false, stopped = false;
    film.addEventListener("pause", () => { if (!ours) stopped = true; ours = false; });
    film.addEventListener("play", () => { stopped = false; });
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { if (!stopped) film.play().catch(() => {}); } else if (!film.paused) { ours = true; film.pause(); }
    }, { threshold: .35 }).observe(film);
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
