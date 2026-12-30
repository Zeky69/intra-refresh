// Sur l'accueil et les profils : réveille la synchronisation, et affiche le style des personnes qui partagent le leur, ou celui par défaut.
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
  const SEEING = "intra-refresh-seeing"; // dernière réponse : le style des autres est-il affiché ?
  const MARKED = "intra-refresh-marked"; // les derniers profils vus avec la marque
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const PLAIN = { login, items: null, skin: I42.SKIN, plain: true }; // personne sans style partagé : la vue par défaut, pas la tienne
  function clean(found) {
    if (!found) return PLAIN;
    const { items, skin: { tune, ...skin }, more, kept, friends } = globalThis.I42_CLEAN.cleanProfile(found);
    // Partagé sans couleur (la sienne n'était pas encore connue) : celle de sa coalition, lue dans sa bannière.
    return { login, items, more, kept, friends, skin: { ...skin, accent: skin.accent || "auto", fx: skin.fx ?? {}, tunes: tune ? { [skin.look || "base"]: tune } : {} } };
  }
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
    if (!profile || (profile.plain && I42.plainSkin())) return node?.remove(); // rien à comparer
    if (!nav) return;
    if (!node) {
      node = I42.el("button", "i42-guest", "");
      node.type = "button";
      node.addEventListener("click", () => show(!shown));
      nav.prepend(node);
    }
    const name = !shown ? "Your style" : profile.plain ? "Default style" : `${login}'s style`;
    if (node.textContent !== name) node.textContent = name;
    node.title = shown ? "Show this profile with your own style" : profile.plain ? "Show this profile with the default style" : `Show the style chosen by ${login}`;
    node.setAttribute("aria-label", `${name}. ${node.title}`);
  }
  function learn(next) {
    const same = JSON.stringify(next) === JSON.stringify(profile);
    profile = next;
    if (same) return chip();
    // Ses feuilles d'abord : son style se montre d'un coup, jamais à moitié.
    const { late } = I42;
    const wait = profile && late.need(late.skin(profile.skin), late.cards(profile.items), late.more(profile.more));
    if (!wait || late.ready() || !document.body) return show(Boolean(profile));
    wait.then(() => { if (profile === next) show(true); });
  }
  // La marque à côté du login. Gardée d'une visite à l'autre, pour être là dès le premier affichage.
  function mark(on) {
    I42.badge.theirs(on);
    const rest = (read(MARKED) ?? []).filter((name) => name !== login).slice(-39);
    write(MARKED, on ? [...rest, login] : rest);
  }
  const isMe = I42.mine;
  async function start() {
    if (ended || isMe()) return;
    // Avant la réponse : la dernière version connue, pour ne pas voir la page changer de style.
    if (I42.state.seeOthers !== false && I42.state.on !== false && read(SEEING)) {
      learn(clean(read(CACHE)?.[login]));
      I42.badge.theirs(Boolean(read(MARKED)?.includes(login)));
    }
    // Le réglage est relu par background.js : la copie locale peut être en retard.
    const answer = await chrome.runtime.sendMessage({ i42: "profile", login }).catch(() => null);
    if (!answer || answer.error || ended || isMe()) return; // pas de réponse : on garde ce qui est affiché
    const seeing = Boolean(answer.value);
    write(SEEING, seeing);
    mark(Boolean(answer.value?.mark));
    if (!seeing) return learn(null);
    const found = answer.value.profile;
    const rest = Object.entries(read(CACHE) ?? {}).filter(([name]) => name !== login).slice(-19);
    write(CACHE, Object.fromEntries(found ? [...rest, [login, found]] : rest));
    learn(clean(found));
  }
  start();
  document.addEventListener("DOMContentLoaded", () => { if (isMe() && profile) { ended = true; learn(null); } else chip(); });
  // La v3 dessine sa barre du haut après coup : c'est elle qui dit si ce profil est le tien, et qui porte le bouton.
  if (I42.onV3) I42.onScan(() => {
    if (ended || !profile) return;
    if (isMe()) { ended = true; learn(null); } else if (!document.querySelector(".i42-guest")) chip();
  });
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "sync" && changes.seeOthers) { if (changes.seeOthers.newValue === false) { learn(null); mark(false); } else start(); } });
  // « Customize » revient toujours à ta propre vue.
  I42.guestLeft = () => { shown = false; chip(); };
})();
