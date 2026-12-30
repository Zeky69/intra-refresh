// Fond de l'extension, seul endroit qui parle au serveur : les déclencheurs et la table des messages.
// Tous les écouteurs sont posés ici, tout de suite : un service worker réveillé par un événement perd ceux posés plus tard.
import "../core/errors.js"; // en premier : il note aussi les erreurs des fichiers suivants
import { consented, erase, finish, refused, settle, signIn, signOut, signOutAll } from "./account.js";
import { paintBadge } from "./badge.js";
import { FIREFOX } from "./consent.js";
import { iconOf, pictureOf } from "./pictures.js";
import { informed, opened, profileOf, share } from "./profiles.js";
import { BOARDS, KEYS, NEAR, accountOf, inLine } from "./store.js";
import { readStyle, restore, styleBack, wearStyle } from "./style.js";
import { syncNow } from "./sync.js";
import { UPDATE_ALARM, checkUpdate, dismissUpdate, ensureUpdateAlarm, storeLater } from "./updates.js";

// ---------- Mises à jour ----------
const lookForUpdate = () => { checkUpdate(false).catch(() => {}); };
const wake = () => { ensureUpdateAlarm(); lookForUpdate(); };
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.storage.local.set({ tour: { shown: 0, step: 0 } }); // le tuto de l'accueil (tour/start.js), jamais après une mise à jour
  wake();
});
chrome.runtime.onStartup.addListener(wake);
chrome.alarms?.onAlarm.addListener((alarm) => { if (alarm.name === UPDATE_ALARM) lookForUpdate(); });

// ---------- Pastille de l'icône ----------
const badge = () => { paintBadge().catch(() => {}); };
badge(); // à chaque réveil : l'invitation à se connecter revient d'elle-même après sa pause
chrome.storage.onChanged.addListener((changes) => {
  if (changes.account || changes.joinLater || changes.lang) badge();
});

// ---------- Accord donné ou retiré (Firefox) ----------
if (FIREFOX) {
  chrome.permissions.onAdded.addListener(({ data_collection: data }) => { if (data?.length) inLine(consented); });
  chrome.permissions.onRemoved.addListener(({ data_collection: data }) => { if (data?.length) inLine(refused); });
}

// ---------- Réglages changés ----------
let timer = 0;
chrome.storage.onChanged.addListener((changes, area) => {
  const keys = Object.keys(changes);
  const ours = (key) => (area === "sync" ? KEYS.includes(key) : NEAR.includes(key) || BOARDS.includes(key));
  if (!keys.some(ours)) return;
  clearTimeout(timer);
  timer = setTimeout(() => inLine(syncNow), 1200);
});

// ---------- Messages ----------
async function hello() {
  wake();
  const account = await accountOf();
  if (account?.token && Date.now() - (account.at ?? 0) > 20000) await inLine(syncNow);
  return true;
}

const TASKS = {
  profile: ({ login }) => profileOf(String(login).toLowerCase()), // ne touche pas au compte : pas besoin d'attendre son tour
  picture: ({ login, id }) => pictureOf(String(login).toLowerCase(), String(id)),
  icon: ({ login, origin }) => iconOf(String(login).toLowerCase(), String(origin)),
  hello,
  checkUpdate: ({ force } = {}) => checkUpdate(Boolean(force)),
  dismissUpdate: ({ version } = {}) => dismissUpdate(version),
  storeLater,
  badge: paintBadge,
  now: () => inLine(syncNow),
  signin: signIn,
  consented: () => inLine(consented),
  finish: ({ code }) => inLine(() => finish(code)),
  settle: ({ choice }) => inLine(() => settle(choice)),
  share: ({ on }) => inLine(() => share(on)),
  mark: () => inLine(informed),
  open: () => inLine(opened),
  signout: () => inLine(signOut),
  signoutAll: () => inLine(signOutAll),
  erase: () => inLine(erase),
  readStyle,
  wearStyle: (wanted) => inLine(() => wearStyle(wanted)),
  styleBack: () => inLine(styleBack),
  restore: (file) => inLine(() => restore(file)),
};

const KNOWN_ERRORS = new Set(["expired", "unconfigured", "no-release", "broken", "newer", "full"]);
const reason = (error) => (error.status || KNOWN_ERRORS.has(error.message) ? error.message : "offline");
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const task = Object.hasOwn(TASKS, message?.i42 ?? "") && TASKS[message.i42];
  if (!task || sender.id !== chrome.runtime.id) return false;
  Promise.resolve(task(message)).then((value) => reply({ value: value ?? null }), (error) => reply({ error: reason(error) }));
  return true;
});
