// Passer du .zip à la version du Chrome Web Store : l'encart de la fenêtre, et le guide dans son onglet (popup.html?store).
// Connecté : tout est déjà sur le compte, il n'y a rien à sauvegarder. Sans compte, les réglages ne sont que dans ce navigateur :
// le bouton qui retire cette version attend qu'ils soient gardés, sur un compte ou dans un fichier.
import "../shared/config.js";
import { MARK } from "../background/badge.js"; // sur l'icône de cette version pendant le guide : les deux se ressemblent
import { FIREFOX } from "../background/consent.js";
import { newer } from "../background/version.js";
import { ask } from "./ask.js";
import { $, make } from "./dom.js";
import { saveEverything } from "./files.js";
import { T } from "./language.js";

const { version: VERSION, update_url: MANAGED } = chrome.runtime.getManifest();
const STORE = `https://chromewebstore.google.com/detail/intra-refresh/${globalThis.I42_STORE}`;

// Jamais vers une version plus ancienne que celle-ci : elle ne saurait pas relire tous les réglages.
export const canMove = (update) => !FIREFOX && !MANAGED && Boolean(update?.store) && !newer(VERSION, update.store) && update.storeLater !== update.store;

$("move-go").addEventListener("click", async () => {
  await chrome.tabs.create({ url: chrome.runtime.getURL("src/popup/popup.html?store") });
  window.close();
});
$("move-later").addEventListener("click", () => ask({ i42: "storeLater" }).catch(() => {}));

// ---------- Le guide ----------
function step(title) {
  const node = make("li");
  const text = make("p");
  node.append(make("h2", { textContent: title }), text);
  $("move-steps").append(node);
  return { node, text };
}
function button(text, onClick, main = true) {
  const node = make("button", { type: "button", textContent: text, className: main ? "main" : "" });
  node.addEventListener("click", onClick);
  return node;
}

// at : la première synchronisation est finie, le compte a donc tout.
const signedIn = (account) => Boolean(account?.token && account.at && !account.pending && !account.error);

function draw(account) {
  const { move } = T;
  const safe = signedIn(account);
  $("move-steps").replaceChildren();
  $("move-status").textContent = safe ? move.onAccount(account.login) : "";
  const keep = safe ? null : step(move.keep);
  const [install, back, remove] = [move.install, move.back, move.remove].map(step);
  install.text.textContent = move.installText;
  install.node.append(button(move.installGo, () => chrome.tabs.create({ url: STORE })));
  back.text.textContent = safe ? move.backAccount(MARK) : move.backFile([T.tabSettings, T.backup, T.openFile].join(" › "), MARK);
  const removal = button(move.removeGo, () => chrome.management.uninstallSelf({ showConfirmDialog: true }).catch(() => {})); // refusé dans la fenêtre de Chrome : rien ne change
  const allow = (yes) => {
    removal.disabled = !yes;
    remove.text.textContent = yes ? move.removeText : move.first;
  };
  remove.node.append(removal);
  allow(safe);
  if (!keep) return;
  keep.text.textContent = move.keepText;
  keep.node.append(
    button(T.signin, () => ask({ i42: "signin" }).catch(() => { keep.text.textContent = T.retry; })),
    button(T.backupAll, async () => {
      await saveEverything();
      keep.node.classList.add("done");
      keep.text.textContent = move.saved;
      allow(true);
    }, false),
  );
}

export async function buildMove() {
  if (location.search !== "?store" || FIREFOX || MANAGED) return;
  document.body.classList.add("importing");
  document.title = `${T.moveTitle} · 42 Intra Refresh`;
  $("move").hidden = false;
  chrome.action.setBadgeText({ text: MARK });
  addEventListener("pagehide", () => {
    chrome.action.setBadgeText({ text: "" });
    ask({ i42: "badge" }).catch(() => {});
  });
  // Les derniers changements partent maintenant. Si le serveur ne répond pas, on fait comme sans compte.
  $("move-status").textContent = T.syncing;
  let account = await ask({ i42: "now" }).catch(() => null);
  draw(account);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !changes.account) return;
    const before = signedIn(account);
    account = changes.account.newValue;
    if (signedIn(account) && !before) draw(account); // connecté depuis le guide
  });
}
