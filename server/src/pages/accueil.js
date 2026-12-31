// La page d'accueil du site : présentation, téléchargement, vie privée. Ses textes sont dans src/langues/.
import { flow, graph, lip, mark, signature, tile } from "../../marque.js";
import { packMark, PLACES } from "../arrivees.js";
import { LANGS, NAMES, textsOf } from "../langues/index.js";
import { MOZILLA, STORE } from "../langues/liens.js";
import { stamped } from "../static.js";
import { older } from "../store.js";
import { GUIDE_LANGS, wordsOf } from "../guides/index.js";
import { safe } from "./gabarit.js";
import { guideList } from "./guide.js";
import { showcase } from "./vitrine.js";

// Les styles à essayer sur la page (les captures sont dans public/img).
const LOOKS = [
  "origine", "ligne", "relief", "verre", "contour", "nuances", "console", "suisse",
  "appareil", "porcelaine", "blocs", "billet", "plan", "crepuscule", "matrice",
];
// Les couleurs proposées dans l'extension : ici, elles changent tout le site.
const SEEDS = ["#00a7a6", "#3b82e0", "#3fa65a", "#d1579b", "#e0574f", "#e08a2e", "#d4d4d8"];

// Les arrivées à essayer, et la couleur que prend alors le site. Les vraies animations : arrivees.js ; en secours, public/video.
const OPENINGS = [["sakura", "#e889b5"], ["anime", "#27a8e8"], ["baleine", "#8a7bf0"], ["dragon", "#e09a35"], ["kitsune", "#7f8fe0"], ["manga", "#d8434a"]];

// La mini-page à réorganiser : milestones, amis, logtime, calendrier, agenda.
const bars = (list) => list.map((n) => `<i style="--n:${n}"></i>`).join("");
const friend = (color, name, seat) => `<i style="--c:${color}">${name} <b>${seat}</b></i>`;
const BODIES = [
  (left) => `<div class="big">21 <small>${safe(left)}</small></div><div class="road">${bars([1, 1, 2, 2, 3, 2])}</div>`,
  (yesterday) => {
    const people = [["#e08a2e", "mleroy", "k2r3p10"], ["#7c9cf0", "sbenali", "k1r4p6"], ["#3fa65a", "tnguyen", "k1r1p2"], ["var(--n1)", "ekaya", safe(yesterday)]];
    return `<div class="people">${people.map((one) => friend(...one)).join("")}</div>`;
  },
  () => `<div class="cols">${bars([42, 78, 64, 92, 55, 84, 70, 48, 95, 62])}</div>`,
  () => `<div class="days">${bars([20, 65, 85, 40, 95, 30, 0, 50, 90, 75, 100, 60, 15, 0, 45, 80, 70, 55, 90, 25, 10])}</div>`,
  (events) => `<div class="lines">${events.map((event) => `<i>${safe(event)}</i>`).join("")}</div>`,
];
const NAME = "42 Intra Refresh";
const LOCALES = { fr: "fr_FR", en: "en_US", es: "es_ES", pt: "pt_BR", de: "de_DE", it: "it_IT", tr: "tr_TR" };
const FOOTER = [["https://github.com/Zeky69/intra-refresh", "GitHub"], ["https://github.com/Zeky69/intra-refresh/releases/latest", "Releases"]];

// Les morceaux répétés de la page : boutons radio, tuiles, étapes, listes.
const radio = (name, value, checked, extra = "") => `<input type="radio" name="${name}" value="${value}"${extra}${checked ? " checked" : ""}>`;
const point = (icon, title, text, extra = "") => `<li>${tile(icon)}<div><h3>${safe(title)}</h3><p>${safe(text)}</p>${extra}</div></li>`;
const stepsOf = (list, extras) => list.map(([title, text], i) => point(["one", "two", "three"][i], title, text, extras[i])).join("");
const board = ([label, title, words], i) => `<div class="tile" tabindex="0" aria-label="${safe(label)}">`
  + `<span class="grip" aria-hidden="true"></span><strong>${safe(title)}</strong>${BODIES[i](words)}</div>`;

