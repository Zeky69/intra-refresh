// Onglet Compte : partage du style, déconnexion.
import { ask } from "./ask.js";
import { $ } from "./dom.js";
import { signIn } from "./join.js";
import { T } from "./language.js";
import { openTab } from "./tabs.js";

function ago(at) {
  const minutes = Math.floor((Date.now() - at) / 6e4);
  return !at ? T.syncing : minutes < 1 ? T.synced : minutes < 60 ? T.minutes(minutes) : T.hours(Math.floor(minutes / 60));
}
function drawAccount(account) {
  const signed = Boolean(account?.token);
  $("in").hidden = !signed;
  $("out").hidden = signed;
  $("leave").hidden = !signed;
  $("tab-account").classList.toggle("wait", !signed || Boolean(account.pending));
  if (account?.expired) $("out-text").textContent = T.expired;
  $("who").textContent = signed ? account.login : "";
  if (!signed) return;
  $("when").textContent = account.pending ? T.choice : account.error ? T.offline : ago(account.at);
  $("share").checked = Boolean(account.public);
  $("share").disabled = Boolean(account.pending);
}
const readAccount = () => chrome.storage.local.get({ account: null }, ({ account }) => drawAccount(account));

// Un choix t'attend (deux versions de ta page, connexion expirée) : la fenêtre s'ouvre sur cet onglet.
chrome.storage.local.get({ account: null }, ({ account }) => {
  if (account?.pending || account?.expired) openTab("account");
  drawAccount(account);
});
ask({ i42: "hello" }).catch(() => {});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.account) drawAccount(changes.account.newValue);
});

$("signin").addEventListener("click", () => signIn($("out-text")));
$("share").addEventListener("change", async ({ target }) => {
  target.disabled = true;
  try { await ask({ i42: "share", on: target.checked }); } catch { $("when").textContent = T.offline; }
  readAccount();
});
$("signout").addEventListener("click", () => ask({ i42: "signout" }).catch(() => {}));

$("signout-all").addEventListener("click", () => ask({ i42: "signoutAll" }).catch(() => { $("when").textContent = T.offline; }));

// Deux clics : la suppression est définitive.
let sure = 0;
$("erase").addEventListener("click", async () => {
  if (Date.now() - sure > 5000) {
    sure = Date.now();
    $("erase").textContent = T.sure;
    setTimeout(() => { $("erase").textContent = T.erase; }, 5000);
    return;
  }
  sure = 0;
  try { await ask({ i42: "erase" }); } catch { $("when").textContent = T.offline; }
});
