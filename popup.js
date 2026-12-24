// Mêmes valeurs par défaut que dans content.js.
const DEFAULTS = { on: true, theme: "dark", accent: "auto", radius: 14, density: "1", track: true, calendar: true, skills: true, look: "", shade: "", tunes: {}, friendsCard: true, seeOthers: true };
const LOOKS = globalThis.I42_LOOKS;
const TUNES = globalThis.I42_TUNES;
const systemLight = matchMedia("(prefers-color-scheme: light)");
const CHECKS = ["on", "track", "calendar", "skills", "friendsCard", "seeOthers"];
const RADIOS = ["theme", "density"];
const $ = (id) => document.getElementById(id);

// ---------- Langue ----------
// Ton choix est synchronisé par le navigateur. Une copie locale évite d'afficher d'abord une autre langue.
const { NAMES, TEXTS, pick } = globalThis.I42_LANGS;
let chosen = localStorage.getItem("lang") ?? "";
const lang = pick(chosen, chrome.i18n.getUILanguage());
const T = TEXTS[lang];
document.documentElement.lang = lang;
for (const node of document.querySelectorAll("[data-t]")) node.textContent = T[node.dataset.t];
for (const node of document.querySelectorAll("[data-t-label]")) node.ariaLabel = T[node.dataset.tLabel];
$("lang").append(new Option(T.auto, ""), ...Object.entries(NAMES).map(([code, name]) => new Option(name, code)));
$("lang").value = chosen;
function speak(next) {
  if (next === chosen) return;
  chosen = next;
  localStorage.setItem("lang", next);
  if (pick(next, chrome.i18n.getUILanguage()) === lang) $("lang").value = next; else location.reload();
}
$("lang").addEventListener("change", async ({ target }) => { await chrome.storage.sync.set({ lang: target.value }); speak(target.value); });
chrome.storage.sync.get({ lang: "" }, (saved) => speak(TEXTS[saved.lang] ? saved.lang : ""));

const ACCENTS = ["auto", "#d4d4d8", "#3b82e0", "#e0574f", "#e08a2e", "#3fa65a", "#d1579b"].map((value, i) => [value, T.accents[i]]);
const FIREFOX = Boolean(chrome.runtime.getManifest().browser_specific_settings);
// Firefox demande l'accord avant tout envoi (voir « Accord » dans background.js).
const DATA = ["personallyIdentifyingInfo", "authenticationInfo", "browsingActivity"];
let seeing = !FIREFOX; // accord donné pour voir le style des autres
const readConsent = async () => { if (FIREFOX) { seeing = ((await chrome.permissions.getAll()).data_collection ?? []).includes("browsingActivity"); draw(); } };
let state = { ...DEFAULTS };
let coalition = "";

