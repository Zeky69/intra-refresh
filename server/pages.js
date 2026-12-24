// Les pages du site : présentation et téléchargement (textes dans langues.js), connexion réussie, connexion ratée.
import { LANGS, NAMES, textsOf } from "./langues.js";
import { flow, graph, lip, mark, signature, tile } from "./marque.js";

const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Les styles à essayer sur la page (les captures sont dans public/img).
const LOOKS = ["origine", "ligne", "relief", "verre", "contour", "nuances", "console", "suisse", "appareil", "porcelaine", "blocs", "billet", "plan", "crepuscule", "matrice"];
// Les couleurs proposées dans l'extension : ici, elles changent tout le site.
const SEEDS = ["#00a7a6", "#3b82e0", "#3fa65a", "#d1579b", "#e0574f", "#e08a2e", "#d4d4d8"];

// La mini-page à réorganiser : milestones, amis, logtime, calendrier, agenda.
const bars = (list) => list.map((n) => `<i style="--n:${n}"></i>`).join("");
const friend = (color, name, seat) => `<i style="--c:${color}">${name} <b>${seat}</b></i>`;
const BODIES = [
  (left) => `<div class="big">21 <small>${safe(left)}</small></div><div class="road">${bars([1, 1, 2, 2, 3, 2])}</div>`,
  (yesterday) => `<div class="people">${friend("#e08a2e", "mleroy", "k2r3p10")}${friend("#7c9cf0", "sbenali", "k1r4p6")}${friend("#3fa65a", "tnguyen", "k1r1p2")}${friend("var(--n1)", "ekaya", safe(yesterday))}</div>`,
  () => `<div class="cols">${bars([42, 78, 64, 92, 55, 84, 70, 48, 95, 62])}</div>`,
  () => `<div class="days">${bars([20, 65, 85, 40, 95, 30, 0, 50, 90, 75, 100, 60, 15, 0, 45, 80, 70, 55, 90, 25, 10])}</div>`,
  (events) => `<div class="lines">${events.map((event) => `<i>${safe(event)}</i>`).join("")}</div>`,
];
const FOOTER = [["https://github.com/Zeky69/intra-refresh", "GitHub"], ["https://github.com/Zeky69/intra-refresh/releases/latest", "Releases"]];

