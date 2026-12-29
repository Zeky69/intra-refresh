// L'envoi à Mozilla, contre un faux serveur : rien ne part en ligne.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

const SCRIPT = new URL("../../scripts/publish-amo.mjs", import.meta.url).pathname;
const dossier = mkdtempSync(join(tmpdir(), "i42-amo-"));
const [paquet, source] = ["paquet.zip", "source.zip"].map((nom) => { const f = join(dossier, nom); writeFileSync(f, `contenu de ${nom}`); return f; });
after(() => rmSync(dossier, { recursive: true, force: true }));

async function envoyer({ valide = true, deja = false, creation = 201, cles = true } = {}) {
  const recu = [];
  let lectures = 0;
  const serveur = createServer(async (q, r) => {
    let corps = ""; for await (const bout of q) corps += bout;
    recu.push({ quoi: `${q.method} ${q.url}`, corps, jeton: q.headers.authorization });
    const rendre = (status, data) => { r.writeHead(status, { "content-type": "application/json" }); r.end(JSON.stringify(data)); };
    if (q.url === "/upload/") return rendre(201, { uuid: "abc", processed: false });
    if (q.url === "/upload/abc/") return rendre(200, { uuid: "abc", processed: ++lectures > 1, valid: valide, version: "9.8.7", validation: { messages: valide ? [] : [{ type: "error", message: "fichier interdit" }] } });
    if (q.method === "GET") return rendre(deja ? 200 : 404, {});
    if (q.method === "POST") return rendre(creation, creation === 201 ? { id: 1 } : { detail: "non" });
    return rendre(200, {});
  });
  await new Promise((pret) => serveur.listen(0, "127.0.0.1", pret));
  const env = { ...process.env, AMO_API: `http://127.0.0.1:${serveur.address().port}`, AMO_PAUSE: "5", AMO_JWT_ISSUER: cles ? "user:1:2" : "", AMO_JWT_SECRET: cles ? "secret-essai" : "" };
  const fin = await new Promise((fini) => execFile(process.execPath, [SCRIPT, paquet, source], { env }, (erreur, out, err) => fini({ code: erreur?.code ?? 0, texte: out + err })));
  serveur.closeAllConnections(); serveur.close();
  return { ...fin, recu, quoi: recu.map(({ quoi }) => quoi) };
}

test("le paquet, l'attente, puis la version avec son code source et le mot aux relecteurs", async () => {
  const { code, recu, quoi, texte } = await envoyer();
  assert.equal(code, 0, texte);
  assert.deepEqual(quoi, ["POST /upload/", "GET /upload/abc/", "GET /upload/abc/", "GET /addon/intra-refresh/versions/v9.8.7/", "POST /addon/intra-refresh/versions/", "PATCH /addon/intra-refresh/versions/v9.8.7/"]);
  assert.match(recu[0].corps, /name="channel"\r\n\r\nlisted/);
  assert.match(recu[0].corps, /contenu de paquet\.zip/);
  assert.match(recu[4].corps, /name="upload"\r\n\r\nabc/);
  assert.match(recu[4].corps, /name="source"; filename="source\.zip"[\s\S]*contenu de source\.zip/);
  assert.match(JSON.parse(recu[5].corps).approval_notes, /release\.mjs/);
  assert.doesNotMatch(texte, /secret-essai/);
});

test("chaque demande porte son jeton signé, valable moins de cinq minutes", async () => {
  const { recu } = await envoyer();
  const jetons = recu.map(({ jeton }) => jeton.replace(/^JWT /, ""));
  assert.equal(new Set(jetons).size, jetons.length);
  for (const jeton of jetons) {
    const [tete, corps, signature] = jeton.split("."), { iss, iat, exp } = JSON.parse(Buffer.from(corps, "base64url"));
    assert.equal(signature, createHmac("sha256", "secret-essai").update(`${tete}.${corps}`).digest("base64url"));
    assert.equal(iss, "user:1:2");
    assert.ok(exp > iat && exp - iat <= 300);
  }
});

test("une version déjà envoyée n'est pas renvoyée", async () => {
  const { code, quoi } = await envoyer({ deja: true });
  assert.equal(code, 0);
  assert.ok(!quoi.includes("POST /addon/intra-refresh/versions/"));
});

test("paquet refusé ou version refusée : la release le montre", async () => {
  const refus = await envoyer({ valide: false });
  assert.equal(refus.code, 1);
  assert.match(refus.texte, /fichier interdit/);
  assert.equal((await envoyer({ creation: 400 })).code, 1);
});

test("sans clé, rien ne part et la release continue", async () => {
  const { code, quoi } = await envoyer({ cles: false });
  assert.deepEqual([code, quoi], [0, []]);
});
