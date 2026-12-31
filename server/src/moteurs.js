// Pour les moteurs de recherche : ce qu'ils peuvent lire, et la liste des pages du site dans chaque langue.
import { PUBLIC_URL } from "./config.js";
import { GUIDE_LANGS, IDS, pathOf, UPDATED } from "./guides/index.js";
import { LANGS } from "./langues/index.js";

const text = (type, body) => ({ status: 200, body, headers: { "content-type": `${type}; charset=utf-8`, "cache-control": "public, max-age=3600" } });
// « /style » reste lisible : c'est sa balise « noindex » qui la garde hors des résultats.
export const robots = () => text("text/plain", `User-agent: *\nDisallow: /api/\nDisallow: /auth/\nDisallow: /download\n\nSitemap: ${PUBLIC_URL}/sitemap.xml\n`);

// La même page dans chaque langue. pairs : [langue, adresse].
function group(pairs, fallback, date = "") {
  const others = [...pairs, ["x-default", fallback]].map(([lang, path]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${PUBLIC_URL}${path}"/>`).join("");
  return pairs.map(([, path]) => `<url><loc>${PUBLIC_URL}${path}</loc>${date && `<lastmod>${date}</lastmod>`}${others}</url>`);
}
export function sitemap() {
  const pages = [
    ...group(LANGS.map((lang) => [lang, `/${lang}`]), "/"),
    ...IDS.flatMap((id) => group(GUIDE_LANGS.map((lang) => [lang, pathOf(lang, id)]), pathOf("en", id), UPDATED)),
  ].join("\n");
  return text("application/xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages}\n</urlset>\n`);
}

// IndexNow (Bing, DuckDuckGo, Yandex…) : cette clé publique prouve que l'annonce vient du site. Elle n'est pas un secret.
// L'annonce est faite après chaque mise en ligne par scripts/annoncer.mjs.
export const INDEX_KEY = "5d0f4b7c2e9a4186b3c7d1e8f6a20942";
export const KEY_PATH = `/${INDEX_KEY}.txt`;
export const indexKey = () => text("text/plain", INDEX_KEY);
