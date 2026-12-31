// Les guides : une page par question que les étudiants tapent dans un moteur de recherche. Un fichier par langue.
// Chaque guide : id (le même dans chaque langue), slug (son adresse), name (son nom dans les listes), title et desc (résultats de recherche),
// h1, lead, parts [titre, html, dessin facultatif de pages/guide.js]. Le html est écrit ici, jamais reçu : il n'est pas échappé.
// Dans le html, href="@id" mène à un autre guide et href="@home" à l'accueil ; {n} est le nombre de styles.
// En changeant un texte, changer aussi UPDATED : la date est montrée aux lecteurs et aux moteurs.
import { textsOf } from "../langues/index.js";
import fr from "./fr.js";
import en from "./en.js";

export const UPDATED = "2026-12-31";
const GUIDES = { fr, en };
export const GUIDE_LANGS = Object.keys(GUIDES);
export const IDS = fr.list.map(({ id }) => id);

export const wordsOf = (lang) => GUIDES[lang];
export const guideOf = (lang, id) => GUIDES[lang]?.list.find((guide) => guide.id === id);
export const pathOf = (lang, id) => `/${lang}/${guideOf(lang, id).slug}`;
// « /fr/logtime-42 » : la langue et le guide, ou rien.
export function findGuide(pathname) {
  const [, lang, slug] = pathname.match(/^\/([a-z]{2})\/([a-z\d-]+)$/) ?? [];
  const guide = GUIDES[lang]?.list.find((one) => one.slug === slug);
  return guide && { lang, id: guide.id };
}
export const filled = (lang, html) => html
  .replaceAll("{n}", Object.keys(textsOf(lang).looks).length)
  .replace(/href="@([\w-]+)"/g, (_, id) => `href="${id === "home" ? `/${lang}` : pathOf(lang, id)}"`);
