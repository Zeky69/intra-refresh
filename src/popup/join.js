// L'invitation à se connecter, en haut de la fenêtre. Elle insiste, sans rien bloquer.
import { DATA, FIREFOX } from "../background/consent.js";
import { joinState } from "../shared/join.js";
import { ask } from "./ask.js";
import { $, make } from "./dom.js";
import { T } from "./language.js";

const { local } = chrome.storage;
let state = localStorage.getItem("join") ?? ""; // la dernière connue : rien ne bouge à l'ouverture
let crowded = Boolean(localStorage.getItem("crowded"));

$("join-points").append(...T.joinPoints.map((textContent) => make("li", { textContent })));

function draw() {
  $("join").hidden = !state;
  const big = state === "big" && !crowded;
  $("join").classList.toggle("big", big);
  document.body.classList.toggle("tight", Boolean(state) && (big || crowded));
  $("join-title").textContent = big ? T.joinTitle : T.joinSmall;
  $("out-ask").hidden = big; // le même bouton est déjà juste au-dessus
}
async function read() {
  const { account, joinLater } = await local.get({ account: null, joinLater: 0 });
  state = joinState(account, joinLater);
  localStorage.setItem("join", state);
  draw();
}

// Un encart de mise à jour prend déjà de la place : l'invitation tient alors sur une ligne.
export function makeRoom(yes) {
  crowded = yes;
  localStorage.setItem("crowded", yes ? "1" : "");
  draw();
}

// status : où écrire si ça n'a pas marché.
export async function signIn(status) {
  try {
    if (FIREFOX) {
      // La demande doit partir directement du clic, avant toute attente.
      const asked = chrome.permissions.request({ data_collection: DATA });
      local.set({ wantSignin: Date.now() });
      if (!await asked) { status.textContent = T.refused; return; }
      await ask({ i42: "consented" });
    } else await ask({ i42: "signin" });
    window.close();
  } catch { status.textContent = T.retry; }
}

$("join-go").addEventListener("click", () => signIn($("join-status")));
$("join-later").addEventListener("click", () => local.set({ joinLater: Date.now() }));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.account || changes.joinLater)) read();
});
draw();
read();
