// Images et icônes prises sur d'autres sites : c'est le serveur qui va les chercher, et le site d'origine ne voit jamais les visiteurs du profil.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bench } from "./banc.mjs";
import { checked, isPublic, typeOf } from "../../../server/src/ailleurs.js";
import "../../../src/shared/clean.js";

const { pictureId } = globalThis.I42_CLEAN;
const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const MO = 1024 * 1024;

test("seules les adresses publiques d'Internet sont permises", () => {
  for (const non of ["127.0.0.1", "10.1.2.3", "100.101.102.103", "169.254.169.254", "172.20.0.1", "192.168.1.20", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "2a01:e0a::1", "::ffff:127.0.0.1", "phare"]) assert.equal(isPublic(non), false, non);
  for (const oui of ["1.1.1.1", "93.184.216.34", "172.32.0.1", "100.128.0.1"]) assert.equal(isPublic(oui), true, oui);
  for (const non of ["http://exemple.com/a", "https://exemple.com:8443/a", "https://moi:secret@exemple.com/", "https://127.0.0.1/", "https://2130706433/", "https://0x7f.1/", "https://[::1]/", "https://[::ffff:7f00:1]/", "https://localhost/", "https://127.0.0.1./", "file:///etc/passwd"]) assert.throws(() => checked(non), undefined, non);
  assert.equal(checked("https://exemple.com/a.gif").hostname, "exemple.com");
});
test("un fichier est reconnu à ses premiers octets, pas à son nom", () => {
  assert.equal(typeOf(GIF), "image/gif");
  assert.equal(typeOf(Buffer.from("<html><svg></svg></html>"), true), "");
  assert.equal(typeOf(Buffer.from("<svg xmlns='x'></svg>")), "", "pas de SVG pour une bannière");
  assert.equal(typeOf(Buffer.from("<?xml version='1.0'?>\n<!-- a --><svg xmlns='x'></svg>"), true), "image/svg+xml");
});

// Un faux site, qui répond pour tous les noms. chemins : adresse -> ce qu'il répond.
async function fauxSite(t, chemins) {
  const dossier = mkdtempSync(join(tmpdir(), "i42-site-"));
  const [cle, cert] = [join(dossier, "cle"), join(dossier, "cert")];
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", cle, "-out", cert, "-days", "1", "-subj", "/CN=essai"], { stdio: "ignore" });
  const vues = [];
  const site = createServer({ key: readFileSync(cle), cert: readFileSync(cert) }, (demande, reponse) => {
    const adresse = demande.headers.host + demande.url;
    vues.push({ adresse, entetes: demande.headers });
    const faire = chemins[adresse];
    if (faire) faire(reponse); else { reponse.statusCode = 404; reponse.end("rien"); }
  });
  await new Promise((pret) => { site.listen(0, "127.0.0.1", pret); });
  t.after(() => { site.closeAllConnections(); site.close(); rmSync(dossier, { recursive: true, force: true }); });
  return { vues, port: String(site.address().port), fois: (adresse) => vues.filter((v) => v.adresse === adresse).length };
}
const partager = (qui, pictures, items = null) => qui.ask("PUT", "/api/profile", { items, skin: {}, more: { pictures } });

test("la bannière d'un profil partagé passe par le serveur, une fois par jour", async (t) => {
  const lien = "https://images.exemple.com/phare.gif?a=1";
  const site = await fauxSite(t, {
    "images.exemple.com/phare.gif?a=1": (r) => { r.statusCode = 302; r.setHeader("location", "https://cdn.exemple.com/vrai"); r.end(); },
    "cdn.exemple.com/vrai": (r) => { r.setHeader("content-type", "text/html"); r.end(GIF); },
  });
  const b = await bench(t, { ELSEWHERE_TEST: site.port });
  await b.start();
  const alice = await b.signIn(7, "alice");
  const adresse = `/api/profiles/alice/linked/${await pictureId(lien)}`;
  assert.equal((await b.call("GET", adresse)).status, 404, "pas partagée");
  assert.equal(site.vues.length, 0, "rien n'est demandé pour un lien qui n'est dans aucun profil");
  await partager(alice, { banner: lien });
  const reponses = await Promise.all([1, 2, 3].map(() => b.call("GET", adresse, { headers: { "user-agent": "Visiteur", cookie: "secret=1" } })));
  for (const { status, headers } of reponses) {
    assert.equal(status, 200);
    assert.equal(headers["content-type"], "image/gif", "le type vient du contenu, pas du site");
    assert.equal(headers["content-length"], String(GIF.length));
    assert.match(headers["content-security-policy"], /default-src 'none'.*sandbox/);
    assert.equal(headers["x-content-type-options"], "nosniff");
  }
  await b.call("GET", adresse);
  assert.equal(site.fois("cdn.exemple.com/vrai"), 1, "une seule fois, même à plusieurs");
  assert.doesNotMatch(JSON.stringify(site.vues), /Visiteur|secret/, "le site ne sait rien du visiteur");
  assert.equal((await b.call("GET", `/api/profiles/alice/linked/${"a".repeat(32)}`)).status, 404);
  const gardees = () => readdirSync(join(b.folder, "images-liees"));
  assert.equal(gardees().length, 1);
  await alice.ask("DELETE", "/api/profile");
  assert.equal((await b.call("GET", adresse)).status, 404, "plus partagée");
  assert.deepEqual(gardees(), [], "et plus gardée");
});

