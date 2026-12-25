// « Signaler un problème » : montre ce qui sera écrit, puis ouvre GitHub. Rien ne part sans le bouton « Continuer ».
import "../shared/config.js";
import { $, make } from "./dom.js";
import { T, lang } from "./language.js";
import { pageNow } from "./plain.js";
import { browserOf, reportOf, reportUrl } from "./report-text.js";
import { lookNow } from "./settings.js";

const { scrub } = globalThis.I42.errors;
const { NAMES } = globalThis.I42_LANGS;
let report = null;

async function logins() {
  const near = await chrome.storage.local.get({ account: null, friendInfos: {} });
  const { friends } = await chrome.storage.sync.get({ friends: [] });
  return [near.account?.login, ...(Array.isArray(friends) ? friends : []), ...Object.keys(near.friendInfos ?? {})];
}

async function prepare() {
  const [{ errors }, page, names] = await Promise.all([chrome.storage.local.get({ errors: [] }), pageNow(), logins()]);
  report = reportOf({
    version: chrome.runtime.getManifest().version, browser: browserOf(navigator.userAgent), language: NAMES[lang],
    look: T.looks[lookNow()], page, errors,
  }, T, (text) => scrub(text, names));
  const part = (text) => make("span", { textContent: text });
  $("report-sent").replaceChildren(
    make("strong", { textContent: report.title }), part(report.infos), part(`${T.facts[5]}${T.colon.trimEnd()}\n${report.errors}`),
  );
}

$("report").addEventListener("toggle", () => { if ($("report").open) prepare(); });
$("report-go").addEventListener("click", async () => {
  if (!report) return;
  await chrome.tabs.create({ url: reportUrl(globalThis.I42_REPO, report) });
  window.close();
});
