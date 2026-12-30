// Amis : la carte de l'accueil, dans son style par défaut.
(() => {
  const I42 = globalThis.I42;
  const { el, button } = I42.dom;
  const F = I42.friendList;
  const { state } = F;

  let card = null;
  const rows = new Map(); // login -> { node, photo, state, src, text }

  function buildCard() {
    const count = el("span", "", "");
    const list = el("ul");
    const empty = el("p", "i42-friends-empty", "Open someone's profile and click “Add friend” to see them here.");
    const top = el("div", "i42-friends-head", [el("strong", "", "Friends"), count]);
    return { node: el("section", "i42-friends", [top, list, empty]), count, list, empty };
  }

  function buildRow(login) {
    const photo = el("span", "i42-friend-photo", login.slice(0, 2));
    const name = el("a", "i42-friend-name", login);
    name.href = `/users/${encodeURIComponent(login)}`;
    const status = el("span", "i42-friend-state");
    const cross = button("i42-friend-remove", "×", () => F.remove(login), `Remove ${login} from your friends`);
    cross.title = "Remove";
    return { node: el("li", "", [photo, el("div", "", [name, status]), cross]), photo, state: status };
  }

  function drawPhoto(row, src) {
    if (!src || row.src === src) return;
    row.src = src;
    const image = new Image();
    image.alt = "";
    image.onload = () => row.photo.replaceChildren(image); // les initiales restent si la photo manque
    image.src = src;
  }
  function drawRow(login) {
    const row = rows.get(login) ?? buildRow(login);
    rows.set(login, row);
    const info = state.infos[login] ?? {};
    drawPhoto(row, info.photo);
    const online = F.known() && Boolean(info.online);
    row.node.classList.toggle("online", online);
    row.node.classList.toggle("i42-asking", !state.fresh && !state.failed);
    const text = online ? `${info.host} ${F.since(info)}` : F.awayText(info);
    if (row.text === text) return row.node;
    row.text = text;
    if (online) {
      const seat = el("a", "", info.host);
      seat.href = `${F.CLUSTERS}#${encodeURIComponent(info.host)}`;
      seat.title = "Show on the map";
      row.state.replaceChildren(seat, ` ${F.since(info)}`);
    } else row.state.textContent = text;
    return row.node;
  }

  function countText() {
    const { friends, infos, failed, fresh } = state;
    if (!friends.length) return "";
    if (failed) return "The intra didn't answer";
    return fresh ? `${friends.filter((login) => infos[login]?.online).length} online` : "";
  }
  function drawCard() {
    const grid = location.pathname === "/" && document.querySelector(I42.onV3 ? ".container-fullsize" : ".container-fullsize > .row");
    if (!grid || !state.shown || !state.on || !state.friends) { card?.node.remove(); return; }
    card ??= buildCard();
    if (!card.node.isConnected) { if (I42.onV3) grid.append(card.node); else grid.prepend(card.node); } // la v3 garde l'ordre de ses blocs
    for (const login of rows.keys()) {
      if (!state.friends.includes(login)) { rows.get(login).node.remove(); rows.delete(login); }
    }
    const nodes = F.sorted().map(drawRow);
    if (nodes.some((node, i) => card.list.children[i] !== node)) card.list.replaceChildren(...nodes);
    const count = countText();
    if (card.count.textContent !== count) card.count.textContent = count;
    card.list.hidden = !state.friends.length;
    card.empty.hidden = Boolean(state.friends.length);
  }

  Object.assign(F, { drawCard });
})();
