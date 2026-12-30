// Carte « Friends » : les autres styles de la liste d'amis. Les données viennent de profile/friends/.
(() => {
  const I42 = globalThis.I42;
  const { $, h, link, action, image, head, empty, BOTH } = I42.kit;

  function friendLink(f, className, content) {
    const node = link(`/users/${encodeURIComponent(f.login)}`, className, content);
    if (f.online) node.classList.add("online");
    return node;
  }
  function seatLink(f, className = "v-seat") {
    const node = link(`https://meta.intra.42.fr/clusters#${encodeURIComponent(f.host)}`, className, f.host);
    node.title = "Show on the map";
    return node;
  }
  const guest = () => I42.board?.state.guest ?? null;
  const noFriends = () => empty(guest() ? "No friends here yet." : "Open someone's profile and click “Add friend” to see them here.");
  const online = (list) => `${list.filter((f) => f.online).length} online`;
  // « Offline for 3 h » devient « for 3 h » : la place manque dans ces styles.
  const away = (f) => f.text.replace(/^Offline(, here)? ?/, "") || "Offline";

  const faces = (d) => [head("Friends", online(d)), d.length ? h("div", "v-faces", d.map((f) => friendLink(f, "", [
    image(f.photo, "", f.login),
    h("strong", "", f.login),
    h("span", "", f.online ? f.since : away(f)),
  ]))) : noFriends()];

  function seats(d) {
    if (!d.length) return [head("Friends", online(d)), noFriends()];
    const here = d.filter((f) => f.online);
    const gone = d.filter((f) => !f.online);
    const chip = (f) => { const node = friendLink(f, "", f.login); node.title = f.text; return node; };
    return [
      head("Friends", online(d)),
      here.length
        ? h("div", "v-seats", here.map((f) => h("div", "", [seatLink(f), friendLink(f, "", f.login), h("span", "", f.since)])))
        : empty("Nobody is connected right now."),
      ...(gone.length ? [h("div", "v-chips quiet", gone.map(chip))] : []),
    ];
  }

  const rows = (d) => [head("Friends", online(d)), d.length ? h("div", "v-rows", d.map((f) => friendLink(f, "v-friend", [
    h("i", ""),
    h("strong", "", f.login),
    h("span", "v-right", f.online ? `${f.host} ${f.since}` : away(f)),
  ]))) : noFriends()];

  // La liste par défaut, pour un double de la carte : l'original est dessiné par profile/friends/card.js, avec les mêmes classes.
  function classic(d) {
    const row = (f) => {
      const cross = action("i42-friend-remove", "×", () => I42.friendList.remove(f.login), `Remove ${f.login} from your friends`);
      const photo = h("span", "i42-friend-photo", f.login.slice(0, 2));
      if (f.photo) { const picture = new Image(); Object.assign(picture, { alt: "", src: f.photo, onerror: () => picture.remove() }); photo.append(picture); }
      const status = h("span", "i42-friend-state", f.online ? [seatLink(f, ""), ` ${f.since}`] : f.text);
      return h("li", f.online ? "online" : "", [photo, h("div", "", [link(`/users/${encodeURIComponent(f.login)}`, "i42-friend-name", f.login), status]), ...(guest() ? [] : [cross])]);
    };
    return [h("div", "i42-friends-head", [h("strong", "", "Friends"), h("span", "", d.length ? online(d) : "")]), d.length ? h("ul", "", d.map(row)) : noFriends()];
  }

  // Un bouton flottant qui déplie la liste. open : les cartes restées ouvertes quand leur vue est refaite.
  const open = new Set();
  function corner(d, o, id) {
    const list = h("div", "v-dock-list", d.length ? d.map((f) => friendLink(f, "v-friend", [
      image(f.photo, "", f.login),
      h("strong", "", f.login),
      h("span", "v-right", f.online ? `${f.host} ${f.since}` : f.text),
    ])) : [noFriends()]);
    list.hidden = !open.has(id);
    const first = d.filter((f) => f.online).slice(0, 5).map((f) => image(f.photo, "", f.login));
    const button = action("v-dock", [...first, h("span", "", online(d))], () => {
      if (!open.delete(id)) open.add(id);
      list.hidden = !open.has(id);
      button.setAttribute("aria-expanded", String(open.has(id)));
    });
    button.setAttribute("aria-expanded", String(open.has(id)));
    return [list, button];
  }

  const SAMPLE = [["mleroy", "k2r3p10", "3 h 14"], ["tnguyen", "k1r1p2", "12 min"], ["sbenali", "", ""], ["jdupont", "", ""]];
  const sample = () => SAMPLE.map(([login, host, since], i) => (
    { login, photo: "", online: Boolean(host), host, since, text: `Offline for ${i} h` }
  ));

  I42.CARDS.friends = {
    name: "Friends", pages: BOTH, min: [4, 9], own: true, ours: true, setting: "friendsCard",
    twice: true, hint: "One more list of your friends", // peut être mise plusieurs fois
    fields: [{
      key: "side", label: "Corner", type: "choice", options: [["", "Right"], ["left", "Left"]],
      when: (o, style) => style === "corner",
    }],
    find: () => $(".i42-friends"),
    sample,
    read: () => (guest() ? I42.friendList?.theirs(guest().friends) : I42.friends?.()) ?? null,
    styles: {
      classic: { name: "List", draw: classic },
      faces: { name: "Faces", draw: faces },
      seats: { name: "Seats", draw: seats },
      rows: { name: "Compact", draw: rows },
      corner: { name: "In the corner", floats: true, draw: corner },
    },
  };
})();