export function home(lang = "fr", version = "", site = "") {
  const t = textsOf(lang);
  const ver = version ? ` · v${safe(version)}` : "";
  const picks = LOOKS.map((id, i) => `<label><input type="radio" name="look" value="${id}"${i === 0 ? " checked" : ""}><span>${safe(t.looks[id === "origine" ? "" : id])}</span></label>`).join("");
  const seeds = SEEDS.map((color, i) => `<label title="${safe(t.seeds[i])}"><input type="radio" name="seed" value="${color}" aria-label="${safe(t.seeds[i])}"${i === 0 ? " checked" : ""}><span style="--c:${color}"></span></label>`).join("");
  const tiles = t.tiles.map(([label, title, words], i) => `<div class="tile" tabindex="0" aria-label="${safe(label)}"><span class="grip" aria-hidden="true"></span><strong>${safe(title)}</strong>${BODIES[i](words)}</div>`).join("");
  const address = (url) => `<div class="address"><code>${url}</code><button type="button" data-done="${safe(t.copy[1])}">${safe(t.copy[0])}</button></div>`;
  const stepsOf = (list, extras) => list.map(([title, text], i) => `<li>${tile(["one", "two", "three"][i])}<div><h3>${safe(title)}</h3><p>${safe(text)}</p>${extras[i] ?? ""}</div></li>`).join("");
  const steps = stepsOf(t.steps, [`<a class="get" href="/download">${safe(t.download)}</a>`, address("chrome://extensions")]);
  const stepsFirefox = stepsOf(t.stepsFirefox, [`<a class="get" href="/download/firefox">${safe(t.ctaFirefox)}</a>`, address("about:debugging#/runtime/this-firefox")]);
  const more = t.more.map(([title, text], i) => `<li>${tile(["sync", "projects", "play", "update"][i])}<div><h3>${safe(title)}</h3><p>${safe(text)}</p></div></li>`).join("");
  const privacy = t.privacy.map(([dt, dd]) => `<div><dt>${safe(dt)}</dt><dd>${safe(dd)}</dd></div>`).join("");
  const footerLinks = FOOTER.map(([href, label]) => `<a href="${href}">${label}</a>`).join("");
  const langs = LANGS.map((code) => `<a href="/${code}" lang="${code}" hreflang="${code}"${code === lang ? ` aria-current="page"` : ""}>${NAMES[code]}</a>`).join("");
  const share = `${site}/partage${lang === "fr" ? "" : `-${lang}`}.png`;

  return `<!DOCTYPE html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(t.title)}</title>
<meta name="description" content="${safe(t.desc)}">
<meta name="theme-color" content="#062b2e">
<meta property="og:title" content="${safe(t.title)}">
<meta property="og:description" content="${safe(t.desc)}">
<meta property="og:type" content="website">
${site ? `<meta property="og:image" content="${safe(share)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${safe(site)}/${lang}">
${LANGS.map((code) => `<link rel="alternate" hreflang="${code}" href="${safe(site)}/${code}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${safe(site)}/">` : ""}
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icon.png" sizes="128x128" type="image/png">
<link rel="preload" href="/fonts/host-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css">
</head>
<body>
<div class="hero">
  <header class="wrap">
    <a class="brand" href="/${lang}">${tile("logo")}Intra Refresh</a>
    <nav>
      <a href="#styles">${safe(t.nav[0])}</a>
      <a href="#customize">${safe(t.nav[1])}</a>
      <a href="#install">${safe(t.nav[2])}</a>
      <a href="#privacy">${safe(t.nav[3])}</a>
      <details class="langs"><summary aria-label="${NAMES[lang]}">${lang.toUpperCase()}</summary><div>${langs}</div></details>
    </nav>
  </header>
  <div class="wrap opening">
    <div class="words">
      <h1>${safe(t.heroTitle)}</h1>
      <p class="lead">${safe(t.lead)}</p>
      <a class="get" href="/download" data-firefox="${safe(t.ctaFirefox)}">${safe(t.cta)}</a>
      <p class="fine">${safe(t.fine)}${ver}</p>
      <p class="fine warn" data-phone="${safe(t.warnPhone)}" data-other="${safe(t.warnOther)}"></p>
      <fieldset class="seeds">
        <legend>${safe(t.seedLegend)}</legend>
        ${seeds}
      </fieldset>
    </div>
    ${mark({ far: [1500, 1220, 970, 750, 560, 400, 280] })}
  </div>
</div>

<main>
  <section class="stage" id="styles" data-look="origine">
    ${lip(0)}
    <div class="body"><div class="wrap">
      <h2>${safe(t.pickTitle)}</h2>
      <fieldset class="pick">
        <legend>${safe(t.pickLegend)}</legend>
        ${picks}
      </fieldset>
      <picture>
        <source media="(max-width: 640px)" srcset="/img/origine-mobile.webp">
        <img src="/img/origine.webp" alt="${safe(t.stageAlt)}" width="2000" height="1095">
      </picture>
    </div>
    ${flow(1, "var(--n3)")}</div>
  </section>

  <section class="bright" id="customize">
    <div class="wrap duo">
      <div>
        <h2>${safe(t.boardTitle)}</h2>
        <p>${safe(t.boardText)}</p>
        <p class="live" aria-live="polite">${safe(t.boardHint)}</p>
      </div>
      <div class="board">${tiles}</div>
    </div>
    ${flow(2, "var(--n0)")}
  </section>

  <section class="night">
    <div class="wrap duo turn">
      <img class="map" src="/img/clusters.webp" alt="${safe(t.clustersAlt)}" width="1720" height="1164" loading="lazy">
      <div>
        <h2>${safe(t.clustersTitle)}</h2>
        <p>${safe(t.clustersText)}</p>
      </div>
    </div>
    <div class="wrap duo rings">
      <div>
        <h2>${safe(t.graphTitle)}</h2>
        <p>${safe(t.graphText)}</p>
      </div>
      ${graph(safe(t.graphAlt))}
    </div>
    <div class="wrap">
      <h2>${safe(t.moreTitle)}</h2>
      <ul class="more">${more}</ul>
    </div>
    ${flow(0, "var(--pale)")}
  </section>

  <section class="pale" id="install">
    <div class="wrap">
      <h2>${safe(t.installTitle)}</h2>
      <fieldset class="browsers">
        <legend>${safe(t.browserLegend)}</legend>
        <label><input type="radio" name="browser" value="chrome" checked><span>Chrome, Brave, Edge, Opera</span></label>
        <label><input type="radio" name="browser" value="firefox"><span>Firefox</span></label>
      </fieldset>
      <div class="for-chrome">
        <ol class="steps">${steps}</ol>
        <p class="note">${t.installNote}</p>
      </div>
      <div class="for-firefox">
        <ol class="steps">${stepsFirefox}</ol>
        <p class="note">${safe(t.installNoteFirefox)}</p>
      </div>
    </div>
    ${flow(1, "var(--n0)")}
  </section>

  <section class="night" id="privacy">
    <div class="wrap duo private">
      <div>
        ${tile("lock")}
        <h2>${safe(t.privacyTitle)}</h2>
        <p>${safe(t.privacyLead)}</p>
      </div>
      <dl>${privacy}</dl>
    </div>
  </section>
</main>

<div class="closing">
  <div class="wrap">
    <h2>${safe(t.closing)}</h2>
    <a class="get" href="#install">${safe(t.nav[2])}</a>
  </div>
  ${signature()}
  <footer class="wrap">
    <span>Intra Refresh</span>
    <nav>${footerLinks}</nav>
  </footer>
</div>
<script src="/site.js" defer></script>
</body>
</html>`;
}

// Pages d'authentification (aucun script tiers, connexion OAuth 42).
const shell = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site.css">
</head>
<body class="gate"><main>${body}</main>${signature()}</body>
</html>`;

export const signedIn = (login, code) => shell("Signed in", `
<div id="i42-connect" data-code="${safe(code)}">
<h1>Hello ${safe(login)}</h1>
<p role="status">Intra Refresh is finishing the sign-in. If nothing happens, reload the extension and try again.</p>
</div>`);

export const problem = (reason) => shell("Sign-in failed", `
<h1>Sign-in failed</h1>
<p>${safe(reason)} Close this page and start again from the extension.</p>`);
