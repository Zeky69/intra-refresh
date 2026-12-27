// Mises à jour : version installée, encart de nouvelle version, bouton « Vérifier ».
import { FIREFOX } from "../background/consent.js";
import { newer } from "../background/version.js";
import { ask } from "./ask.js";
import { $ } from "./dom.js";
import { makeRoom } from "./join.js";
import { T } from "./language.js";
import { canMove } from "./move.js";

const MANIFEST = chrome.runtime.getManifest();
const VERSION = MANIFEST.version;
const MANAGED_UPDATE = FIREFOX || Boolean(MANIFEST.update_url);
let latestUpdate = null;
$("version").textContent = `v${VERSION}`;
$("check-update").hidden = FIREFOX; // Firefox met à jour lui-même

function drawUpdate(update) {
  latestUpdate = update;
  // Un seul encart à la fois : le Store d'abord, il règle aussi les prochaines mises à jour.
  const move = canMove(update);
  $("move-card").hidden = !move;
  const show = !move && !MANAGED_UPDATE && Boolean(update?.version && newer(update.version, VERSION) && update.dismissed !== update.version);
  $("update").hidden = !show;
  makeRoom(move || show);
  if (!show) return;
  $("update-title").textContent = T.update(update.version);
  const summary = (update.notes ?? "")
    .replace(/^#+\s*/gm, "").replace(/^[-*]\s+/gm, "• ").replace(/\s+/g, " ").trim();
  $("update-notes").textContent = summary;
  $("update-notes").hidden = !summary;
  $("update-notes-btn").hidden = !update.url;
}

chrome.storage.local.get({ update: null }, ({ update }) => drawUpdate(update));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.update) drawUpdate(changes.update.newValue);
});

$("update-get").addEventListener("click", () => {
  const url = latestUpdate?.download || latestUpdate?.url;
  if (url) chrome.tabs.create({ url });
});
$("update-notes-btn").addEventListener("click", () => {
  if (latestUpdate?.url) chrome.tabs.create({ url: latestUpdate.url });
});
$("update-dismiss").addEventListener("click", () => {
  if (!latestUpdate?.version) return;
  $("update").hidden = true;
  makeRoom(false);
  ask({ i42: "dismissUpdate", version: latestUpdate.version }).catch(() => {});
});

let checkReset = 0;
$("check-update").addEventListener("click", async () => {
  const btn = $("check-update");
  clearTimeout(checkReset);
  btn.disabled = true;
  btn.textContent = T.checking;
  try {
    const result = await ask({ i42: "checkUpdate", force: true });
    if (result?.managed) {
      const words = { update_available: T.updating(result.version), throttled: T.already };
      btn.textContent = words[result.status] ?? T.latest;
    } else {
      drawUpdate(result);
      btn.textContent = result?.version && newer(result.version, VERSION) ? T.available(result.version) : T.latest;
    }
  } catch (error) {
    btn.textContent = { unconfigured: T.unconfigured, "no-release": T.norelease }[error.message] ?? T.unreachable;
  } finally {
    btn.disabled = false;
    checkReset = setTimeout(() => { btn.textContent = T.check; }, 3500);
  }
});
