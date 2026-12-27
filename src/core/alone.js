// Une seule copie de l'extension par page. Avec deux copies installées (celle du .zip et celle du Chrome Web Store), chacune posait
// tout de son côté : deux Holy Graph, des réglages qui se contredisent. La première arrivée signe la page, l'autre s'arrête ici.
// Premier script de chaque page : les suivants commencent tous par lire I42. Le leur refuser les arrête avant qu'ils ne fassent quoi que ce soit.
(() => {
  const root = document.documentElement;
  const me = globalThis.chrome?.runtime?.id;
  if (!me || !root) return;
  const owner = root.dataset.i42Copy;
  // Une copie plus ancienne que ce fichier ne signe pas, mais elle pose sa classe tout de suite.
  if (owner === me || (!owner && !root.classList.contains("i42"))) { root.dataset.i42Copy = me; return; }
  const asleep = new Error("Intra Refresh: another copy is already running on this page");
  Object.defineProperty(globalThis, "I42", { get() { throw asleep; }, set() { throw asleep; } });
  addEventListener("error", (event) => { if (event.error === asleep) event.preventDefault(); });
})();