test("plus de 50 Mo, pas une image, redirection vers la maison ou sans fin : refusé, et rien ne reste sur le disque", async (t) => {
  const vers = (ou) => (r) => { r.statusCode = 302; r.setHeader("location", ou); r.end(); };
  const flot = (total) => (r) => { r.write(GIF); let reste = total; const suite = () => { while (reste > 0) { reste -= MO; if (!r.write(Buffer.alloc(MO))) return void r.once("drain", suite); } r.end(); }; suite(); };
  const site = await fauxSite(t, {
    "a.exemple.com/annonce": (r) => { r.setHeader("content-length", 51 * MO); r.write(GIF); },
    "a.exemple.com/menteur": flot(51 * MO),
    "a.exemple.com/juste": flot(49 * MO),
    "a.exemple.com/page": (r) => { r.setHeader("content-type", "image/gif"); r.end("<html>bonjour</html>"); },
    "a.exemple.com/svg": (r) => { r.setHeader("content-type", "image/svg+xml"); r.end("<svg xmlns='http://www.w3.org/2000/svg'><script>1</script></svg>"); },
    "a.exemple.com/maison": vers("https://192.168.1.1/"),
    "a.exemple.com/clair": vers("http://exemple.com/a.gif"),
    "a.exemple.com/boucle": vers("/boucle"),
  });
  const b = await bench(t, { ELSEWHERE_TEST: site.port });
  await b.start();
  const alice = await b.signIn(7, "alice");
  const voir = async (nom) => {
    const lien = `https://a.exemple.com/${nom}`;
    await partager(alice, { banner: lien });
    return (await b.call("GET", `/api/profiles/alice/linked/${await pictureId(lien)}`)).status;
  };
  for (const nom of ["annonce", "menteur", "page", "svg", "maison", "clair", "boucle", "absente"]) assert.equal(await voir(nom), 404, nom);
  assert.equal(site.fois("a.exemple.com/boucle"), 5, "la redirection s'arrête");
  assert.deepEqual(readdirSync(join(b.folder, "images-liees")), []);
  await voir("absente");
  assert.equal(site.fois("a.exemple.com/absente"), 1, "un lien mort n'est pas redemandé tout de suite");
  assert.equal(await voir("juste"), 200, "49 Mo passent");
});

test("les icônes des raccourcis : seulement les sites écrits dans le profil", async (t) => {
  const svg = "<svg xmlns='http://www.w3.org/2000/svg'></svg>";
  const site = await fauxSite(t, { "phare.exemple.com/icon.svg": (r) => { r.end(svg); }, "autre.exemple.com/favicon.ico": (r) => { r.end(GIF); } });
  const b = await bench(t, { ELSEWHERE_TEST: site.port });
  await b.start();
  const alice = await b.signIn(7, "alice");
  const carte = (o) => [{ id: "links-a1", x: 0, y: 0, w: 8, h: 8, o }];
  const icone = async (origine) => b.call("GET", `/api/profiles/alice/icons/${await pictureId(origine)}`);
  await partager(alice, {}, carte({ links: [["Phare", "https://phare.exemple.com/une/page"]] }));
  const { status, body, headers } = await icone("https://phare.exemple.com");
  assert.deepEqual([status, body, headers["content-type"]], [200, svg, "image/svg+xml"]);
  assert.match(headers["content-security-policy"], /sandbox/);
  assert.equal((await icone("https://autre.exemple.com")).status, 404);
  assert.equal(site.fois("autre.exemple.com/favicon.ico"), 0);
  await partager(alice, {}, carte({ icons: false, links: [["Autre", "https://autre.exemple.com/"]] }));
  assert.equal((await icone("https://autre.exemple.com")).status, 404, "icônes éteintes");
});
