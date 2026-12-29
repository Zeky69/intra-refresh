// Profil : la petite marque à côté du login de quelqu'un qui utilise 42 Intra Refresh.
// Seulement chez les personnes connectées avec 42, une fois informées (popup/mark.js, site/connect.js, server/src/marques.js).
(() => {
  const I42 = globalThis.I42;
  const { $, el, svg } = I42.dom;
  const { loginInPath } = I42.page;
  const NAME = "Uses 42 Intra Refresh";
  const MARK = "M192 404V108L78 288H206C262 288 262 250 262 200C262 142 296 110 340 110C386 110 414 142 414 182C414 220 394 244 368 274L262 404H424"; // icons/icon.svg
  const shown = { mine: false, theirs: false }; // chez toi ; chez la personne affichée

  const on = () => Boolean(I42.state.on && loginInPath() && (I42.onMyProfile() ? shown.mine : shown.theirs));
  function build() {
    // Une pastille de la couleur du texte, où le logo est découpé : la bannière se voit au travers.
    const tile = (more) => svg("rect", { width: 512, height: 512, rx: 130, ...more });
    const logo = svg("path", { d: MARK, transform: "translate(28 28) scale(.89)", fill: "none", stroke: "#000", "stroke-width": 56, "stroke-linecap": "round", "stroke-linejoin": "round" });
    const drawing = svg("svg", { viewBox: "0 0 512 512", "aria-hidden": "true" }, [
      svg("mask", { id: "i42-uses-cut" }, [tile({ fill: "#fff" }), logo]),
      tile({ fill: "currentColor", mask: "url(#i42-uses-cut)" }),
    ]);
    const node = el("span", "i42-uses", [drawing], { role: "img", "aria-label": NAME });
    node.title = NAME;
    return node;
  }
  // La bannière du site. Les autres dispositions posent la marque elles-mêmes (cards/site/banner.js).
  function draw() {
    const banner = $(".profile-banner");
    const login = banner && $(".login", banner);
    const node = banner && $(".login ~ .i42-uses", banner);
    if (!login || !on() || banner.closest(".i42-plain") || $(":scope > .i42-view", banner)) return node?.remove();
    if (!node) login.after(build());
  }
  function set(who, value) {
    if (shown[who] === value) return;
    shown[who] = value;
    draw();
    I42.refresh?.();
  }

  const mine = (account) => set("mine", Boolean(account?.token && account.mark));
  chrome.storage.local.get({ account: null }, ({ account }) => mine(account));
  chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.account) mine(changes.account.newValue); });
  I42.onScan(draw);
  I42.badge = { on, build, theirs: (value) => set("theirs", value) };
})();
