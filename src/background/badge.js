// La pastille sur l'icône de l'extension : une mise à jour à installer d'abord, sinon « 1 » tant que la personne n'est pas connectée, ou que la fenêtre a quelque chose à lui dire.
import "../shared/langs/index.js";
import { joinState } from "../shared/join.js";
import { newer } from "./version.js";

const { sync, local } = chrome.storage;
export const MARK = "✕"; // posée par le guide du passage au Store (popup/move.js) : on n'y touche pas

export async function paintBadge() {
  if (await chrome.action.getBadgeText({}) === MARK) return;
  const [{ update, account, joinLater }, { lang }] = await Promise.all([local.get({ update: null, account: null, joinLater: 0 }), sync.get({ lang: "" })]);
  const { TEXTS, pick } = globalThis.I42_LANGS;
  const words = TEXTS[pick(lang, chrome.i18n.getUILanguage())];
  const available = Boolean(update?.version && newer(update.version, chrome.runtime.getManifest().version) && update.dismissed !== update.version);
  const join = joinState(account, joinLater) === "big" || Boolean(account?.expired);
  const mark = Boolean(account?.token && !account.pending && account.mark === false); // popup/mark.js
  await chrome.action.setBadgeText({ text: available ? words.badge : join || mark ? "1" : "" });
  await chrome.action.setBadgeBackgroundColor({ color: available ? "#007a80" : "#d6303f" });
  await chrome.action.setBadgeTextColor?.({ color: "#ffffff" });
  await chrome.action.setTitle({ title: ["42 Intra Refresh", available ? words.update(update.version) : join ? words.signin : mark ? words.markTitle : ""].filter(Boolean).join(" — ") });
}