function draw() {
  for (const id of CHECKS) $(id).checked = state[id];
  $("seeOthers").checked = state.seeOthers && seeing;
  for (const name of [...RADIOS, "accent"]) {
    for (const radio of document.querySelectorAll(`[name=${name}]`)) radio.checked = radio.value === state[name];
  }
  // Un style du site a ses propres arrondis, et seulement une version sombre et une claire.
  const look = LOOKS[state.look] ? state.look : "";
  const shade = look ? state.shade || LOOKS[look].shade : "";
  $("look-name").textContent = T.looks[look];
  $("shades").hidden = !look;
  $("themes").hidden = Boolean(look);
  const tune = tuneNow();
  $("tune-name").textContent = Object.keys(tune).length ? T.tuned : "";
  for (const { key } of TUNES) $(`tune-${key}`).value = tune[key] ?? "";
  $("tints").hidden = Boolean(LOOKS[look].seeded);
  $("tint").value = tune.tint ?? 0;
  $("tint-value").textContent = ((tune.tint ?? 0) / 100).toLocaleString(lang, { style: "percent" });
  $("hue-row").hidden = !tune.tint;
  $("hue").value = tune.hue ?? (/^#[\da-f]{6}$/i.test(state.accent) ? state.accent : "#00babc");
  $("untune").disabled = !Object.keys(tune).length;
  for (const radio of document.querySelectorAll("[name=shade]")) radio.checked = radio.value === shade;
  for (const button of document.querySelectorAll("#looks button")) {
    const { look: key } = button.dataset;
    button.setAttribute("aria-pressed", String(key === look));
    button.firstChild.classList.toggle("i42-light", (key === look ? (shade === "system" ? (systemLight.matches ? "light" : "dark") : shade) : LOOKS[key].shade) === "light");
  }
  const preset = ACCENTS.find(([value]) => value === state.accent);
  $("accent-name").textContent = preset ? preset[1] : T.custom;
  $("custom").classList.toggle("on", !preset);
  $("custom").style.setProperty("--c", preset ? "transparent" : state.accent);
  $("radius").value = look ? tune.r ?? 14 : state.radius;
  $("radius-value").textContent = look && tune.r === undefined ? T.own : `${look ? tune.r : state.radius} px`;
  const root = document.documentElement.style;
  root.colorScheme = { dark: "dark", gray: "dark", light: "light" }[shade || state.theme] ?? "light dark";
  root.setProperty("--radius", `${state.radius}px`);
  root.setProperty("--i-seed", state.accent === "auto" ? coalition || "#00babc" : state.accent);
  root.setProperty("--seed", state.accent === "auto" ? coalition || "#00babc" : state.accent);
}

// Chaque style garde ses réglages, rangés sous son nom (« base » pour celui d'origine).
const slot = () => (LOOKS[state.look] && state.look) || "base";
const tuneNow = () => state.tunes?.[slot()] ?? {};
function tuned(change) {
  const next = { ...tuneNow(), ...change };
  for (const key in next) if (next[key] === "" || next[key] === undefined || (key === "tint" && !next[key])) delete next[key];
  const tunes = { ...state.tunes, [slot()]: next };
  if (!Object.keys(next).length) delete tunes[slot()];
  return { tunes };
}
const rounded = (value) => (state.look && LOOKS[state.look] ? tuned({ r: value }) : { radius: value });

function save(change) {
  Object.assign(state, change);
  draw();
  chrome.storage.sync.set(change);
}

function dot(tag, title, input) {
  const label = Object.assign(document.createElement("label"), { title });
  input.ariaLabel = title;
  label.append(input, Object.assign(document.createElement("span"), { textContent: tag }));
  $("accents").append(label);
  return label;
}

chrome.storage.sync.get(DEFAULTS, (saved) => {
  chrome.storage.local.get({ coalition: "" }, (local) => {
    state = saved;
    coalition = local.coalition;
    for (const [value, title] of ACCENTS) {
      const input = Object.assign(document.createElement("input"), { type: "radio", name: "accent", value });
      dot("", title, input).style.setProperty("--c", value === "auto" ? coalition || "#00babc" : value);
      input.addEventListener("change", () => save({ accent: value }));
    }
    const picker = Object.assign(document.createElement("input"), { type: "color", value: /^#[\da-f]{6}$/i.test(state.accent) ? state.accent : "#7c9cf0" });
    Object.assign(dot("+", T.pick, picker), { id: "custom", className: "custom" });
    // « change » et non « input » : le stockage synchronisé limite le nombre d'écritures.
    picker.addEventListener("change", () => save({ accent: picker.value }));
    for (const key of Object.keys(LOOKS)) {
      const button = Object.assign(document.createElement("button"), { type: "button" });
      button.dataset.look = key;
      button.append(globalThis.I42_MINI(key, LOOKS[key].shade === "light"), T.looks[key]);
      button.addEventListener("click", () => save({ look: key, shade: state.shade === "system" ? "system" : "" }));
      $("looks").append(button);
    }
    for (const radio of document.querySelectorAll("[name=shade]")) radio.addEventListener("change", () => save({ shade: radio.value === LOOKS[state.look].shade ? "" : radio.value }));
    for (const { key, options } of TUNES) {
      const select = Object.assign(document.createElement("select"), { id: `tune-${key}` });
      select.append(...options.map(([value], i) => new Option(T.tunes[key][i + 1], value)));
      select.addEventListener("change", () => save(tuned({ [key]: select.value })));
      const label = document.createElement("label");
      label.append(T.tunes[key][0], select);
      $("tunes").append(label);
    }
    for (const id of CHECKS) $(id).addEventListener("change", async (e) => {
      const { checked } = e.target;
      if (id === "seeOthers" && checked && !seeing) {
        seeing = await chrome.permissions.request({ data_collection: ["browsingActivity"] }).catch(() => false);
        if (!seeing) return draw();
      }
      save({ [id]: checked });
    });
    readConsent();
    for (const name of RADIOS) for (const radio of document.querySelectorAll(`[name=${name}]`)) radio.addEventListener("change", () => save({ [name]: radio.value }));
    $("radius").addEventListener("input", (e) => { Object.assign(state, rounded(Number(e.target.value))); draw(); });
    $("radius").addEventListener("change", (e) => save(rounded(Number(e.target.value))));
    $("tint").addEventListener("input", (e) => { Object.assign(state, tuned({ tint: Number(e.target.value) })); draw(); });
    $("tint").addEventListener("change", (e) => save(tuned({ tint: Number(e.target.value) })));
    $("hue").addEventListener("change", (e) => save(tuned({ hue: e.target.value })));
    $("untune").addEventListener("click", () => save(tuned(Object.fromEntries(Object.keys(tuneNow()).map((key) => [key, ""])))));
    systemLight.addEventListener("change", draw);
    $("reset").addEventListener("click", () => save({ ...DEFAULTS }));
    // Sur l'accueil ou un profil : ouvre l'édition dans l'onglet. Ailleurs : ouvre l'accueil en mode édition.
    $("customize").addEventListener("click", async () => {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      const opened = await chrome.tabs.sendMessage(tab.id, "customize").catch(() => false);
      // Chez quelqu'un d'autre, la réponse est l'adresse de ton profil.
      if (opened !== true) await chrome.tabs.create({ url: `https://profile.intra.42.fr${typeof opened === "string" && opened ? opened : "/"}#customize` });
      window.close();
    });
    draw();
  });
});

// ---------- Compte ----------
const ask = async (message) => { const answer = await chrome.runtime.sendMessage(message).catch(() => null); if (!answer || answer.error) throw new Error(answer?.error ?? "offline"); return answer.value; };
let sure = 0;
function ago(at) {
  const minutes = Math.floor((Date.now() - at) / 6e4);
  return !at ? T.syncing : minutes < 1 ? T.synced : minutes < 60 ? T.minutes(minutes) : T.hours(Math.floor(minutes / 60));
}
function drawAccount(account) {
  const signed = Boolean(account?.token);
  $("in").hidden = !signed;
  $("out").hidden = signed;
  if (account?.expired) $("out-text").textContent = T.expired;
  $("who").textContent = signed ? account.login : "";
  if (!signed) return;
  $("when").textContent = account.pending ? T.choice : account.error ? T.offline : ago(account.at);
  $("share").checked = Boolean(account.public);
  $("share").disabled = Boolean(account.pending);
}
const readAccount = () => chrome.storage.local.get({ account: null }, ({ account }) => drawAccount(account));
// Ouvert tant que tu n'es pas connecté, replié ensuite.
chrome.storage.local.get({ account: null }, ({ account }) => { $("account").open = !account?.token || Boolean(account.pending); drawAccount(account); });
ask({ i42: "hello" }).catch(() => {});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.account) drawAccount(changes.account.newValue);
  if (changes.update) drawUpdate(changes.update.newValue);
});
$("signin").addEventListener("click", async () => {
  try {
    if (FIREFOX) {
      // La demande doit partir directement du clic, avant toute attente.
      const asked = chrome.permissions.request({ data_collection: DATA });
      chrome.storage.local.set({ wantSignin: Date.now() });
      if (!await asked) { $("out-text").textContent = T.refused; return; }
      await ask({ i42: "consented" });
    } else await ask({ i42: "signin" });
    window.close();
  } catch { $("out-text").textContent = T.retry; }
});
$("share").addEventListener("change", async ({ target }) => {
  target.disabled = true;
  try { await ask({ i42: "share", on: target.checked }); } catch { $("when").textContent = T.offline; }
  readAccount();
});
$("signout").addEventListener("click", () => ask({ i42: "signout" }).catch(() => {}));
// Deux clics : la suppression est définitive.
$("erase").addEventListener("click", async () => {
  if (Date.now() - sure > 5000) { sure = Date.now(); $("erase").textContent = T.sure; setTimeout(() => { $("erase").textContent = T.erase; }, 5000); return; }
  sure = 0;
  try { await ask({ i42: "erase" }); } catch { $("when").textContent = T.offline; }
});

