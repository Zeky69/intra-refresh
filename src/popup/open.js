// Tout ce qui est posé sur un profil partagé est public. Les comptes d'avant avaient lu que leurs notes, tâches et amis ne seraient jamais partagés :
// tant qu'ils n'ont pas dit oui, ici ou dans « Customize » (board/panel-card.js), ces cartes restent pour eux.
import { current } from "../background/store.js";
import "../shared/clean.js";
import { ask } from "./ask.js";
import { $ } from "./dom.js";

const { PERSONAL } = globalThis.I42_CLEAN;
const { local } = chrome.storage;

// account.open : true, false (pas encore dit oui), ou rien si le serveur ne le connaît pas.
async function draw() {
  const { account, openLater } = await local.get({ account: null, openLater: false });
  const board = (await current())["board-profile"];
  const personal = Array.isArray(board) && board.some(({ id }) => PERSONAL.includes(String(id).split("-")[0]));
  $("open-card").hidden = !(account?.token && !account.pending && account.public && account.open === false && personal && !openLater);
}
$("open-ok").addEventListener("click", async ({ target }) => {
  target.disabled = true;
  await ask({ i42: "open" }).catch(() => {}); // sans réponse, l'encart reste
  target.disabled = false;
  draw();
});
$("open-later").addEventListener("click", async () => { await local.set({ openLater: true }); draw(); });
chrome.storage.onChanged.addListener((changes) => { if (changes.account || changes["board-profile"]) draw(); });
draw();
