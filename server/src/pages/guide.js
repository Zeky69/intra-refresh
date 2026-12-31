// Un guide (src/guides/) : du texte à lire, sans script. L'en-tête et les couleurs sont ceux du site.
import { flow, graph, signature, tile } from "../../marque.js";
import { filled, GUIDE_LANGS, guideOf, IDS, pathOf, UPDATED, wordsOf } from "../guides/index.js";
import { NAMES, textsOf } from "../langues/index.js";
import { MOZILLA, STORE } from "../langues/liens.js";
import { stamped } from "../static.js";
import { safe } from "./gabarit.js";

const NAME = "42 Intra Refresh";
const SHOWN = ["origine", "verre", "porcelaine", "console", "crepuscule", "plan"];

// Les dessins que les textes peuvent demander.
const ART = {
  looks: (t) => `<div class="looks">${SHOWN.map((id) => {
    const name = safe(t.looks[id === "origine" ? "" : id]);
    return `<figure><img src="/img/${id}.webp" alt="${safe(t.stageAlt)} : ${name}" width="2000" height="1095" loading="lazy"><figcaption>${name}</figcaption></figure>`;
  }).join("")}</div>`,
  names: (t) => `<ul class="names">${Object.values(t.looks).map((name) => `<li>${safe(name)}</li>`).join("")}</ul>`,
  graph: (t) => `<div class="drawing">${graph(safe(t.graphAlt))}</div>`,
  clusters: (t) => `<img class="shot" src="/img/clusters.webp" alt="${safe(t.clustersAlt)}" width="1720" height="1164" loading="lazy">`,
};

// La liste des guides, sur l'accueil et sous chaque guide.
export const guideList = (lang, except = "") => IDS.filter((id) => id !== except)
  .map((id) => `<li><a href="${pathOf(lang, id)}"><b>${safe(guideOf(lang, id).name)}</b><span>${safe(filled(lang, guideOf(lang, id).lead))}</span></a></li>`).join("");

export function guidePage(lang, id, site = "") {
  const [t, words, guide] = [textsOf(lang), wordsOf(lang), guideOf(lang, id)];
  const fill = (text) => filled(lang, text);
  const [title, desc] = [fill(guide.title), fill(guide.desc)];
  const url = `${site}${pathOf(lang, id)}`;
  const share = `${site}/partage${lang === "fr" ? "" : `-${lang}`}.png`;
  const langs = GUIDE_LANGS.map((code) => `<a href="${pathOf(code, id)}" lang="${code}" hreflang="${code}"${code === lang ? ` aria-current="page"` : ""}>${NAMES[code]}</a>`).join("");
  const parts = guide.parts.map(([head, html, art]) => `<h2>${safe(fill(head))}</h2>\n${fill(html)}${art ? ART[art](t) : ""}`).join("\n");
  const day = new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED));
  const publisher = { "@type": "Organization", name: NAME, url: `${site}/`, logo: `${site}/icon.png` };
  const facts = JSON.stringify({ "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: title, description: desc, inLanguage: lang, url, mainEntityOfPage: url, image: share, datePublished: "2026-12-31", dateModified: UPDATED, author: publisher, publisher },
    { "@type": "BreadcrumbList", itemListElement: [[NAME, `${site}/${lang}`], [guide.name, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
  ] }).replaceAll("<", "\\u003c");

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(title)}</title>
<meta name="description" content="${safe(desc)}">
<meta name="robots" content="max-image-preview:large">
<meta name="theme-color" content="#062b2e">
<meta property="og:title" content="${safe(title)}">
<meta property="og:description" content="${safe(desc)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${NAME}">
<meta property="og:url" content="${safe(url)}">
<meta property="og:image" content="${safe(share)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${safe(url)}">
${GUIDE_LANGS.map((code) => `<link rel="alternate" hreflang="${code}" href="${safe(site)}${pathOf(code, id)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${safe(site)}${pathOf("en", id)}">
<script type="application/ld+json">${facts}</script>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icon.png" sizes="128x128" type="image/png">
<link rel="preload" href="/fonts/host-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${stamped("/site.css")}">
</head>
<body class="guide">
<header class="wrap">
  <a class="brand" href="/${lang}">${tile("logo")}${NAME}</a>
  <nav>
    <a href="/${lang}#styles">${safe(t.nav[0])}</a>
    <a href="/${lang}#install">${safe(t.nav[2])}</a>
    <a href="/${lang}#guides">${safe(words.title)}</a>
    <details class="langs"><summary aria-label="${NAMES[lang]}">${lang.toUpperCase()}</summary><div>${langs}</div></details>
  </nav>
</header>
<main>
  <div class="wrap head">
    <h1>${safe(guide.h1)}</h1>
    <p class="lead">${safe(fill(guide.lead))}</p>
    <p class="fine">${safe(words.updated)} <time datetime="${UPDATED}">${day}</time></p>
  </div>
  ${flow(1, "var(--pale)")}
  <article class="pale"><div class="wrap text">
${parts}
  </div></article>
  <section class="pale">${flow(2, "var(--n0)")}</section>
  <section class="night"><div class="wrap">
    <h2>${safe(words.getTitle)}</h2>
    <p class="intro">${safe(words.getText)}</p>
    <div class="gets"><a class="get" href="${STORE}">${safe(t.cta)}</a><a class="get second" href="${MOZILLA}">${safe(t.ctaFirefox)}</a></div>
    <h2 class="next">${safe(words.more)}</h2>
    <ul class="guides">${guideList(lang, id)}</ul>
  </div></section>
</main>
<div class="closing">
  ${signature()}
  <footer class="wrap"><span>${safe(words.unofficial)}</span><nav><a href="/${lang}">${NAME}</a><a href="https://github.com/Zeky69/intra-refresh">GitHub</a></nav></footer>
</div>
</body>
</html>`;
}
