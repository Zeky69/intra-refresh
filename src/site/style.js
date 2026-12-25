// Page de partage du site (/style#code) : montre le style reçu, et le pose si la personne clique.
// Le site n'a aucun moyen de le faire à sa place : les boutons sont dans une racine fermée que la page ne peut pas atteindre,
// seul un vrai clic compte, et rien n'est écrit par ce script. C'est le fond de l'extension qui relit le code et enregistre.
(() => {
  const page = document.getElementById("i42-style");
  if (!page) return;
  const { TEXTS, pick } = globalThis.I42_LANGS;
  const CSS = `
    :host { all: initial; display: block; color: inherit; font: inherit; }
    [hidden] { display: none !important; }
    label { display: flex; gap: 14px; align-items: flex-start; margin-top: 22px; cursor: pointer; font-weight: 600; }
    label small { display: block; margin-top: 2px; color: var(--mist, inherit); font-size: .86em; font-weight: 400; }
    input { flex: none; width: 20px; height: 20px; margin: 4px 0 0; accent-color: var(--n3, #00a7a6); }
    div { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 26px; }
    button {
      min-height: 52px; padding: 0 26px; border: 2px solid var(--n2, #0c7174); border-radius: 52px; background: none;
      color: inherit; font: inherit; font-weight: 650; cursor: pointer;
    }
    button.main { border-color: #fff; background: #fff; color: var(--n0, #062b2e); }
    button:disabled { opacity: .5; cursor: default; }
    :focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
    p { margin: 18px 0 0; }
    p:empty { display: none; }`;

  let T = TEXTS.en;
  let shownAt = 0;
  const make = (tag, props, ...content) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...content);
    return node;
  };
  const send = async (message) => {
    const answer = await chrome.runtime.sendMessage(message);
    if (!answer || answer.error) throw new Error(answer?.error ?? "offline");
    return answer.value;
  };

  // Titre et aperçu dans la page, avec son style à elle ; boutons à part, hors de sa portée.
  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "closed" });
  const choice = make("input", { type: "checkbox" });
  const cards = make("label", { hidden: true }, choice, make("span", {}));
  const status = make("p", {});
  status.setAttribute("role", "status");
  const row = make("div", {});
  root.append(make("style", { textContent: CSS }), make("slot", {}), cards, row, status);

  // Vrai seulement pour un geste de la personne sur un bouton qu'elle voit : ni un clic fait par la page, ni un bouton rendu
  // transparent ou recouvert par elle.
  function meant(event) {
    if (!event.isTrusted || Date.now() - shownAt < 400) return false;
    if (!host.checkVisibility({ opacityProperty: true, visibilityProperty: true, checkOpacity: true, checkVisibilityCSS: true })) return false;
    const byKeyboard = event.detail === 0;
    return byKeyboard || document.elementFromPoint(event.clientX, event.clientY) === host;
  }
  function button(text, main, onClick) {
    const node = make("button", { type: "button", textContent: text, className: main ? "main" : "" });
    node.addEventListener("click", (event) => {
      if (!meant(event)) return;
      for (const other of row.children) other.disabled = true;
      Promise.resolve(onClick()).catch((error) => { status.textContent = { full: T.full }[error.message] ?? T.failed; }).finally(() => {
        for (const other of row.children) other.disabled = false;
      });
    });
    return node;
  }
  function show(title, text, content = [], buttons = []) {
    host.replaceChildren(make("h1", { textContent: title }), make("p", { textContent: text }), ...content);
    row.replaceChildren(...buttons);
    status.textContent = "";
    shownAt = Date.now();
    if (!host.isConnected) page.replaceChildren(host);
  }

  const openIntra = () => button(T.openIntra, true, () => { location.href = "https://profile.intra.42.fr/"; });
  const goBack = () => button(T.back, false, async () => {
    await send({ i42: "styleBack" });
    await read();
    status.textContent = T.backDone;
  });

  let turn = 0;
  async function read() {
    const mine = ++turn;
    const code = location.hash.slice(1);
    if (!code) return; // la page explique déjà ce qu'est un style partagé
    let style = null;
    let problem = "";
    try { style = await send({ i42: "readStyle", code }); } catch (error) { problem = error.message; }
    const { styleBefore } = await chrome.storage.local.get({ styleBefore: null });
    if (mine !== turn) return; // un autre lien a été ouvert entre-temps
    const back = styleBefore ? [goBack()] : [];
    choice.checked = false;
    cards.hidden = !style?.home && !style?.profile;
    if (problem === "newer") return show(T.linkNewer, T.newer, [], back);
    if (problem === "broken") return show(T.linkBroken, T.linkBrokenText, [], back);
    if (problem) return; // l'extension n'a pas répondu : la page garde ses explications
    async function use() {
      await send({ i42: "wearStyle", code, cards: choice.checked });
      cards.hidden = true;
      row.replaceChildren(openIntra(), goBack());
      status.textContent = T.worn;
    }
    show(T.giftTitle, T.gift, [globalThis.I42_STYLE_VIEW(style, T)], [button(T.use, true, use), ...back]);
  }

  chrome.storage.sync.get({ lang: "" }, ({ lang }) => {
    const chosen = pick(lang, chrome.i18n.getUILanguage());
    T = TEXTS[chosen];
    host.lang = chosen;
    cards.lastChild.append(T.useCards, make("small", { textContent: T.useCardsText }));
    read();
    addEventListener("hashchange", read);
  });
})();
