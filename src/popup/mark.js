// La marque à côté du login : l'encart qui en informe les comptes d'avant. Elle s'affiche une fois l'encart vraiment vu, pas avant.
import { ask } from "./ask.js";
import { $ } from "./dom.js";

const SEEN = 1000; // ms à l'écran
let read = false; // « Compris » : l'encart ne revient pas dans cette fenêtre
let timer = 0;

// account.mark : true, false (pas encore informé), ou rien si le serveur ne la connaît pas.
function draw(account) {
  const known = Boolean(account?.token && !account.pending && account.mark !== undefined);
  $("mark-text").hidden = !known;
  if (known && account.mark === false && !read) $("mark-card").hidden = false; // une fois montré, il reste jusqu'à « Compris »
  if (!known) $("mark-card").hidden = true;
}
const tell = () => ask({ i42: "mark" }).catch(() => {}); // sans réponse, l'encart reviendra à la prochaine ouverture

// Un autre encart peut le cacher (popup.css) : seul ce qui est à l'écran compte.
new IntersectionObserver(([{ isIntersecting }]) => {
  clearTimeout(timer);
  if (isIntersecting) timer = setTimeout(tell, SEEN);
}).observe($("mark-card"));
$("mark-ok").addEventListener("click", () => {
  clearTimeout(timer);
  read = true;
  $("mark-card").hidden = true;
  tell();
});
chrome.storage.onChanged.addListener((changes, area) => { if (area === "local" && changes.account) draw(changes.account.newValue); });
chrome.storage.local.get({ account: null }, ({ account }) => draw(account));
