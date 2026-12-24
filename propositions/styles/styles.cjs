// Propositions de styles du site. Seule l'apparence change : aucune règle ne touche à la grille ni à la place des cartes.
const CARD = ':is(.container-inner-item.boxed, .i42-track, .i42-friends, .i42-widget)';
const HEAD = ':is(.profile-title, .i42-friends-head > strong, .i42-log-head, .v-head > strong)';
const BARS = ':is(.i42-line, .i42-step > i, .i42-skills div, .v-bar)';
const FILL = ':is(.i42-line i, .i42-skills i, .v-bar i, .i42-step.done > i)';
const TOPB = ':is(.i42-customize, .main-navbar-search .search-input, .main-navbar-user-nav .user-action, .main-navbar-user-nav > .dropdown > a, .help-btn-wrapper .btn)';
const DATE = '[data-i42-block="agenda"] .event-left';
const NUM = ':is(.i42-ring strong, .i42-level strong, .v-level strong, .i42-title, .profile-name .name, .v-name)';
const S = (vars, rules) => `html.i42.i42.i42.i42.i42.i42 { ${vars} ${rules} }`;

module.exports = {
  // 1. Sans boîtes : filets fins, titres en serif, chiffres légers.
  ligne: S(`--i-bg:#0f0f10; --i-card:#0f0f10; --i-raise:#26262a; --i-line:#34343a; --i-radius:6px;`, `
    & ${CARD} { background: transparent !important; box-shadow: none !important; border-radius: 0 !important; border-top: 1px solid var(--i-soft) !important; padding-inline: 2px !important; }
    & .i42-track { padding-inline: 2px !important; }
    & :is(${HEAD}, ${NUM}) { font-family: ui-serif, "New York", Georgia, serif !important; font-weight: 500 !important; letter-spacing: -.015em; }
    & :is(${HEAD}) { font-size: 21px !important; }
    & .i42-title { font-size: 27px; } & .i42-ring strong { font-size: 48px; font-weight: 400 !important; }
    & .i42-ring circle { stroke-width: 1.6; }
    & ${BARS} { height: 2px !important; border-radius: 0 !important; overflow: visible; }
    & ${FILL} { border-radius: 0 !important; }
    & .i42-step > b { margin-bottom: 9px; }
    & ${DATE} { background: transparent !important; border-left: 2px solid var(--d, var(--i-accent)) !important; border-radius: 0 !important; padding: 2px 0 2px 12px; text-align: left !important; }
    & ${DATE} > * { color: var(--i-ink) !important; } & ${DATE} .date-day { font: 400 28px/30px ui-serif, "New York", Georgia, serif !important; }
    & ${TOPB} { border: 0 !important; border-bottom: 1px solid var(--i-line) !important; border-radius: 0 !important; background: transparent !important; }
    & .main-left-navbar li a.active::after { background: transparent !important; border-left: 2px solid var(--i-accent); border-radius: 0 !important; inset: 14px 0; }
    & .v-tiles > * { background: transparent; border-radius: 0; border-left: 1px solid var(--i-line); padding: 4px 14px; }
    & .v-tiles i { background: transparent; color: var(--i-accent); width: auto; height: auto; font: 400 26px/30px ui-serif, "New York", Georgia, serif !important; margin: 0; }
    & .i42-step.current > i::before { border-radius: 0 !important; } & .i42-days .on { border-radius: 50%; } & [data-i42-block="expertises"] .note-title .btn { background: transparent !important; box-shadow: inset 0 0 0 1px var(--i-soft); border-radius: 0 !important; }
    & .profile-banner { border-radius: 0 !important; }
    & .v-photo, & .user-image { border-radius: 0 !important; }
    & .i42-days span:not(.on) { background: transparent; border-radius: 50%; }
    & .i42-friend-photo, & .i42-friend-photo img { border-radius: 50%; }
  `),

  // 2. Matière : surfaces en relief, barres creusées, boutons qu'on a envie de presser.
  relief: S(`--i-bg:#1b1c1f; --i-card:#25272b; --i-raise:#17181b; --i-line:#34363c; --i-soft:#adafb7; --i-radius:18px;`, `
    & ${CARD} { background: linear-gradient(180deg, #2c2e33, #232529) !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / .1), 0 0 0 1px rgb(0 0 0 / .45), 0 2px 3px rgb(0 0 0 / .3), 0 14px 26px -10px rgb(0 0 0 / .55) !important; }
    & .profile-banner { box-shadow: inset 0 1px 0 rgb(255 255 255 / .14), 0 0 0 1px rgb(0 0 0 / .45), 0 14px 26px -10px rgb(0 0 0 / .55); }
    & ${HEAD} { font-weight: 700 !important; }
    & ${BARS} { height: 14px !important; padding: 3px; box-sizing: border-box; border-radius: 14px !important; background: #141518 !important; box-shadow: inset 0 1px 3px rgb(0 0 0 / .75), 0 1px 0 rgb(255 255 255 / .08); }
    & .i42-step.done > i { background: #141518 !important; }
    & .i42-step.done > i::before { content: ""; display: block; width: 100%; height: 100%; }
    & .i42-month > div:first-child { background: #26282c !important; }
    & .i42-line i, & .i42-skills i, & .v-bar i, & .i42-step.done > i::before, & .i42-step.current > i::before { border-radius: 8px !important; background: linear-gradient(180deg, color-mix(in oklab, var(--i-accent) 82%, #fff), color-mix(in oklab, var(--i-accent) 88%, #000)) !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / .35); }
    & .i42-ring circle { stroke: #141518 !important; stroke-width: 10; } & .i42-ring .on { stroke: var(--i-accent) !important; stroke-width: 6; }
    & ${TOPB}, & .v-tiles > *, & .school-record-button, & .note-title .btn { background: linear-gradient(180deg, #34363c, #292b30) !important; border: 0 !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / .13), 0 0 0 1px rgb(0 0 0 / .5), 0 2px 4px rgb(0 0 0 / .4) !important; }
    & .main-navbar-search .search-input { background: #141518 !important; box-shadow: inset 0 1px 3px rgb(0 0 0 / .7), 0 1px 0 rgb(255 255 255 / .08) !important; }
    & .main-left-navbar li a.active::after { background: #141518 !important; box-shadow: inset 0 1px 3px rgb(0 0 0 / .7), 0 1px 0 rgb(255 255 255 / .08); }
    & ${DATE}, & .v-tiles i { box-shadow: inset 0 1px 0 rgb(255 255 255 / .4), 0 1px 3px rgb(0 0 0 / .5); }
    & .i42-days span:not(.on) { background: #1b1d20; box-shadow: inset 0 1px 2px rgb(0 0 0 / .5); } & .i42-days .on { box-shadow: inset 0 1px 0 rgb(255 255 255 / .25); } & .i42-days span.today.today { box-shadow: inset 0 0 0 1.5px var(--i-ink); }
    & .event-item, & .project-item, & .achievement-item { border-color: #17181b !important; }
  `),

  // 3. Verre dépoli : ta photo de bannière devient le fond de toute la page.
  verre: S(`--i-bg:transparent; --i-card:rgb(18 19 22 / .52); --i-raise:rgb(255 255 255 / .13); --i-line:rgb(255 255 255 / .14); --i-soft:#c9cbd1; --i-ink:#fafafa; --i-radius:22px; background:#0b0c0e !important;`, `
    & body { background: transparent !important; }
    & body::before { content: ""; position: fixed; inset: -60px; z-index: -1; background: linear-gradient(rgb(8 9 11 / .5), rgb(8 9 11 / .62)), var(--photo) center / cover; filter: blur(34px) saturate(1.5); }
    & ${CARD} { background: var(--i-card) !important; backdrop-filter: blur(28px) saturate(1.35); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .13), inset 0 1px 0 rgb(255 255 255 / .16) !important; }
    & .profile-banner { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .16); }
    & ${TOPB} { background: rgb(18 19 22 / .5) !important; backdrop-filter: blur(20px); border-color: rgb(255 255 255 / .15) !important; border-radius: 20px !important; }
    & .main-navbar, & .main-left-navbar, & .main-navbar-logo { background: transparent !important; }
    & .main-left-navbar li a { color: #d9dade !important; } & .main-left-navbar li a.active { color: #fff !important; } & .main-left-navbar li a.active::after { background: rgb(255 255 255 / .17) !important; }
    & ${BARS} { height: 10px !important; border-radius: 10px !important; background: rgb(255 255 255 / .16) !important; }
    & .i42-step.done > i, & .i42-step.current > i::before, & .i42-skills i, & .i42-line i, & .v-bar i { background: #fff !important; }
    & .i42-ring circle { stroke: rgb(255 255 255 / .16) !important; stroke-width: 9; } & .i42-ring .on { stroke: #fff !important; }
    & ${DATE} { background: color-mix(in oklab, var(--d, var(--i-accent)) 62%, transparent) !important; border-radius: 16px !important; }
    & .v-tiles > * { background: rgb(255 255 255 / .1); } & .v-tiles i { background: rgb(255 255 255 / .92); color: #17181b; border-radius: 12px; }
    & .i42-days span:not(.on) { background: rgb(255 255 255 / .08); } & .i42-month > div:first-child { background: #1a1c20 !important; border-radius: 8px; }
    & .event-metadata { background: transparent !important; }
  `),

  // 4. Contour épais : tout au trait, gros titres, zéro remplissage.
  contour: S(`--i-bg:#111113; --i-card:#111113; --i-raise:#111113; --i-line:#46464d; --i-soft:#b5b5bc; --i-radius:22px;`, `
    & ${CARD} { background: var(--i-card) !important; box-shadow: inset 0 0 0 3px var(--i-line) !important; }
    & .profile-banner { box-shadow: inset 0 0 0 3px var(--i-accent); }
    & ${HEAD} { font-size: 20px !important; font-weight: 800 !important; letter-spacing: -.03em; } & ${NUM} { font-weight: 800 !important; letter-spacing: -.04em; }
    & .i42-title { font-size: 25px; } & .i42-ring strong { font-size: 46px; }
    & .i42-ring circle { stroke: var(--i-line) !important; stroke-width: 3; } & .i42-ring circle.on { stroke: var(--i-accent) !important; stroke-width: 11; stroke-linecap: butt; }
    & .i42-friend-photo { box-shadow: inset 0 0 0 2px var(--i-line); }
    & ${BARS} { height: 16px !important; padding: 4px; box-sizing: border-box; border: 2px solid var(--i-line); border-radius: 16px !important; background: transparent !important; }
    & .i42-step.done > i { background: var(--i-accent) !important; border-color: var(--i-accent); }
    & .i42-step.current > i { border-color: var(--i-accent); }
    & .i42-step > b { font-weight: 700; }
    & ${TOPB} { border: 2px solid var(--i-line) !important; border-radius: 20px !important; background: transparent !important; font-weight: 700 !important; }
    & .main-left-navbar li a.active::after { background: transparent !important; box-shadow: inset 0 0 0 3px var(--i-accent); border-radius: 18px !important; }
    & ${DATE} { background: transparent !important; box-shadow: inset 0 0 0 2.5px var(--d, var(--i-accent)); border-radius: 14px !important; } & ${DATE} > * { color: var(--d, var(--i-accent)) !important; font-weight: 700; } & ${DATE} .date-day { font-weight: 800 !important; }
    & .event-item, & .project-item, & .achievement-item { border-bottom-width: 2px !important; }
    & .v-tiles > * { box-shadow: inset 0 0 0 2px var(--i-line); border-radius: 16px; } & .v-tiles strong { font-weight: 800; } & .v-tiles i { background: transparent; box-shadow: inset 0 0 0 2.5px var(--i-accent); color: var(--i-accent); }
    & .i42-days span:not(.on) { background: transparent; box-shadow: inset 0 0 0 1.5px #303036; } & .i42-days .on { box-shadow: none; } & .i42-days span.today.today { box-shadow: inset 0 0 0 2.5px var(--i-ink); }
    & [data-i42-block="expertises"] .note-title .btn { background: transparent !important; box-shadow: inset 0 0 0 2px var(--i-line) !important; font-weight: 700; border-radius: 20px !important; }
    & .i42-friend-name, & .event-subname, & a.project-item, & .achievement-item--content h1 { font-weight: 700 !important; }
  `),

  // 5. Nuances : pas de bordure, chaque carte a sa teinte sourde tirée de ta couleur, tout est ample et rond.
  nuances: S(`--i-bg:oklch(from var(--i-seed) .155 .012 h); --i-raise:rgb(255 255 255 / .09); --i-line:rgb(255 255 255 / .1); --i-soft:#c2c5cb; --i-radius:30px;`, `
    & ${CARD} { --i-card: oklch(from var(--i-seed) var(--l, .245) var(--c, .03) calc(h + var(--turn, 0))); background: var(--i-card) !important; box-shadow: none !important; }
    & .i42-track { --l:.3; --c:.045; } & [data-i42-block="agenda"] { --turn:28; --l:.25; --c:.032; } & [data-i42-block="evals"] { --turn:12; --l:.225; --c:.02; } & [data-i42-block="projects"] { --turn:48; --l:.265; --c:.036; }
    & .i42-friends { --turn:-8; --l:.27; --c:.034; } & [data-i42-block="wins"] { --turn:48; --l:.235; --c:.026; } & [data-i42-block="logtime"] { --l:.285; --c:.042; } & [data-i42-block="skills"] { --turn:28; --l:.25; --c:.03; } & [data-i42-block="expertises"] { --turn:10; --l:.225; --c:.02; } & .i42-widget { --turn:60; --l:.275; --c:.042; }
    & ${HEAD} { font-size: 19px !important; font-weight: 600 !important; }
    & ${BARS} { height: 16px !important; border-radius: 16px !important; }
    & .i42-ring circle { stroke-width: 13; } & .i42-ring .on { stroke-width: 13; }
    & .i42-title { font-size: 24px; }
    & ${TOPB} { border: 0 !important; border-radius: 22px !important; background: oklch(from var(--i-seed) .25 .025 h) !important; }
    & .main-left-navbar li a.active::after { background: var(--i-accent) !important; border-radius: 22px !important; inset: 14px 7px; } & .main-left-navbar li a.active { color: var(--i-on-accent) !important; }
    & ${DATE} { background: color-mix(in oklab, var(--d, var(--i-accent)) 70%, #fff) !important; border-radius: 20px !important; } & ${DATE} > * { color: #17181b !important; }
    & .event-item, & .project-item, & .achievement-item { border-color: transparent !important; }
    & .v-tiles > * { border-radius: 22px; } & .v-tiles i { border-radius: 50%; }
    & .i42-days span:not(.on) { background: rgb(255 255 255 / .05); } & .i42-days span { border-radius: 50%; }
    & .v-photo, & .user-image { border-radius: 34px !important; } & .s-poster .v-photo { border-radius: 0 34px 34px 0 !important; }
    & [data-i42-block="expertises"] .note-title .btn { border-radius: 20px !important; background: var(--i-accent) !important; color: var(--i-on-accent) !important; }
  `),

  // 6. Console : police à chasse fixe, filets pointillés, barres en segments. L'esprit de 42.
  console: S(`--i-bg:#0a0b0b; --i-card:#0a0b0b; --i-raise:#1b1d1d; --i-line:#2e3232; --i-soft:#98a09f; --i-ink:#e3e8e7; --i-radius:5px; --i-font: ui-monospace, "SF Mono", Menlo, monospace;`, `
    & ${CARD} { background: var(--i-card) !important; box-shadow: none !important; outline: 1px dashed #4b5252; outline-offset: -1px; border-radius: 5px !important; }
    & .i42-days span, & .i42-friends *, & .event-item *, & .i42-view * { letter-spacing: -.02em; }
    & ${HEAD} { font-size: 14px !important; font-weight: 600 !important; letter-spacing: 0 !important; color: var(--i-accent) !important; }
    & .profile-title { font-size: 14px !important; }
    & .i42-title { font-size: 17px; } & .i42-ring strong { font-size: 36px; font-weight: 500; }
    & .i42-ring circle { stroke-width: 9; } & .i42-ring .on { stroke-linecap: butt; } & .i42-ring svg { -webkit-mask: repeating-conic-gradient(#000 0 6deg, transparent 6deg 10deg); }
    & ${BARS} { height: 12px !important; border-radius: 0 !important; -webkit-mask: repeating-linear-gradient(90deg, #000 0 6px, transparent 6px 9px); }
    & ${FILL} { border-radius: 0 !important; }
    & ${TOPB} { border: 1px dashed #454b4b !important; border-radius: 5px !important; background: transparent !important; font-size: 13px !important; }
    & .main-left-navbar li a.active::after { background: transparent !important; border: 1px dashed var(--i-accent); }
    & ${DATE} { background: transparent !important; border: 1px solid var(--d, var(--i-accent)); border-radius: 4px !important; } & ${DATE} > * { color: var(--d, var(--i-accent)) !important; }
    & .event-item, & .project-item, & .achievement-item { border-bottom-style: dashed !important; }
    & :is(.i42-friend-name, .event-name, .event-subname, a.project-item, .achievement-item--content h1) { font-size: 13px !important; }
    & .v-tiles > * { background: transparent; box-shadow: inset 0 0 0 1px var(--i-line); border-radius: 4px; } & .v-tiles i { background: transparent; color: var(--i-accent); border: 1px solid var(--i-accent); border-radius: 3px; }
    & .i42-days span:not(.on) { background: #141616; } & .i42-days span { border-radius: 2px; }
    & [data-i42-block="expertises"] .note-title .btn { background: transparent !important; outline: 1px dashed #4b5252; border-radius: 4px !important; }
    & .i42-step.current > i::before { border-radius: 0 !important; }
    & .profile-banner { border-radius: 5px !important; } & .v-photo, & .user-image { border-radius: 3px !important; filter: grayscale(1) contrast(1.05); }
    & .i42-friend-photo, & .i42-friend-photo img { border-radius: 4px; }
  `),
};

