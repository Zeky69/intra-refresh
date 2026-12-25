// Amis : le bouton « Add friend » sur le profil des autres.
(() => {
  const I42 = globalThis.I42;
  const { $, button } = I42.dom;
  const F = I42.friendList;
  const { state } = F;
  const me = () => $(".main-navbar-user-nav .dropdown > a > span")?.textContent.trim() ?? "";

  async function toggle(node, login) {
    if (state.friends.includes(login)) return F.remove(login);
    node.disabled = true;
    const added = await F.add(login);
    node.disabled = false;
    if (!added) node.textContent = "Try again";
  }

  function drawButton() {
    const login = location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1];
    const actions = $(".profile-banner .button-actions");
    if (!login || !actions || !state.friends || !me() || login === me()) return;
    let node = $(".i42-befriend", actions);
    if (!node) {
      node = button("i42-befriend", "", () => toggle(node, login));
      actions.prepend(node);
    }
    const text = state.friends.includes(login) ? "Remove friend" : "Add friend";
    if (node.dataset.state !== text) node.textContent = node.dataset.state = text;
  }

  Object.assign(F, { drawButton });
})();
