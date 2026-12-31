// Les textes du site dans chaque langue, un fichier par langue. Les noms des styles et des langues viennent de src/shared/langs/, partagé avec l'extension.
// Dans chaque fichier : seeds suit l'ordre turquoise, bleu, vert, rose, rouge, orange, neutre ;
// homePage et profilePage : le nom de la page, à qui elle sert, puis pour le profil la description de l'image et la ligne sur le partage ;
// tiles suit l'ordre milestones, amis, logtime, calendrier, agenda ; steps donne trois étapes [titre, texte], et stepsFirefox les deux premières pour Firefox (la dernière est la même).
// people et downloads : le nombre de personnes et de téléchargements, au singulier puis au pluriel.
// latest : quand le Store est en retard sur GitHub, le choix entre les deux versions ({v} : la plus récente).
// openings : les arrivées à essayer, [titre, texte, consigne du choix, description de la vidéo].
// faq : des paires [question, réponse].
// style : la page d'un style partagé (pages/style.js).
import { NAMES, TEXTS } from "../partage.js";
import fr from "./fr.js";
import en from "./en.js";
import es from "./es.js";
import pt from "./pt.js";
import de from "./de.js";
import it from "./it.js";
import tr from "./tr.js";

const SITE = { fr, en, es, pt, de, it, tr };

export { NAMES };
export const LANGS = Object.keys(SITE);
export const textsOf = (lang) => ({ ...SITE[lang], lang, looks: TEXTS[lang].looks });

// La langue du navigateur, dans son ordre de préférence. Sans préférence (robots, aperçus de liens), le français, langue d'origine du site.
export function preferred(header = "") {
  const wanted = header.split(",").map((part) => {
    const [tag, ...params] = part.trim().toLowerCase().split(";");
    return { lang: tag.split("-")[0], q: Number(params.find((param) => param.trim().startsWith("q="))?.trim().slice(2) ?? 1) };
  }).filter(({ lang, q }) => lang && lang !== "*" && q > 0).sort((a, b) => b.q - a.q);
  if (!wanted.length) return "fr";
  return wanted.find(({ lang }) => SITE[lang])?.lang ?? "en";
}
