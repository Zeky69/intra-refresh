// Le faux serveur 42intra : les profils partagés, et la dernière version publiée. Personne n'est jamais joint pour de vrai.
const json = (valeur, status = 200) => ({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(valeur) });

export const EXPLICATION = "La page du site, sans l'extension";

export function fauxServeur() {
  let profils = {}; // login -> { rev, profil }
  let ensemble = {}; // « GET /api/book/login » -> réponse, ou fonction (corps envoyé) => réponse. Vide : un serveur qui ne connaît pas encore ces adresses.
  const serveur = {
    demandes: [],
    enPanne: false,
    retard: 0, // ms avant chaque réponse : un vrai serveur n'est pas instantané
    relais: null, // port d'un vrai serveur lancé pour le test : les demandes lui sont passées telles quelles
    partager(login, profil, rev = 1) { profils[login] = { rev, profil }; },
    repondre(route, reponse) { ensemble[route] = reponse; },
    corps: [], // ce qui a été envoyé aux adresses de « repondre » : [route, corps, connecté]
    remettre() { profils = {}; ensemble = {}; serveur.corps.length = 0; serveur.demandes.length = 0; serveur.enPanne = false; serveur.retard = 0; serveur.relais = null; },
    async traiter(route) {
      const demande = route.request();
      const url = new URL(demande.url());
      serveur.demandes.push(`${demande.method()} ${url.pathname}`);
      if (serveur.enPanne) return route.abort();
      if (serveur.retard) await new Promise((suite) => setTimeout(suite, serveur.retard));
      if (serveur.relais) {
        const { host, ...headers } = demande.headers();
        // Le serveur d'essai s'arrête parfois avant le navigateur : pour l'extension, c'est un serveur éteint.
        const reponse = await fetch(`http://127.0.0.1:${serveur.relais}${url.pathname}${url.search}`, { method: demande.method(), headers, body: demande.postData() ?? undefined })
          .then(async (recue) => ({ status: recue.status, type: recue.headers.get("content-type") ?? "", body: await recue.text() }))
          .catch(() => null);
        if (!reponse) return route.abort("connectionrefused").catch(() => {});
        return route.fulfill({ status: reponse.status, headers: { "content-type": reponse.type, "access-control-allow-origin": "*" }, body: reponse.body }).catch(() => {});
      }
      const prevue = ensemble[`${demande.method()} ${url.pathname}`];
      if (prevue) {
        const corps = demande.postDataJSON();
        serveur.corps.push([`${demande.method()} ${url.pathname}`, corps, Boolean(demande.headers().authorization)]);
        return route.fulfill(json(typeof prevue === "function" ? prevue(corps) : prevue));
      }
      if (url.pathname === "/api/profiles") return route.fulfill(json(Object.fromEntries(Object.entries(profils).map(([login, { rev }]) => [login, rev]))));
      if (url.pathname.startsWith("/style")) return route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!DOCTYPE html><title>Style</title><main id="i42-style"><h1>${EXPLICATION}</h1></main>` });
      const login = url.pathname.match(/^\/api\/profiles\/([\w-]+)$/)?.[1];
      if (login && profils[login]) return route.fulfill(json(profils[login].profil));
      return route.fulfill(json({ error: "Not found" }, 404));
    },
  };
  return serveur;
}
