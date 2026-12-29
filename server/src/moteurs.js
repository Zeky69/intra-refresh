// Pour les moteurs de recherche : ce qu'ils peuvent lire, et la liste des pages du site dans chaque langue.
import { PUBLIC_URL } from "./config.js";
import { LANGS } from "./langues/index.js";

const text = (type, body) => ({ status: 200, body, headers: { "content-type": `${type}; charset=utf-8`, "cache-control": "public, max-age=3600" } });
// « /style » reste lisible : c'est sa balise « noindex » qui la garde hors des résultats.
export const robots = () => text("text/plain", `User-agent: *\nDisallow: /api/\nDisallow: /auth/\nDisallow: /download\n\nSitemap: ${PUBLIC_URL}/sitemap.xml\n`);
export function sitemap() {
  const others = [...LANGS.map((lang) => [lang, `/${lang}`]), ["x-default", "/"]].map(([lang, path]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${PUBLIC_URL}${path}"/>`).join("");
  const pages = LANGS.map((lang) => `<url><loc>${PUBLIC_URL}/${lang}</loc>${others}</url>`).join("\n");
  return text("application/xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages}\n</urlset>\n`);
}
