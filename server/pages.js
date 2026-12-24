// Les pages du site 42beauty : page de présentation/téléchargement (FR/EN), connexion réussie, connexion ratée.
const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const LOOKS = [
  ["origine", "D'origine", "Original"],
  ["ligne", "Ligne", "Line"],
  ["relief", "Relief", "Relief"],
  ["verre", "Verre", "Glass"],
  ["contour", "Contour", "Outline"],
  ["nuances", "Nuances", "Tones"],
  ["console", "Console", "Console"],
  ["suisse", "Suisse", "Swiss"],
  ["appareil", "Appareil", "Device"],
  ["porcelaine", "Porcelaine", "Porcelain"],
  ["blocs", "Blocs", "Blocks"],
  ["billet", "Billet", "Ticket"],
  ["plan", "Plan", "Blueprint"],
  ["crepuscule", "Crépuscule", "Dusk"],
  ["matrice", "Matrice", "Dot matrix"],
];

const COPY = {
  fr: {
    lang: "fr",
    altHref: "/en",
    altLabel: "EN",
    altLang: "en",
    title: "Intra Refresh — L'intra 42, à ta façon",
    desc: "Un design moderne, 15 styles, un tableau de bord personnalisable et la synchronisation multi-navigateurs pour l'intra 42.",
    nav: ["Styles", "Personnaliser", "Installer", "Vie privée"],
    heroTitle: "L'intra 42, à ta façon.",
    lead: "Un design moderne, 15 styles complets, un tableau de bord modulable et une vue clusters repensée — sans rien perdre de ton intra.",
    cta: "Télécharger l'extension",
    fine: "Chrome, Brave, Edge, Opera, Firefox · Gratuit & open source",
    ctaFirefox: "Télécharger pour Firefox",
    warnPhone: "Intra Refresh est une extension pour ordinateur : ouvre cette page sur ton PC ou Mac pour l'installer.",
    warnOther: "Safari ne peut pas installer Intra Refresh. Ouvre cette page dans Chrome, Brave, Edge, Opera ou Firefox.",
    stageAlt: "Aperçu d'Intra Refresh sur l'intra 42",
    pickLegend: "Choisis un style — toute la page change en direct.",
    boardTitle: "Chaque carte à sa place.",
    boardText: "Déplace, redimensionne ou masque tes cartes sur l'accueil et ton profil : milestones, logtime, amis, projets, notes, tâches ou liens rapides. Essaie en déplaçant une carte ci-contre.",
    boardHint: "Glisse deux cartes pour les échanger (ou utilise les flèches au clavier).",
    tiles: [
      { label: "Frise des milestones", title: "Milestone 5", body: `<div class="big">21 <small>jours restants</small></div><div class="road"><i style="--n:1"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:2"></i></div>` },
      { label: "Amis connectés", title: "Amis · 3 en ligne", body: `<div class="people"><i style="--c:#e08a2e">mleroy <b>k2r3p10</b></i><i style="--c:#7c9cf0">sbenali <b>k1r4p6</b></i><i style="--c:#3fa65a">tnguyen <b>k1r1p2</b></i></div>` },
      { label: "Logtime", title: "Logtime · 90 h", body: `<div class="cols"><i style="--n:42"></i><i style="--n:78"></i><i style="--n:64"></i><i style="--n:92"></i><i style="--n:55"></i><i style="--n:84"></i><i style="--n:70"></i><i style="--n:48"></i><i style="--n:95"></i><i style="--n:62"></i></div>` },
      { label: "Calendrier", title: "Activité", body: `<div class="days">${[20, 65, 85, 40, 95, 30, 0, 50, 90, 75, 100, 60, 15, 0, 45, 80, 70, 55, 90, 25, 10].map((n) => `<i style="--n:${n}"></i>`).join("")}</div>` },
      { label: "Agenda", title: "Agenda", body: `<div class="lines"><i>23 Déc · Exam Pre-Noël</i><i>23 Jan · Orientation</i><i>25 Jan · Stage</i></div>` },
    ],
    clustersTitle: "Les clusters en un coup d'œil.",
    clustersText: "Repère immédiatement les postes libres et tes amis sur une carte lisible, avec R1 à R4 mis en avant et les zones secondaires toujours à portée.",
    clustersAlt: "Carte des clusters 42 repensée avec Intra Refresh",
    installTitle: "Installé en une minute.",
    steps: [
      { title: "Télécharger", text: "Récupère la dernière version de l'extension et dézippe l'archive dans un dossier fixe.", extra: `<a class="get" href="/download">Télécharger (.zip)</a>` },
      { title: "Ouvrir les extensions", text: "Copie l'adresse ci-dessous dans la barre d'adresse de ton navigateur, puis active le « Mode développeur ».", extra: `<div class="address"><code>chrome://extensions</code><button type="button" data-done="Copié">Copier</button></div>` },
      { title: "Charger le dossier", text: "Clique sur « Charger l'extension non empaquetée », sélectionne le dossier dézippé et recharge l'intra 42.", extra: "" },
    ],
    browserLegend: "Ton navigateur",
    stepsFirefox: [
      { title: "Télécharger", text: "Récupère la version Firefox et garde le fichier .zip tel quel, sans le dézipper. Il faut Firefox 140 ou plus récent.", extra: `<a class="get" href="/download/firefox">Télécharger pour Firefox</a>` },
      { title: "Ouvrir la page de test", text: "Copie l'adresse ci-dessous dans la barre d'adresse de Firefox.", extra: `<div class="address"><code>about:debugging#/runtime/this-firefox</code><button type="button" data-done="Copié">Copier</button></div>` },
      { title: "Charger le fichier", text: "Clique sur « Charger un module complémentaire temporaire… », choisis le fichier .zip et recharge l'intra 42.", extra: "" },
    ],
    installNoteFirefox: "Firefox retire l'extension quand tu le fermes, car Mozilla ne l'a pas encore signée. Il faut alors refaire l'étape 3. Connecte-toi avec 42 dans l'extension pour retrouver tes réglages.",
    installNote: `Les mises à jour sont signalées directement dans l'extension (badge « MAJ »). Sur Linux / Chromium (postes 42), le paquet <a href="/download/crx">.crx auto-mis à jour</a> est aussi disponible sur <a href="https://github.com/Zeky69/intra-refresh/releases/latest">GitHub Releases</a>.`,
    privacyTitle: "Compte 42beauty & vie privée.",
    privacyLead: "La connexion avec 42 est entièrement facultative. Elle sert uniquement à retrouver ta page sur tous tes navigateurs et, si tu le souhaites, à montrer ton style aux autres.",
    privacyList: [
      ["Ce qui est conservé", "Uniquement ton login 42 et son numéro, ainsi que tes réglages, dispositions, amis, notes et tâches si tu te connectes."],
      ["Jamais conservé", "Ton mot de passe et ton jeton d'accès 42 ne sont jamais enregistrés. Aucune publicité, aucun traceur tiers."],
      ["Partage à la carte", "Les autres ne voient le style de ton profil que si tu actives le partage. Tes notes, tâches et amis ne sont jamais partagés."],
      ["Tout effacer en un clic", "Dans l'extension, « Tout effacer » supprime instantanément ton compte et toutes les données associées sur le serveur."],
    ],
    footerLeft: "Intra Refresh · 42beauty",
    footerLinks: [
      ["https://github.com/Zeky69/intra-refresh", "GitHub"],
      ["https://github.com/Zeky69/intra-refresh/releases/latest", "Releases"],
      ["/en", "English"],
    ],
  },
  en: {
    lang: "en",
    altHref: "/",
    altLabel: "FR",
    altLang: "fr",
    title: "Intra Refresh — 42 Intra, your way",
    desc: "A modern look, 15 full styles, a customizable dashboard, and optional cross-browser sync for the 42 Intranet.",
    nav: ["Styles", "Customize", "Install", "Privacy"],
    heroTitle: "42 Intra, your way.",
    lead: "A clean modern look, 15 full styles, an editable dashboard, and a redesigned clusters map — without losing anything from the intra.",
    cta: "Download extension",
    fine: "Chrome, Brave, Edge, Opera, Firefox · Free & open source",
    ctaFirefox: "Download for Firefox",
    warnPhone: "Intra Refresh is a desktop browser extension: open this page on your computer to install it.",
    warnOther: "Safari cannot install Intra Refresh. Open this page in Chrome, Brave, Edge, Opera or Firefox.",
    stageAlt: "Intra Refresh preview on the 42 Intranet",
    pickLegend: "Pick a style — the whole page switches live.",
    boardTitle: "Every card where you want it.",
    boardText: "Move, resize, or hide cards on your home and profile pages: milestones, logtime, friends, projects, notes, tasks, or quick links. Try dragging a card right here.",
    boardHint: "Drag two cards to swap them (or use arrow keys).",
    tiles: [
      { label: "Milestones track", title: "Milestone 5", body: `<div class="big">21 <small>days left</small></div><div class="road"><i style="--n:1"></i><i style="--n:1"></i><i style="--n:2"></i><i style="--n:2"></i><i style="--n:3"></i><i style="--n:2"></i></div>` },
      { label: "Online friends", title: "Friends · 3 online", body: `<div class="people"><i style="--c:#e08a2e">mleroy <b>k2r3p10</b></i><i style="--c:#7c9cf0">sbenali <b>k1r4p6</b></i><i style="--c:#3fa65a">tnguyen <b>k1r1p2</b></i></div>` },
      { label: "Logtime", title: "Logtime · 90 h", body: `<div class="cols"><i style="--n:42"></i><i style="--n:78"></i><i style="--n:64"></i><i style="--n:92"></i><i style="--n:55"></i><i style="--n:84"></i><i style="--n:70"></i><i style="--n:48"></i><i style="--n:95"></i><i style="--n:62"></i></div>` },
      { label: "Calendar", title: "Activity", body: `<div class="days">${[20, 65, 85, 40, 95, 30, 0, 50, 90, 75, 100, 60, 15, 0, 45, 80, 70, 55, 90, 25, 10].map((n) => `<i style="--n:${n}"></i>`).join("")}</div>` },
      { label: "Agenda", title: "Agenda", body: `<div class="lines"><i>23 Dec · Pre-Noel Exam</i><i>23 Jan · Orientation</i><i>25 Jan · Workshop</i></div>` },
    ],
    clustersTitle: "Clusters at a glance.",
    clustersText: "Spot free seats and online friends on a crisp, readable cluster map, keeping R1–R4 front and center with secondary zones right beside them.",
    clustersAlt: "Redesigned 42 clusters map in Intra Refresh",
    installTitle: "Installed in one minute.",
    steps: [
      { title: "Download", text: "Download the latest archive and unzip it into a folder you keep.", extra: `<a class="get" href="/download">Download (.zip)</a>` },
      { title: "Open extensions", text: "Paste the address below into your browser bar and enable “Developer mode”.", extra: `<div class="address"><code>chrome://extensions</code><button type="button" data-done="Copied">Copy</button></div>` },
      { title: "Load unpacked", text: "Click “Load unpacked”, pick the unzipped folder, and reload the 42 Intra.", extra: "" },
    ],
    browserLegend: "Your browser",
    stepsFirefox: [
      { title: "Download", text: "Get the Firefox version and keep the .zip file as it is, without unzipping it. You need Firefox 140 or newer.", extra: `<a class="get" href="/download/firefox">Download for Firefox</a>` },
      { title: "Open the testing page", text: "Paste the address below into the Firefox address bar.", extra: `<div class="address"><code>about:debugging#/runtime/this-firefox</code><button type="button" data-done="Copied">Copy</button></div>` },
      { title: "Load the file", text: "Click “Load Temporary Add-on…”, pick the .zip file, and reload the 42 Intra.", extra: "" },
    ],
    installNoteFirefox: "Firefox removes the extension when you close it, because Mozilla has not signed it yet. You then need to do step 3 again. Sign in with 42 in the extension to get your settings back.",
    installNote: `Updates are highlighted directly inside the extension popup. On Linux / Chromium (42 campus), an auto-updating <a href="/download/crx">.crx package</a> is also available on <a href="https://github.com/Zeky69/intra-refresh/releases/latest">GitHub Releases</a>.`,
    privacyTitle: "42beauty account & privacy.",
    privacyLead: "Signing in with 42 is completely optional. It keeps your Intra Refresh page the same in every browser, and lets others see your profile the way you styled it.",
    privacyList: [
      ["What is kept", "Your 42 login and its numeric ID, plus your settings, layouts, friends list, notes, and tasks if you sign in. Only you can get them back."],
      ["Never kept", "Your password and your 42 access token are never stored. No ads, no third-party tracking."],
      ["Opt-in sharing", "Your profile style is shown to others only if you turn on sharing. Notes, tasks, and friends are never part of it."],
      ["Leaving", "“Tout effacer” in the extension erases your account and all saved data on the server at once."],
    ],
    footerLeft: "Intra Refresh · 42beauty",
    footerLinks: [
      ["https://github.com/Zeky69/intra-refresh", "GitHub"],
      ["https://github.com/Zeky69/intra-refresh/releases/latest", "Releases"],
      ["/", "Français"],
    ],
  },
};

