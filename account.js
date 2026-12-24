// Sur l'accueil et les profils : réveille la synchronisation, et affiche le style des personnes qui partagent le leur.
(() => {
  const I42 = globalThis.I42;
  if (!I42) return;
  const send = async (message) => { try { return (await chrome.runtime.sendMessage(message))?.value ?? null; } catch { return null; } };
  const hello = () => { if (document.visibilityState === "visible") send({ i42: "hello" }); };
  hello();
  document.addEventListener("visibilitychange", hello);

  const login = location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1]?.toLowerCase();
  if (!login || !I42.setGuest) return;
  const CACHE = "intra-refresh-guests"; // copie lue avant le premier affichage, pour ne pas voir la page changer de style
  const ME = "intra-refresh-me";
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const clean = (profile) => profile && { ...globalThis.I42_CLEAN.cleanProfile(profile), login };
  let profile = null;
  let shown = false;
  let ended = false;

  function show(on) {
    if (I42.setGuest(on ? profile : null) === false) return;
    shown = on;
    chip();
  }
  // Bouton en haut de la page : passe du style de la personne au tien.
  function chip() {
    const nav = document.querySelector(".main-navbar-user-nav");
    let node = document.querySelector(".i42-guest");
    if (!profile) return node?.remove();
    if (!nav) return;
    if (!node) {
      node = I42.el("button", "i42-guest", "");
      node.type = "button";
      node.addEventListener("click", () => show(!shown));
      nav.prepend(node);
    }
    const name = shown ? `${login}'s style` : "Your style";
    if (node.textContent !== name) node.textContent = name;
    node.title = shown ? "Show this profile with your own style" : `Show the style chosen by ${login}`;
    node.setAttribute("aria-label", `${name}. ${node.title}`);
  }
  function learn(next) {
    const same = JSON.stringify(next) === JSON.stringify(profile);
    profile = next;
    if (!same) show(Boolean(profile)); else chip();
  }
  function isMe() {
    const me = I42.myLogin().toLowerCase();
    if (me && read(ME) !== me) write(ME, me);
    return (me || read(ME)) === login;
  }
  function start() {
    if (ended || I42.state.seeOthers === false || I42.state.on === false || isMe()) return;
    const kept = read(CACHE)?.[login];
    if (kept) learn(clean(kept));
    send({ i42: "profile", login }).then((found) => {
      if (ended || isMe()) return;
      const rest = Object.entries(read(CACHE) ?? {}).filter(([name]) => name !== login).slice(-19);
      write(CACHE, Object.fromEntries(found ? [...rest, [login, found]] : rest));
      learn(clean(found));
    });
  }
  start();
  document.addEventListener("DOMContentLoaded", () => { if (isMe() && profile) { ended = true; learn(null); } else chip(); });
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "sync" && changes.seeOthers) { if (changes.seeOthers.newValue === false) learn(null); else start(); } });
  // « Customize » revient toujours à ta propre vue.
  I42.guestLeft = () => { shown = false; chip(); };
})();