export function home(lang = "fr", version = "", site = "", numbers = {}, store = "") {
  const t = textsOf(lang);
  const amount = (name) => (numbers[name] > 0 ? [safe(t[name][numbers[name] === 1 ? 0 : 1].replace("{n}", numbers[name].toLocaleString(lang)))] : []);
  const figures = [...amount("people"), ...amount("downloads")].join(" · ");
  // Le Store est en retard sur GitHub : la page propose les deux versions. Sinon, seulement le Store.
  const late = older(store, version);
  const latest = (text) => safe(text.replace("{v}", version));
  const ver = version && !late ? `<span class="ver"> · v${safe(version)}</span>` : "";
  const picks = LOOKS.map((id, i) => `<label>${radio("look", id, i === 0)}<span>${safe(t.looks[id === "origine" ? "" : id])}</span></label>`).join("");
  const seeds = SEEDS.map((color, i) => {
    const name = safe(t.seeds[i]);
    return `<label title="${name}">${radio("seed", color, i === 0, ` aria-label="${name}"`)}<span style="--c:${color}"></span></label>`;
  }).join("");
  const tiles = t.tiles.map(board).join("");
  const address = (url) => `<div class="address"><code>${url}</code><button type="button" data-done="${safe(t.copy[1])}">${safe(t.copy[0])}</button></div>`;
  const get = (href, text) => `<a class="get" href="${href}">${safe(text)}</a>`;
  const steps = stepsOf(t.steps, [get(STORE, t.cta)]);
  const stepsLatest = late && stepsOf(t.latest.steps, [get("/download", t.latest.download), address("chrome://extensions")]);
  const choice = (value, name, number, text, checked) => `<label>${radio("version", value, checked)}<span><b>${safe(name)}</b><strong>v${safe(number)}</strong><small>${safe(text)}</small></span></label>`;
  const stepsFirefox = stepsOf([...t.stepsFirefox, t.steps[2]], [get(MOZILLA, t.ctaFirefox)]);
  const more = t.more.map(([title, text], i) => point(["sync", "projects", "play", "update"][i], title, text)).join("");
  const privacy = t.privacy.map(([dt, dd]) => `<div><dt>${safe(dt)}</dt><dd>${safe(dd)}</dd></div>`).join("");
  const faq = t.faq.map(([question, reply]) => `<div><dt>${safe(question)}</dt><dd>${safe(reply)}</dd></div>`).join("");
  // Les guides n'existent que dans certaines langues ; ailleurs, la partie n'est pas montrée.
  const guides = GUIDE_LANGS.includes(lang) ? `
  <section class="night" id="guides">
    <div class="wrap">
      <h2>${safe(wordsOf(lang).title)}</h2>
      <p class="intro">${safe(wordsOf(lang).intro)}</p>
      <ul class="guides">${guideList(lang)}</ul>
    </div>
  </section>` : "";
  const visits = OPENINGS.map(([id, color]) => `<button type="button" data-id="${id}" data-color="${color}" data-mark="${packMark(id)}" data-place='${JSON.stringify(PLACES[id])}' aria-pressed="false"><img src="/video/${id}.webp" alt="" width="640" height="360" loading="lazy"><b>${safe(t.looks[id])}</b></button>`).join("");
  const footerLinks = FOOTER.map(([href, label]) => `<a href="${href}">${label}</a>`).join("");
  const here = (code) => (code === lang ? ` aria-current="page"` : "");
  const langs = LANGS.map((code) => `<a href="/${code}" lang="${code}" hreflang="${code}"${here(code)}>${NAMES[code]}</a>`).join("");
  const share = `${site}/partage${lang === "fr" ? "" : `-${lang}`}.png`;

  // Ce que lisent les moteurs de recherche : une extension gratuite, ses navigateurs, sa version. Rien d'inventé, pas de note.
  // WebSite donne à Google le nom à écrire au-dessus des résultats, à la place du domaine.
  const facts = JSON.stringify({ "@context": "https://schema.org", "@graph": [{ "@type": "WebSite", name: NAME, alternateName: ["Intra Refresh", "42intra.codeky.fr"], url: `${site}/` }, {
    "@type": "SoftwareApplication", name: NAME, alternateName: "Intra Refresh", description: t.desc, url: `${site}/${lang}`, image: share,
    applicationCategory: "BrowserApplication", operatingSystem: "Windows, macOS, Linux", browserRequirements: "Chrome, Brave, Edge, Opera, Firefox", inLanguage: LANGS,
    isAccessibleForFree: true, offers: { "@type": "Offer", price: 0, priceCurrency: "EUR" }, license: "https://opensource.org/license/mit",
    ...(version ? { softwareVersion: version } : {}), sameAs: [FOOTER[0][0], STORE, MOZILLA],
  }, {
    "@type": "VideoObject", name: `${NAME} : ${t.openings[0]}`, description: t.openings[1], thumbnailUrl: `${site}/video/sakura.webp`, contentUrl: `${site}/video/sakura.mp4`,
    uploadDate: "2026-12-31T16:00:00+01:00", duration: "PT6S",
  }] }).replaceAll("<", "\\u003c");

  return `<!DOCTYPE html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(t.title)}</title>
<meta name="description" content="${safe(t.desc)}">
<meta name="robots" content="max-image-preview:large">
<meta name="theme-color" content="#062b2e">
<meta property="og:title" content="${safe(t.title)}">
<meta property="og:description" content="${safe(t.desc)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="${LOCALES[lang]}">
${site ? `<meta property="og:url" content="${safe(site)}/${lang}">
<meta property="og:image" content="${safe(share)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${safe(t.title)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${safe(site)}/${lang}">
${LANGS.map((code) => `<link rel="alternate" hreflang="${code}" href="${safe(site)}/${code}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${safe(site)}/">
<script type="application/ld+json">${facts}</script>` : ""}
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icon.png" sizes="128x128" type="image/png">
<link rel="preload" href="/fonts/host-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${stamped("/site.css")}">
</head>
<body>
<div class="hero">
  <header class="wrap">
    <a class="brand" href="/${lang}">${tile("logo")}42 Intra Refresh</a>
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
      <h1>${NAME}</h1>
      <p class="tagline">${safe(t.heroTitle)}</p>
      <p class="lead">${safe(t.lead)}</p>
      <div class="gets">
        <a class="get" href="${STORE}" data-firefox="${MOZILLA}" data-label="${safe(t.ctaFirefox)}">${safe(t.cta)}</a>
        ${late ? `<a class="get second" href="#install">${latest(t.latest.get)}</a>` : ""}
      </div>
      ${late ? `<p class="fine wait">${latest(t.latest.wait)}</p>` : ""}
      ${figures && `<p class="fine count">${figures}</p>`}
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
    <div class="wrap">
      <h2>${safe(t.boardTitle)}</h2>
      <p class="intro">${safe(t.boardText)}</p>
      <div class="pages">
        <article>
          <h3>${safe(t.homePage[0])}</h3>
          <p>${safe(t.homePage[1])}</p>
          <div class="board">${tiles}</div>
          <p class="live" aria-live="polite">${safe(t.boardHint)}</p>
        </article>
        <article>
          <h3>${safe(t.profilePage[0])}</h3>
          <p>${safe(t.profilePage[1])}</p>
          ${showcase(safe(t.profilePage[2]))}
          <p class="live">${safe(t.profilePage[3])}</p>
        </article>
      </div>
    </div>
    ${flow(2, "var(--n0)")}
  </section>

  <section class="night">
    <div class="wrap openings">
      <h2>${safe(t.openings[0])}</h2>
      <p class="intro">${safe(t.openings[1])}</p>
      <div class="visits" role="group" aria-label="${safe(t.openings[2])}">${visits}</div>
      <div class="screen" data-player="${stamped("/arrivees.js")}" data-engine="${packMark("moteur")}">
        <div class="profile" role="img" aria-label="${safe(t.openings[3])}"></div>
        <video width="1600" height="900" preload="none" muted playsinline hidden aria-label="${safe(t.openings[3])}"></video>
      </div>
    </div>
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
        ${late ? `<fieldset class="versions">
          <legend>${safe(t.latest.legend)}</legend>
          ${choice("store", "Chrome Web Store", store, t.latest.store, true)}
          ${choice("latest", t.latest.fresh[0], version, t.latest.fresh[1], false)}
        </fieldset>` : ""}
        <div class="from-store">
          <ol class="steps">${steps}</ol>
          <p class="note">${safe(t.installNote)}${late ? ` ${latest(t.latest.wait)}` : ""}</p>
        </div>
        ${late ? `<div class="from-github">
          <ol class="steps">${stepsLatest}</ol>
          <p class="note">${t.latest.note}</p>
        </div>` : ""}
      </div>
      <div class="for-firefox">
        <ol class="steps">${stepsFirefox}</ol>
        <p class="note">${safe(t.installNote)}</p>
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

  <section class="night" id="questions">
    <div class="wrap">
      <h2>${safe(t.faqTitle)}</h2>
      <dl class="faq">${faq}</dl>
    </div>
  </section>
${guides}
</main>

<div class="closing">
  <div class="wrap">
    <h2>${safe(t.closing)}</h2>
    <a class="get" href="#install">${safe(t.nav[2])}</a>
  </div>
  ${signature()}
  <footer class="wrap">
    <span>42 Intra Refresh</span>
    <nav>${footerLinks}</nav>
  </footer>
</div>
<script src="${stamped("/site.js")}" defer></script>
</body>
</html>`;
}