// ---------- Mises à jour ----------
const MANIFEST = chrome.runtime.getManifest();
const VERSION = MANIFEST.version;
const MANAGED_UPDATE = FIREFOX || Boolean(MANIFEST.update_url);
let latestUpdate = null;
$("version").textContent = `v${VERSION}`;
$("check-update").hidden = FIREFOX; // Firefox met à jour lui-même
function newer(latest, current) {
  const parse = (v) => String(v ?? "").trim().replace(/^v/i, "").split("-")[0].split(".").map((n) => parseInt(n, 10) || 0);
  const [a, b] = [parse(latest), parse(current)];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}
function drawUpdate(update) {
  latestUpdate = update;
  const show = !MANAGED_UPDATE && Boolean(update?.version && newer(update.version, VERSION) && update.dismissed !== update.version);
  $("update").hidden = !show;
  if (!show) return;
  $("update-title").textContent = T.update(update.version);
  const summary = (update.notes ?? "").replace(/^#+\s*/gm, "").replace(/^[-*]\s+/gm, "• ").replace(/\s+/g, " ").trim();
  $("update-notes").textContent = summary;
  $("update-notes").hidden = !summary;
  $("update-notes-btn").hidden = !update.url;
}
chrome.storage.local.get({ update: null }, ({ update }) => drawUpdate(update));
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
      btn.textContent = result.status === "update_available" ? T.updating(result.version) : result.status === "throttled" ? T.already : T.latest;
    } else {
      drawUpdate(result);
      btn.textContent = result?.version && newer(result.version, VERSION) ? T.available(result.version) : T.latest;
    }
  } catch (error) {
    btn.textContent = error.message === "unconfigured" ? T.unconfigured : error.message === "no-release" ? T.norelease : T.unreachable;
  } finally {
    btn.disabled = false;
    checkReset = setTimeout(() => { btn.textContent = T.check; }, 3500);
  }
});