// Cartes ajoutées (anneaux, raccourcis) : elles suivent aussi chaque style.
const extra = {
  ligne: `& .v-ring circle { stroke-width: 1.6; } & .v-ring strong { font-family: ui-serif, "New York", Georgia, serif !important; font-weight: 400 !important; } & .v-chips > * { background: transparent; border-radius: 0; padding-inline: 0; margin-right: 18px; border-bottom: 1px solid var(--i-accent); }`,
  relief: `& .v-ring circle { stroke: #141518; stroke-width: 9; } & .v-ring .on { stroke: var(--i-accent); stroke-width: 5.5; } & .v-chips > * { background: linear-gradient(180deg, #34363c, #292b30); box-shadow: inset 0 1px 0 rgb(255 255 255 / .13), 0 0 0 1px rgb(0 0 0 / .5), 0 2px 4px rgb(0 0 0 / .4); }`,
  verre: `& body::before { background: linear-gradient(rgb(8 9 11 / .12), rgb(8 9 11 / .3)), var(--photo) center / cover; filter: blur(26px) brightness(1.9) saturate(1.5); } & :is(.container-inner-item.boxed, .i42-track, .i42-friends, .i42-widget) { background: rgb(16 17 20 / .58) !important; } & .v-ring circle { stroke: rgb(255 255 255 / .16); } & .v-ring .on { stroke: #fff; } & .v-chips > * { background: rgb(255 255 255 / .13); }`,
  contour: `& .v-ring circle { stroke: var(--i-line); stroke-width: 3; } & .v-ring .on { stroke: var(--i-accent); stroke-width: 10; stroke-linecap: butt; } & .v-ring strong { font-weight: 800 !important; } & .v-chips > * { background: transparent; box-shadow: inset 0 0 0 2px var(--i-accent); font-weight: 700; }`,
  nuances: `& .v-ring circle { stroke-width: 11; } & .v-chips > * { background: rgb(255 255 255 / .1); }`,
  console: `& .v-ring circle { stroke-width: 8; } & .v-ring .on { stroke-linecap: butt; } & .v-ring svg { -webkit-mask: repeating-conic-gradient(#000 0 6deg, transparent 6deg 10deg); } & .v-chips > * { background: transparent; border-radius: 4px; box-shadow: inset 0 0 0 1px var(--i-accent); color: var(--i-accent); } & .i42-friends * { letter-spacing: -.05em; } & .i42-friend-place, & .i42-friends small { font-size: 12px !important; }`,
};
for (const k in extra) module.exports[k] = module.exports[k].replace(/\}\s*$/, extra[k] + ' }');
const last = {
  verre: `& body::before { inset: -120px; background: linear-gradient(rgb(12 13 16 / .38), rgb(12 13 16 / .5)), var(--photo) center / cover; filter: blur(64px) brightness(1.75) saturate(1.4); } & .i42-month > div:first-child { background: rgb(44 45 49) !important; }`,
  ligne: `& [data-i42-block="expertises"] .note-title .btn { box-shadow: none !important; border: 0 !important; border-bottom: 1px solid var(--i-accent) !important; padding-inline: 0 !important; }`,
  relief: `& .i42-month > div:first-child { background: #292b2f !important; }`,
};
for (const k in last) module.exports[k] = module.exports[k].replace(/\}\s*$/, last[k] + ' }');
