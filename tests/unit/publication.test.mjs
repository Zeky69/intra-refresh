// Le paquet publié : ce qui part chez Chrome et chez Firefox, et rien de plus.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const { CRX_PRIVATE_KEY, ...env } = process.env; // jamais de signature pendant un test
const dossier = mkdtempSync(join(tmpdir(), "i42-paquet-"));
const paquets = {};
const publier = (racine, sortie) => spawnSync(process.execPath, [join(racine, "scripts/release.mjs"), "--tag", "v9.8.7", "--out", sortie], { env, encoding: "utf8" });

before(() => {
  const sortie = join(dossier, "dist");
  const { status, stderr } = publier(RACINE, sortie);
  assert.equal(status, 0, stderr);
  for (const [nom, zip] of [["chrome", "intra-refresh.zip"], ["firefox", "intra-refresh-firefox.zip"]]) {
    execFileSync("unzip", ["-q", join(sortie, zip), "-d", join(dossier, nom)]);
    const lire = (fichier) => readFileSync(join(dossier, nom, fichier), "utf8");
    const fichiers = readdirSync(join(dossier, nom), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(join(dossier, nom).length + 1));
    paquets[nom] = { lire, fichiers, manifeste: JSON.parse(lire("manifest.json")) };
  }
});
after(() => rmSync(dossier, { recursive: true, force: true }));

for (const nom of ["chrome", "firefox"]) {
  test(`${nom} : seulement l'extension, sans test, clé ni note de travail`, () => {
    const { fichiers } = paquets[nom];
    assert.deepEqual([...new Set(fichiers.map((f) => f.split("/")[0]))].sort(), ["_locales", "fonts", "icons", "manifest.json", "src"]);
    assert.deepEqual(fichiers.filter((f) => /test|fixture|node_modules|package|\.(pem|crx|zip|md|mjs|map)$|(^|\/)\./i.test(f)), []);
  });
  test(`${nom} : tout src est dans le paquet`, () => {
    const attendus = readdirSync(join(RACINE, "src"), { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith(".")).length;
    assert.equal(paquets[nom].fichiers.filter((f) => f.startsWith("src/")).length, attendus);
  });
  test(`${nom} : pas d'adresse locale, et la version demandée`, () => {
    const { manifeste, lire } = paquets[nom];
    assert.doesNotMatch(JSON.stringify(manifeste), /localhost|127\.0\.0\.1/);
    assert.match(lire("src/shared/config.js"), /I42_SERVER = "https:\/\/42intra\.codeky\.fr"/);
    assert.ok(manifeste.content_scripts.every(({ matches }) => matches.length));
    assert.equal(manifeste.version, "9.8.7");
  });
  test(`${nom} : chaque fichier cité par le manifeste est là`, () => {
    const { manifeste, fichiers } = paquets[nom];
    const cites = [...manifeste.content_scripts.flatMap(({ js = [], css = [] }) => [...js, ...css]), manifeste.action.default_popup, ...Object.values(manifeste.icons), ...(manifeste.background.scripts ?? [manifeste.background.service_worker])];
    assert.deepEqual(cites.filter((f) => !fichiers.includes(f)), []);
  });
}

test("firefox : identifiant fixe, pas de service worker, polices à la bonne adresse", () => {
  const { manifeste, fichiers, lire } = paquets.firefox;
  assert.ok(manifeste.browser_specific_settings.gecko.id);
  assert.equal(manifeste.background.service_worker, undefined);
  assert.equal(manifeste.minimum_chrome_version, undefined);
  assert.ok(!manifeste.permissions.includes("alarms"));
  for (const css of fichiers.filter((f) => f.endsWith(".css"))) assert.doesNotMatch(lire(css), /chrome-extension:\/\//, css);
});

test("un fichier cité mais absent arrête la publication", () => {
  const copie = join(dossier, "copie");
  for (const nom of ["manifest.json", "_locales", "fonts", "icons", "src", "scripts"]) cpSync(join(RACINE, nom), join(copie, nom), { recursive: true });
  const { content_scripts: [premier] } = JSON.parse(readFileSync(join(copie, "manifest.json"), "utf8"));
  rmSync(join(copie, premier.js[0]));
  const { status, stderr } = publier(copie, join(copie, "dist"));
  assert.notEqual(status, 0);
  assert.match(stderr, /Fichiers manquants/);
  assert.equal(existsSync(join(copie, "dist/intra-refresh.zip")), false);
});

// Chrome demande styles et effets quand une page en porte (core/late.js) ; Firefox les reçoit tous d'avance.
test("Firefox reçoit d'avance tout ce que Chrome charge à la demande", () => {
  const fichiersDe = ({ manifeste }) => new Set(manifeste.content_scripts.filter(({ matches }) => matches.some((motif) => motif.includes(".intra.42.fr"))).flatMap(({ js = [], css = [] }) => [...js, ...css]));
  const [chrome, firefox] = [paquets.chrome, paquets.firefox].map(fichiersDe);
  for (const nom of ["src/effects/signature/manga.js", "src/board/panel-card.js", "src/styles/looks/values-1.css", "src/styles/effects/edges-1.css"]) assert.deepEqual([chrome.has(nom), firefox.has(nom)], [false, true], nom);
  assert.deepEqual([...chrome].filter((nom) => !firefox.has(nom)), []);
});
