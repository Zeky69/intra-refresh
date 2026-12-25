// Fichiers : « Tout sauvegarder », et l'onglet qui en ouvre un.
import "../shared/clean.js";
import "../shared/stylecode.js";
import "../shared/backup.js";
import { current } from "../background/store.js";
import { $ } from "./dom.js";

const { backupFile } = globalThis.I42_FILES;

// Un simple lien vers le contenu : pas besoin de la permission « downloads ».
function saveFile(name, content) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 6e4);
}

// Tout ce qui est enregistré ici. « palette » et le contenu des images ne passent pas par les réglages synchronisés, mais en font partie.
export const everything = async () => ({
  ...(await current()), ...(await chrome.storage.sync.get("palette")), ...(await chrome.storage.local.get("pictureFiles")),
});

export async function saveEverything() {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
  saveFile(`intra-refresh-${day}.json`, backupFile(await everything(), chrome.runtime.getManifest().version));
}

$("backup-all").addEventListener("click", saveEverything);
// Dans Firefox, choisir un fichier ferme la fenêtre de l'extension : on passe toujours par un onglet.
for (const button of document.querySelectorAll(".open-file")) button.addEventListener("click", async () => {
  await chrome.tabs.create({ url: chrome.runtime.getURL("src/popup/popup.html?importer") });
  window.close();
});