export function home(lang = "fr", version = "") {
  const t = COPY[lang] ?? COPY.fr;
  const ver = version ? ` · v${safe(version)}` : "";
  const picks = LOOKS.map(([id, fr, en], i) => `<label><input type="radio" name="look" value="${id}"${i === 0 ? " checked" : ""}><span>${safe(lang === "en" ? en : fr)}</span></label>`).join("");
  const tiles = t.tiles.map((tile) => `<div class="tile surface" tabindex="0" aria-label="${safe(tile.label)}"><span class="grip" aria-hidden="true"></span><strong>${safe(tile.title)}</strong>${tile.body}</div>`).join("");
  const stepsOf = (list) => list.map((step) => `<li class="surface"><h3>${safe(step.title)}</h3><p>${safe(step.text)}</p>${step.extra}</li>`).join("");
  const privacy = t.privacyList.map(([dt, dd]) => `<div><dt>${safe(dt)}</dt><dd>${safe(dd)}</dd></div>`).join("");
  const footerLinks = t.footerLinks.map(([href, label]) => `<a href="${href}">${safe(label)}</a>`).join(" · ");

  return `<!DOCTYPE html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(t.title)}</title>
<meta name="description" content="${safe(t.desc)}">
<link rel="icon" href="/icon.png">
<link rel="stylesheet" href="/site.css">
</head>
<body>
<div class="wrap">
  <header>
    <a class="brand" href="${t.lang === "en" ? "/en" : "/"}"><img src="/icon.png" alt="" width="30" height="30">Intra Refresh</a>
    <nav>
      <a href="#styles">${safe(t.nav[0])}</a>
      <a href="#customize">${safe(t.nav[1])}</a>
      <a href="#install">${safe(t.nav[2])}</a>
      <a href="#privacy">${safe(t.nav[3])}</a>
      <a class="lang" href="${t.altHref}" hreflang="${t.altLang}">${safe(t.altLabel)}</a>
    </nav>
  </header>

  <main>
    <div class="hero">
      <h1>${safe(t.heroTitle)}</h1>
      <div>
        <p class="lead">${safe(t.lead)}</p>
        <a class="get" href="/download" data-firefox="${safe(t.ctaFirefox)}">${safe(t.cta)}</a>
        <p class="fine">${safe(t.fine)}${ver}</p>
        <p class="fine warn" data-phone="${safe(t.warnPhone)}" data-other="${safe(t.warnOther)}"></p>
      </div>
    </div>

    <div class="stage" id="styles">
      <picture>
        <source media="(max-width: 640px)" srcset="/img/origine-mobile.webp">
        <img src="/img/origine.webp" alt="${safe(t.stageAlt)}" width="2000" height="1095">
      </picture>
      <fieldset class="pick">
        <legend>${safe(t.pickLegend)}</legend>
        ${picks}
      </fieldset>
    </div>

    <section class="duo" id="customize">
      <div>
        <h2>${safe(t.boardTitle)}</h2>
        <p class="soft">${safe(t.boardText)}</p>
        <p class="fine live" aria-live="polite">${safe(t.boardHint)}</p>
      </div>
      <div class="board">${tiles}</div>
    </section>

    <section class="duo turn">
      <img class="map" src="/img/clusters.webp" alt="${safe(t.clustersAlt)}" width="1720" height="1164" loading="lazy">
      <div>
        <h2>${safe(t.clustersTitle)}</h2>
        <p class="soft">${safe(t.clustersText)}</p>
      </div>
    </section>

    <section id="install">
      <h2>${safe(t.installTitle)}</h2>
      <fieldset class="pick browsers">
        <legend>${safe(t.browserLegend)}</legend>
        <label><input type="radio" name="browser" value="chrome" checked><span>Chrome, Brave, Edge, Opera</span></label>
        <label><input type="radio" name="browser" value="firefox"><span>Firefox</span></label>
      </fieldset>
      <div class="for-chrome">
        <ol class="steps">${stepsOf(t.steps)}</ol>
        <p class="note">${t.installNote}</p>
      </div>
      <div class="for-firefox">
        <ol class="steps">${stepsOf(t.stepsFirefox)}</ol>
        <p class="note">${safe(t.installNoteFirefox)}</p>
      </div>
    </section>

    <section id="privacy">
      <h2>${safe(t.privacyTitle)}</h2>
      <p class="note">${safe(t.privacyLead)}</p>
      <dl class="list">${privacy}</dl>
    </section>
  </main>

  <footer>
    <span>${safe(t.footerLeft)}</span>
    <span>${footerLinks}</span>
  </footer>
</div>
<script src="/site.js" defer></script>
</body>
</html>`;
}

