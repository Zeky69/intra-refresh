// Propositions de styles du site. Seule l'apparence change : aucune règle ne touche à la grille ni à la place des cartes.
const CARD = ':is(.container-inner-item.boxed, .i42-track, .i42-friends, .i42-widget)';
const HEAD = ':is(.profile-title, .i42-friends-head > strong, .i42-log-head, .v-head > strong)';
const BARS = ':is(.i42-line, .i42-step > i, .i42-skills div, .v-bar)';
const FILL = ':is(.i42-line i, .i42-skills i, .v-bar i, .i42-step.done > i)';
const TOPB = ':is(.i42-customize, .main-navbar-search .search-input, .main-navbar-user-nav .user-action, .main-navbar-user-nav > .dropdown > a, .help-btn-wrapper .btn)';
const DATE = '[data-i42-block="agenda"] .event-left';
const NUM = ':is(.i42-ring strong, .i42-level strong, .v-level strong, .i42-title, .profile-name .name, .v-name)';
const S = (vars, rules) => `html.i42.i42.i42.i42.i42.i42 { ${vars} ${rules} }`;


const DONE = '& .i42-line i, & .i42-skills i, & .v-bar i, & .i42-step.done > i, & .i42-step.current > i::before';
const ADD = '[data-i42-block="expertises"] .note-title .btn';
const ITEMS = '& .event-item, & .project-item, & .achievement-item';
const ACTIVE = '.main-left-navbar li a.active';
module.exports = {
  // 7. Affiche suisse : fond blanc, gros titres, filets noirs épais.
  suisse: S(`--i-bg:#fff; --i-card:#fff; --i-raise:#ececec; --i-line:#d4d4d4; --i-ink:#0b0b0b; --i-soft:#5c5c5c;`, `
    & ${CARD} { background: transparent !important; box-shadow: none !important; border-radius: 0 !important; border-top: 4px solid var(--i-ink) !important; padding-inline: 1px !important; }
    & ${HEAD} { font-size: 23px !important; font-weight: 800 !important; letter-spacing: -.045em; color: var(--i-ink) !important; }
    & ${NUM} { font-weight: 800 !important; letter-spacing: -.055em; }
    & .i42-title { font-size: 30px; } & .i42-ring strong { font-size: 54px; } & .v-ring strong { font-weight: 800 !important; }
    & :is(.i42-ring, .v-ring) circle { stroke-width: 3; stroke: #dcdcdc !important; } & :is(.i42-ring, .v-ring) circle.on { stroke: var(--i-ink) !important; stroke-width: 6; stroke-linecap: butt; }
    & ${BARS} { height: 9px !important; border-radius: 0 !important; background: #e4e4e4 !important; }
    ${DONE} { border-radius: 0 !important; background: var(--i-ink) !important; } & .i42-step.current > i::before, & .i42-line i { background: var(--i-accent) !important; }
    & .profile-banner .i42-line { background: rgb(255 255 255 / .3) !important; } & .profile-banner .i42-line i { background: #fff !important; }
    & .i42-step > b { font-weight: 700; } ${ITEMS} { border-color: #0b0b0b !important; }
    & ${DATE} { background: transparent !important; text-align: left !important; padding-left: 0 !important; } & ${DATE} > * { color: var(--i-ink) !important; } & ${DATE} .date-day { font-size: 34px !important; line-height: 32px !important; font-weight: 800 !important; letter-spacing: -.05em; color: color-mix(in oklab, var(--d, var(--i-accent)) 78%, #000) !important; }
    & ${TOPB} { border: 0 !important; border-bottom: 2px solid var(--i-ink) !important; border-radius: 0 !important; background: transparent !important; font-weight: 600 !important; }
    & ${ACTIVE}::after { background: transparent !important; border-left: 5px solid var(--i-ink); border-radius: 0 !important; inset: 14px 0; } & ${ACTIVE} { color: var(--i-ink) !important; }
    & .v-chips > * { background: transparent; border-radius: 0; padding-inline: 0; margin-right: 20px; font-size: 16px; font-weight: 700; color: var(--i-ink) !important; border-bottom: 2px solid var(--i-ink); }
    & .v-tiles > * { background: transparent; border-radius: 0; border-top: 2px solid var(--i-ink); padding-inline: 0; } & .v-tiles i { background: transparent; color: var(--i-accent); font-size: 26px; font-weight: 800; width: auto; height: auto; margin: 0; justify-content: start; }
    & .i42-days span:not(.on) { background: transparent; } & .i42-days span { border-radius: 0; font-weight: 600; } & .i42-days span.today.today { box-shadow: inset 0 -3px 0 var(--i-ink); }
    & ${ADD} { background: var(--i-ink) !important; color: #fff !important; border-radius: 0 !important; }
    & .profile-banner, & .v-photo, & .user-image { border-radius: 0 !important; }`),

  // 8. Appareil : coque claire, touches, frise sur un écran sombre.
  appareil: S(`--i-bg:#cfd1d3; --i-card:#e4e5e7; --i-raise:#d3d5d8; --i-line:#bfc2c6; --i-ink:#1a1c1e; --i-soft:#50555a;`, `
    & ${CARD} { background: linear-gradient(180deg, #ebecee, #e0e1e4) !important; border-radius: 14px !important; box-shadow: inset 0 0 0 1px rgb(0 0 0 / .12), inset 0 1.5px 0 #fff, 0 1px 2px rgb(0 0 0 / .18) !important; }
    & .i42-track.i42-track.i42-track { --i-ink: #eef1f1; --i-soft: #9aa3a3; --i-line: #333a3b; --i-raise: #2b3132; --i-accent: oklch(from var(--i-seed) max(l, .78) c h); color: var(--i-ink); background: linear-gradient(180deg, #14181a, #1b2022) !important; box-shadow: inset 0 0 0 1px #000, inset 0 2px 6px rgb(0 0 0 / .8), 0 1px 0 #fff !important; }
    & .i42-track * { font-variant-numeric: tabular-nums; }
    & ${HEAD} { font-size: 15px !important; font-weight: 700 !important; letter-spacing: 0; }
    & ${BARS} { height: 14px !important; padding: 3px; box-sizing: border-box; border-radius: 4px !important; background: #1a1e20 !important; }
    & .i42-track .i42-step > i { background: #2b3132 !important; padding: 0; height: 12px !important; }
    ${DONE} { border-radius: 2px !important; background: oklch(from var(--i-seed) max(l, .78) c h) !important; -webkit-mask: repeating-linear-gradient(90deg, #000 0 4px, transparent 4px 6px); }
    & .i42-ring circle, & .v-ring circle { stroke-width: 8; } & .v-ring circle { stroke: #1a1e20; } & .v-ring .on { stroke: oklch(from var(--i-seed) max(l, .72) c h); }
    & :is(${TOPB.slice(4, -1)}, .v-tiles > *, .v-chips > *), & ${ADD} { background: linear-gradient(180deg, #f6f7f8, #e3e5e7) !important; border: 0 !important; border-radius: 9px !important; box-shadow: inset 0 1px 0 #fff, 0 0 0 1px rgb(0 0 0 / .2), 0 2.5px 0 #a4a8ad !important; color: var(--i-ink) !important; }
    & .main-navbar-search .search-input { background: #f4f5f6 !important; box-shadow: inset 0 1px 3px rgb(0 0 0 / .3), 0 1px 0 #fff !important; }
    & ${ACTIVE}::after { background: #b9bcc0 !important; border-radius: 12px !important; box-shadow: inset 0 2px 4px rgb(0 0 0 / .3), 0 1px 0 rgb(255 255 255 / .7); } & ${ACTIVE} { color: var(--i-ink) !important; }
    & ${DATE} { border-radius: 8px !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / .4), 0 1px 2px rgb(0 0 0 / .3); } & .v-tiles i { border-radius: 7px; }
    & .i42-days span:not(.on) { background: #d3d5d8; } & .i42-days span { border-radius: 4px; } & .i42-month > div:first-child { background: #e6e7e9 !important; }
    ${ITEMS} { border-color: #c4c7cb !important; }`),

  // 9. Porcelaine : cartes blanches, ombres douces, rien d'autre.
  porcelaine: S(`--i-bg:#eceef1; --i-card:#fff; --i-raise:#f0f2f5; --i-line:#e6e8ec; --i-ink:#1d2026; --i-soft:#646a75;`, `
    & ${CARD} { background: #fff !important; border-radius: 26px !important; box-shadow: 0 1px 2px rgb(30 38 55 / .05), 0 12px 32px -8px rgb(30 38 55 / .13) !important; }
    & .profile-banner { box-shadow: 0 16px 36px -12px rgb(30 38 55 / .35); }
    & ${HEAD} { font-size: 17px !important; font-weight: 650 !important; }
    & ${BARS} { height: 12px !important; border-radius: 12px !important; background: #e9ecf0 !important; }
    ${DONE} { border-radius: 12px !important; background: var(--i-accent) !important; }
    & .i42-ring circle, & .v-ring circle { stroke-width: 9; stroke: #e9ecf0 !important; } & .i42-ring circle.on, & .v-ring circle.on { stroke: var(--i-accent) !important; }
    & ${TOPB} { background: #fff !important; border: 0 !important; border-radius: 22px !important; box-shadow: 0 1px 2px rgb(30 38 55 / .06), 0 5px 14px -4px rgb(30 38 55 / .14) !important; }
    & ${ACTIVE}::after { background: #fff !important; border-radius: 20px !important; box-shadow: 0 5px 14px -4px rgb(30 38 55 / .18); }
    & ${DATE} { background: color-mix(in oklab, var(--d, var(--i-accent)) 20%, #fff) !important; border-radius: 18px !important; } & ${DATE} > * { color: color-mix(in oklab, var(--d, var(--i-accent)) 52%, #14161a) !important; }
    & .v-tiles > * { border-radius: 18px; } & .v-tiles i { border-radius: 12px; } & .v-chips > * { background: var(--i-raise); color: var(--i-ink) !important; }
    & .i42-days span { border-radius: 9px; } & .i42-month > div:first-child { background: #fff !important; }
    & ${ADD} { border-radius: 20px !important; background: var(--i-ink) !important; color: #fff !important; }
    & .v-photo, & .user-image { border-radius: 24px !important; }`),

  // 10. Blocs : une carte en couleur pleine, une carte claire, le reste noir.
  blocs: S(`--i-bg:#09090a; --i-card:#19191b; --i-raise:#2b2b2f; --i-line:#313135; --i-soft:#aeaeb5;`, `
    & ${CARD} { background: var(--i-card) !important; box-shadow: none !important; border-radius: 24px !important; }
    & .i42-track { --i-card: oklch(from var(--i-seed) .74 min(c, .12) h); --i-ink: #0b0d0d; --i-soft: rgb(8 12 12 / .74); --i-line: rgb(0 0 0 / .2); --i-raise: rgb(0 0 0 / .17); --i-accent: #0b0d0d; --i-on-accent: #fff; color: #0b0d0d; }
    & .i42-friends { --i-card: #ededee; --i-ink: #111113; --i-soft: #55555c; --i-line: #d2d2d6; --i-raise: #d9d9dd; --i-good: #14703d; --i-accent: #111113; color: #111113; }
    & :is(.i42-track, .i42-friends) :is(strong, b) { color: var(--i-ink); }
    & ${HEAD} { font-size: 21px !important; font-weight: 700 !important; letter-spacing: -.03em; } & ${NUM} { font-weight: 700 !important; letter-spacing: -.04em; }
    & .i42-title { font-size: 28px; } & .i42-ring strong { font-size: 48px; }
    & .i42-ring circle { stroke-width: 11; } & .i42-ring .on { stroke-linecap: butt; } & .v-ring circle { stroke-width: 11; } & .v-ring .on { stroke-linecap: butt; }
    & ${BARS} { height: 14px !important; border-radius: 5px !important; } ${DONE} { border-radius: 5px !important; }
    & ${TOPB} { background: #19191b !important; border: 0 !important; border-radius: 12px !important; font-weight: 600 !important; }
    & ${ACTIVE}::after { background: oklch(from var(--i-seed) .74 min(c, .12) h) !important; border-radius: 18px !important; } & ${ACTIVE} { color: #0b0d0d !important; }
    & ${DATE} { border-radius: 14px !important; } & .v-chips > * { background: #ededee; color: #111113 !important; border-radius: 10px; font-weight: 600; } & .v-tiles > * { border-radius: 16px; }
    & .i42-days span { border-radius: 7px; } & ${ADD} { background: #ededee !important; color: #111113 !important; border-radius: 10px !important; }`),

  // 11. Billet : coins entaillés vers l'intérieur et lignes perforées.
  billet: S(`--i-bg:#0b0b0c; --i-card:#1c1c1f; --i-raise:#2b2b30; --i-line:#47474f; --i-soft:#adadb5;`, `
    & ${CARD}, & .v-tiles > * { --n: 15px; border-radius: 0 !important; box-shadow: none !important; background:
      radial-gradient(circle at 0 0, transparent var(--n), var(--i-card) calc(var(--n) + .7px)) 0 0 / 51% 51% no-repeat, radial-gradient(circle at 100% 0, transparent var(--n), var(--i-card) calc(var(--n) + .7px)) 100% 0 / 51% 51% no-repeat,
      radial-gradient(circle at 0 100%, transparent var(--n), var(--i-card) calc(var(--n) + .7px)) 0 100% / 51% 51% no-repeat, radial-gradient(circle at 100% 100%, transparent var(--n), var(--i-card) calc(var(--n) + .7px)) 100% 100% / 51% 51% no-repeat !important; }
    & .v-tiles > * { --n: 9px; --i-card: #2b2b30; }
    & .profile-banner { border-radius: 0 !important; -webkit-mask: radial-gradient(circle at 0 0, transparent 15px, #000 15.7px) 0 0 / 51% 51% no-repeat, radial-gradient(circle at 100% 0, transparent 15px, #000 15.7px) 100% 0 / 51% 51% no-repeat, radial-gradient(circle at 0 100%, transparent 15px, #000 15.7px) 0 100% / 51% 51% no-repeat, radial-gradient(circle at 100% 100%, transparent 15px, #000 15.7px) 100% 100% / 51% 51% no-repeat; }
    & ${HEAD} { font-size: 17px !important; font-weight: 700 !important; } & ${NUM} { font-weight: 700 !important; }
    ${ITEMS} { border-bottom: 2px dotted var(--i-line) !important; }
    & ${BARS} { height: 6px !important; border-radius: 0 !important; background: repeating-linear-gradient(90deg, var(--i-line) 0 2px, transparent 2px 6px) !important; }
    ${DONE} { border-radius: 3px !important; background: var(--i-accent) !important; }
    & .i42-ring circle { stroke-width: 6; } & .v-ring circle { stroke-width: 6; }
    & ${TOPB} { border: 1.5px dotted #5a5a63 !important; border-radius: 10px !important; background: #1c1c1f !important; }
    & ${ACTIVE}::after { border-radius: 12px !important; background: #1c1c1f !important; border: 1.5px dotted var(--i-accent); }
    & ${DATE} { border-radius: 0 !important; -webkit-mask: radial-gradient(circle at 0 50%, transparent 6px, #000 6.6px) 0 0 / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 6px, #000 6.6px) 100% 0 / 51% 100% no-repeat; }
    & .v-chips > * { background: transparent; border: 1.5px dotted var(--i-accent); border-radius: 8px; } & .i42-month > div:first-child { background: #1c1c1f !important; }
    & .i42-days span { border-radius: 4px; } & ${ADD} { background: transparent !important; border: 1.5px dotted var(--i-accent) !important; border-radius: 8px !important; }`),

  // 12. Plan : papier quadrillé, repères d'angle, remplissages hachurés.
  plan: S(`--i-bg:oklch(from var(--i-seed) .215 .028 h); --i-card:oklch(from var(--i-seed) .215 .028 h); --i-raise:oklch(from var(--i-seed) .3 .035 h); --i-line:oklch(from var(--i-seed) .42 .045 h); --i-soft:oklch(from var(--i-seed) .8 .03 h); --i-ink:#f3f8f8; --g:oklch(from var(--i-seed) .265 .034 h);
    background: linear-gradient(var(--g) 1px, transparent 1px) 0 0 / 22px 22px, linear-gradient(90deg, var(--g) 1px, transparent 1px) 0 0 / 22px 22px, var(--i-bg) !important;`, `
    & body { background: transparent !important; } & .main-navbar, & .main-left-navbar, & .main-navbar-logo { background: transparent !important; }
    & ${CARD} { --k: var(--i-ink); border-radius: 0 !important; box-shadow: none !important; outline: 1px solid var(--i-line); outline-offset: -1px; background:
      linear-gradient(var(--k) 0 0) 0 0 / 16px 2px, linear-gradient(var(--k) 0 0) 0 0 / 2px 16px, linear-gradient(var(--k) 0 0) 100% 0 / 16px 2px, linear-gradient(var(--k) 0 0) 100% 0 / 2px 16px,
      linear-gradient(var(--k) 0 0) 0 100% / 16px 2px, linear-gradient(var(--k) 0 0) 0 100% / 2px 16px, linear-gradient(var(--k) 0 0) 100% 100% / 16px 2px, linear-gradient(var(--k) 0 0) 100% 100% / 2px 16px, var(--i-card) !important; background-repeat: no-repeat !important; }
    & ${HEAD} { font-size: 16px !important; font-weight: 600 !important; } & ${NUM} { font-weight: 500 !important; }
    & ${BARS} { height: 13px !important; box-sizing: border-box; border: 1px solid var(--i-soft); border-radius: 0 !important; background: transparent !important; }
    ${DONE} { border-radius: 0 !important; background: repeating-linear-gradient(135deg, var(--i-accent) 0 2px, transparent 2px 5px) !important; }
    & .i42-line i, & .i42-skills i, & .v-bar i, & .i42-step.current > i::before { border-right: 2px solid var(--i-ink); }
    & .i42-ring circle, & .v-ring circle { stroke-width: 1.2; stroke: var(--i-soft); } & .i42-ring .on, & .v-ring .on { stroke: var(--i-accent) !important; stroke-width: 6; stroke-linecap: butt; }
    & ${TOPB} { border: 1px solid var(--i-line) !important; border-radius: 0 !important; background: var(--i-bg) !important; }
    & ${ACTIVE}::after { background: transparent !important; border: 1px solid var(--i-ink); border-radius: 0 !important; }
    & ${DATE} { background: transparent !important; border: 1px solid var(--d, var(--i-accent)); border-radius: 0 !important; } & ${DATE} > * { color: color-mix(in oklab, var(--d, var(--i-accent)) 60%, #fff) !important; }
    & .v-tiles > *, & .v-chips > * { background: transparent; border-radius: 0; box-shadow: inset 0 0 0 1px var(--i-soft); } & .v-tiles i { background: transparent; color: var(--i-accent); box-shadow: inset 0 0 0 1px var(--i-accent); border-radius: 0; }
    & .i42-days span:not(.on) { background: transparent; box-shadow: inset 0 0 0 .5px var(--i-line); } & .i42-days span { border-radius: 0; } & .i42-days span.today.today { box-shadow: inset 0 0 0 2px var(--i-ink); }
    ${ITEMS} { border-color: var(--i-line) !important; } & ${ADD} { background: transparent !important; box-shadow: inset 0 0 0 1px var(--i-soft) !important; border-radius: 0 !important; }
    & .profile-banner, & .v-photo, & .user-image, & .i42-friend-photo, & .i42-friend-photo img { border-radius: 0 !important; }`),

  // 13. Crépuscule : un grand dégradé derrière des cartes translucides.
  crepuscule: S(`--i-bg:transparent; --i-card:rgb(255 255 255 / .075); --i-raise:rgb(255 255 255 / .13); --i-line:rgb(255 255 255 / .13); --i-soft:rgb(255 255 255 / .74); --i-ink:#fff; --i-accent:oklch(from var(--i-seed) .84 min(c, .1) calc(h + 70));
    --a1: oklch(from var(--i-seed) .36 .07 h); --a2: oklch(from var(--i-seed) .29 .085 calc(h + 75)); --a3: oklch(from var(--i-seed) .2 .05 calc(h + 105));
    background: linear-gradient(165deg in oklab, var(--a1), var(--a2) 48%, var(--a3)) fixed !important;`, `
    & body { background: transparent !important; } & .main-navbar, & .main-left-navbar, & .main-navbar-logo { background: transparent !important; }
    & ${CARD} { background: var(--i-card) !important; border-radius: 20px !important; box-shadow: none !important; }
    & ${HEAD} { font-size: 18px !important; font-weight: 600 !important; }
    & ${BARS} { height: 8px !important; border-radius: 8px !important; background: rgb(255 255 255 / .14) !important; }
    ${DONE} { border-radius: 8px !important; background: linear-gradient(90deg, oklch(from var(--i-seed) .84 min(c, .1) h), oklch(from var(--i-seed) .8 .12 calc(h + 90))) !important; } & .i42-step.done > i { background: oklch(from var(--i-seed) .84 min(c, .1) h) !important; }
    & .i42-ring circle, & .v-ring circle { stroke: rgb(255 255 255 / .14) !important; } & .i42-ring circle.on, & .v-ring circle.on { stroke: var(--i-accent) !important; }
    & ${TOPB} { background: rgb(255 255 255 / .1) !important; border: 0 !important; border-radius: 20px !important; }
    & .main-left-navbar li a { color: rgb(255 255 255 / .8) !important; } & ${ACTIVE} { color: #fff !important; } & ${ACTIVE}::after { background: rgb(255 255 255 / .16) !important; border-radius: 18px !important; }
    & .event-metadata { background: transparent !important; } & ${DATE} { border-radius: 14px !important; background: rgb(255 255 255 / .92) !important; } & ${DATE} > * { color: color-mix(in oklab, var(--d, var(--i-accent)) 45%, #15131c) !important; }
    & .i42-days span:not(.on) { background: rgb(255 255 255 / .07); } & .i42-days .on { background: rgb(255 255 255 / calc(.2 + .7 * var(--i-hours, .5))); } & .i42-month > div:first-child { background: transparent !important; backdrop-filter: blur(14px); }
    & .v-chips > * { background: rgb(255 255 255 / .92); color: #1a1722 !important; font-weight: 600; } & .v-tiles i { background: #fff; color: #1a1722; } & ${ADD} { background: rgb(255 255 255 / .92) !important; color: #1a1722 !important; border-radius: 20px !important; }
    ${ITEMS} { border-color: rgb(255 255 255 / .12) !important; }`),

  // 14. Matrice : tout est fait de points, sur noir pur.
  matrice: S(`--i-bg:#000; --i-card:#0d0d0e; --i-raise:#2a2a2d; --i-line:#2a2a2d; --i-soft:#a9a9af; --i-ink:#fff;
    background: radial-gradient(circle, #242427 1px, transparent 1.4px) 0 0 / 14px 14px, #000 !important;`, `
    & body { background: transparent !important; } & .main-navbar, & .main-left-navbar, & .main-navbar-logo { background: transparent !important; }
    & ${CARD} { background: var(--i-card) !important; border-radius: 28px !important; box-shadow: inset 0 0 0 1px #232326 !important; }
    & ${HEAD} { font-size: 16px !important; font-weight: 500 !important; } & ${NUM} { font-weight: 400 !important; letter-spacing: -.03em; } & .i42-ring strong { font-size: 46px; } & .i42-title { font-size: 25px; } & .v-ring strong { font-weight: 400 !important; }
    & ${BARS} { height: 9px !important; border-radius: 0 !important; background: #303034 !important; -webkit-mask: radial-gradient(circle, #000 3.1px, transparent 3.6px) 0 0 / 9px 9px repeat-x; }
    ${DONE} { border-radius: 0 !important; background: #fff !important; } & .i42-step.current > i::before, & .i42-line i { background: var(--i-accent) !important; }
    & .i42-ring circle, & .v-ring circle { stroke-width: 5; stroke: #303034 !important; } & .i42-ring circle.on, & .v-ring circle.on { stroke: #fff !important; stroke-linecap: butt; } & :is(.i42-ring, .v-ring) svg { -webkit-mask: repeating-conic-gradient(#000 0 4.5deg, transparent 4.5deg 9deg); }
    & ${TOPB} { background: #0d0d0e !important; border: 1px solid #2c2c30 !important; border-radius: 22px !important; }
    & ${ACTIVE}::after { background: #fff !important; border-radius: 50% !important; inset: 12px 11px; } & ${ACTIVE} { color: #000 !important; }
    & ${DATE} { background: transparent !important; } & ${DATE} > * { color: #fff !important; } & ${DATE} .date-day { font-size: 30px !important; line-height: 30px !important; font-weight: 400 !important; color: var(--d, var(--i-accent)) !important; }
    ${ITEMS} { border-bottom: 2px dotted #35353a !important; }
    & .i42-days span { border-radius: 50%; } & .i42-days span:not(.on) { background: #1a1a1c; } & .i42-month > div:first-child { background: #0d0d0e !important; }
    & .v-tiles > * { border-radius: 20px; background: #1a1a1c; } & .v-tiles i { border-radius: 50%; background: #fff; color: #000; } & .v-chips > * { background: #fff; color: #000 !important; } & ${ADD} { border-radius: 20px !important; background: #fff !important; color: #000 !important; }`),
};

const LAST = ' & :is(.event-item, .project-item, .achievement-item):not(:has(~ :is(.event-item, .project-item, .achievement-item))) { border-bottom-color: transparent !important; }';
const BANNER = ' & .profile-banner.profile-banner :is(.i42-line, .v-bar) { background: rgb(255 255 255 / .28) !important; }';
for (const k of ['billet', 'matrice']) module.exports[k] = module.exports[k].replace(/\}\s*$/, LAST + ' }');
for (const k of ['suisse', 'porcelaine']) module.exports[k] = module.exports[k].replace(/\}\s*$/, BANNER + ' }');
module.exports.porcelaine = module.exports.porcelaine.replace(/\}\s*$/, ' & .profile-banner.profile-banner :is(.i42-line, .v-bar) i { background: #fff !important; } }');
for (const k of ['suisse', 'appareil', 'porcelaine']) module.exports[k] = module.exports[k].replace(/\}\s*$/, ' & #iconbroad svg { filter: invert(1); } }');
module.exports.crepuscule = module.exports.crepuscule.replace(/\}\s*$/, ' & .i42-days .on { background: rgb(255 255 255 / calc(.16 + .3 * var(--i-hours, .5))); } }');
