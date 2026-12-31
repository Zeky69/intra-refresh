// Annonce les pages du site aux moteurs qui lisent IndexNow (Bing, DuckDuckGo, Yandex…), après une mise en ligne.
// Google n'en fait pas partie : il lit le plan du site, déclaré dans Search Console.
//   node scripts/annoncer.mjs            montre les adresses, sans rien envoyer
//   node scripts/annoncer.mjs --envoyer  les annonce
import { INDEX_KEY, KEY_PATH } from "../server/src/moteurs.js";

const SITE = "https://42intra.codeky.fr";
const plan = await fetch(`${SITE}/sitemap.xml`);
if (!plan.ok) throw new Error(`Plan du site : ${plan.status}`);
const urlList = [...(await plan.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
console.log(urlList.join("\n"));
if (process.argv.includes("--envoyer")) {
  const answer = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE).host, key: INDEX_KEY, keyLocation: SITE + KEY_PATH, urlList }),
  });
  console.log(`IndexNow : ${answer.status}`);
  if (!answer.ok) process.exit(1);
}