// Pages d'authentification (aucun script tiers, connexion OAuth 42).
const shell = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  :root { color-scheme: light dark; --bg: light-dark(#fff, #0c0c0d); --ink: light-dark(#18181a, #f0f0f1); --soft: light-dark(#5f5f66, #a2a2a8); --line: light-dark(#dededf, #2a2a2d); --accent: light-dark(#007a80, #45bfb9); --on: light-dark(#fff, #062322); }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; align-content: center; justify-items: center; padding: 48px 24px; background: var(--bg); color: var(--ink); font: 16px/1.55 "Host Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { width: 100%; max-width: 520px; }
  h1 { margin: 0 0 10px; font-size: 30px; line-height: 1.2; font-weight: 650; letter-spacing: -.02em; text-wrap: balance; }
  h2 { margin: 32px 0 6px; font-size: 16px; font-weight: 650; }
  p { margin: 0 0 12px; color: var(--soft); }
  .choices { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
  button { height: 44px; padding: 0 20px; border: 1px solid var(--line); border-radius: 12px; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
  button.main { border-color: var(--accent); background: var(--accent); color: var(--on); }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  button:disabled { opacity: .5; cursor: default; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;

export const signedIn = (login, code) => shell("Signed in", `
<div id="i42-connect" data-code="${safe(code)}">
<h1>Hello ${safe(login)}</h1>
<p role="status">Intra Refresh is finishing the sign-in. If nothing happens, reload the extension and try again.</p>
</div>`);

export const problem = (reason) => shell("Sign-in failed", `
<h1>Sign-in failed</h1>
<p>${safe(reason)} Close this page and start again from the extension.</p>`);
