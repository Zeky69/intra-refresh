// Carte « Friends » : les autres styles de la liste d'amis. Les données viennent de profile/friends/.
(() => {
  const I42 = globalThis.I42;
  const { $, h, link, action, image, head, empty, HOME } = I42.kit;

  function friendLink(f, className, content) {
    const node = link(`/users/${encodeURIComponent(f.login)}`, className, content);
    if (f.online) node.classList.add("online");
    return node;
  }
  function seatLink(f) {
    const node = link(`https://meta.intra.42.fr/clusters#${encodeURIComponent(f.host)}`, "v-seat", f.host);
    node.title = "Show on the map";
    return node;
  }
  const noFriends = () => empty("Open someone's profile and click “Add friend” to see them here.");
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

  // Un bouton flottant qui déplie la liste. I42.dockOpen : resté ouvert quand la vue est refaite.
  function corner(d) {
    const list = h("div", "v-dock-list", d.length ? d.map((f) => friendLink(f, "v-friend", [
      image(f.photo, "", f.login),
      h("strong", "", f.login),
      h("span", "v-right", f.online ? `${f.host} ${f.since}` : f.text),
    ])) : [noFriends()]);
    list.hidden = !I42.dockOpen;
    const first = d.filter((f) => f.online).slice(0, 5).map((f) => image(f.photo, "", f.login));
    const button = action("v-dock", [...first, h("span", "", online(d))], () => {
      I42.dockOpen = !I42.dockOpen;
      list.hidden = !I42.dockOpen;
      button.setAttribute("aria-expanded", String(I42.dockOpen));
    });
    button.setAttribute("aria-expanded", String(Boolean(I42.dockOpen)));
    return [list, button];
  }

  const SAMPLE = [["mleroy", "k2r3p10", "3 h 14"], ["tnguyen", "k1r1p2", "12 min"], ["sbenali", "", ""], ["jdupont", "", ""]];
  const sample = () => SAMPLE.map(([login, host, since], i) => (
    { login, photo: "", online: Boolean(host), host, since, text: `Offline for ${i} h` }
  ));

  I42.CARDS.friends = {
    name: "Friends", pages: HOME, min: [4, 9], own: true, ours: true, setting: "friendsCard",
    fields: [{
      key: "side", label: "Corner", type: "choice", options: [["", "Right"], ["left", "Left"]],
      when: (o, style) => style === "corner",
    }],
    find: () => $(".i42-friends"),
    sample,
    read: () => I42.friends?.() ?? null,
    styles: {
      classic: { name: "List" },
      faces: { name: "Faces", draw: faces },
      seats: { name: "Seats", draw: seats },
      rows: { name: "Compact", draw: rows },
      corner: { name: "In the corner", floats: true, draw: corner },
    },
  };
})();
