// Les effets : la liste de ce qu'on peut choisir, partagée par les pages de l'intra et le popup.
// Un seul choix par famille, « » pour aucun. Réglage enregistré : fx = { bg: "neige", bgColor: "#3b82e0", bgSpeed: 150, … } ; les détails sont dans clean.js.
// Le nom des choix est posé sur <html> (data-i42-fx="bg-neige …") par core/live.js : les feuilles de styles/effects/ s'en servent.
// Noms en anglais, comme les pages de l'intra. Un choix : [nom, nom anglais, groupe] ; la galerie range les choix par groupe.
(() => {
  // { Groupe: "nom:Name, nom:Name" } ; le choix vide vient toujours en premier.
  const list = (none, groups) => [["", none], ...Object.entries(groups).flatMap(([group, words]) => words.split(", ").map((word) => [...word.split(":"), group]))];

  // Les designs en 3D (effects/signature/), chacun en cadre et en arrivée. Ceux de THEMES ont aussi leur bannière.
  const THEMES = "papier:Crumpled paper, kintsugi:Golden repair, papillons:Morpho, dragon:Dragon, eclats:Frozen time, deferlante:Breaker, armure:Exo-armour, kitsune:Kitsune, anime:Anime, manga:Manga, baleine:Sky whale, phenix:Phoenix, sakura:Sakura, koi:Koi, oni:Oni";
  const SIGNATURES = `${THEMES}, singularite:Black hole, mercure:Liquid metal, brasier:Blaze, cristal:Crystal, reacteur:Reactor`;
  globalThis.I42_FX = [
    { key: "bg", en: "Living background", hint: "Moves behind your cards and takes your colour", options: list("None", {
      Nature: "ciel:Sky of the day, saisons:Season, neige:Snow, averse:Rain, orage:Storm, brume:Mist, aurore:Northern lights, lucioles:Fireflies, petales:Petals, feuilles:Falling leaves, poissons:Koi pond, ondes:Ripples",
      Space: "constellation:Constellation, voyage:Star travel, nebuleuse:Nebula, orbites:Orbits",
      Shapes: "courants:Currents, aimant:Magnetic dots, niveaux:Contour lines, soie:Silk, bulles:Bubbles, lave:Lava lamp, facettes:Facets, hexagones:Hexagons",
      Code: "pluie:Code rain, vie:Game of life, circuit:Circuit, grille:Neon grid, briques:Falling bricks",
    }) },
    { key: "cover", en: "Banner", hint: "Drawn from your login, projects or logtime, or simply alive", options: list("None", {
      "In 3D": THEMES,
      Landscapes: "heure:Your hour, saisons:Season, montagnes:Mountains, ocean:Under the sea, foret:Night forest, desert:Desert, volcan:Volcano, pluie:Rainy city, planetes:Planets, vagues:Waves, synthwave:Sunset drive",
      Lights: "aurore:Aurora, etoiles:Night sky, nebuleuse:Nebula, feux:Fireworks, lave:Lava lamp, encre:Ink in water, rubans:Ribbons",
      Machines: "circuit:Circuit, matrice:Code rain, egaliseur:Equalizer, mosaique:Mosaic, arcade:Arcade, drapeau:Coalition flag",
      "About you": "cretes:Ridges, signature:Signature, ville:City, astres:Project sky, billet:Boarding pass, spectre:Spectrum, code:Source code, trame:Halftone, pochoir:Stencil",
    }) },
    { key: "frame", en: "Picture frame", hint: "Around your profile picture", options: list("None", {
      "In 3D": SIGNATURES,
      Flat: "chat:Cat ears, couronne:Crown, flammes:Flames, lauriers:Laurels, orbite:Orbit, neon:Neon, arcenciel:Rainbow, radar:Radar, niveau:Level ring, viseur:Viewfinder, hexagone:Hexagon, timbre:Stamp, disque:Record, blason:Crest, engrenage:Gear, polaroid:Instant photo, ecran:Old screen, pixel:Pixel",
    }) },
    { key: "name", en: "Your name", hint: "Always stays readable", options: list("None", {
      Materials: "or:Gold, chrome:Chrome, glace:Ice, feu:Fire, liquide:Liquid, craie:Chalk",
      Lights: "neon:Neon, degrade:Moving colours, arcenciel:Rainbow, etincelles:Sparkles, balayage:Light sweep",
      Letters: "graisse:Living weight, vague:Wave, frappe:Typing, volets:Flaps, decode:Decoding, glitch:Glitch, marqueur:Marker, evide:Outlined, decale:Offset, ombre:Long shadow, tampon:Stamp",
    }) },
    { key: "arrive", en: "Arrival", hint: "Plays once when someone opens your profile", options: list("None", {
      "In 3D": SIGNATURES,
    }) },
    { key: "hover", en: "Pointing at a card", hint: "When the mouse is over a card", options: list("None", {
      Moves: "lever:Lift, attire:Attraction, inclinaison:Tilt, rebond:Bounce, coin:Page corner",
      Light: "estompe:Fade the others, reflet:Shine, projecteur:Spotlight, neon:Neon, bord:Living edge, trace:Drawn outline, encre:Ink, ondes:Ripples, scanner:Scanner",
    }) },
    { key: "mouse", en: "Trail and clicks", hint: "Never in the way of a link", options: list("None", {
      Trails: "anneau:Dot and ring, trainee:Trail, ruban:Ribbon, arcenciel:Rainbow, reticule:Crosshair, encre:Ink, pixels:Pixels, chiffres:Digits, feu:Fire, fumee:Smoke, etoiles:Stardust, flocons:Snowflakes, bulles:Bubbles, petales:Petals",
      Clicks: "cercles:Circles, traits:Sparks, coeurs:Hearts, confettis:Confetti, eclairs:Lightning",
    }) },
    { key: "cursor", en: "Pointer", hint: "The shape of your pointer", options: list("Normal", {
      Simple: "fleche:Arrow, pointe:Blade, pixel:Pixel, rond:Dot, croix:Cross, main:Hand",
      Objects: "crayon:Pencil, epee:Sword, baguette:Wand, fusee:Rocket, plume:Feather, manette:Gamepad, diamant:Diamond",
      Fun: "eclair:Bolt, coeur:Heart, etoile:Star, lune:Moon, flamme:Flame, patte:Paw, fantome:Ghost, canard:Duck",
    }) },
  ];

  // Propres à chaque carte (board/panel-card.js), pas des effets de la page.
  globalThis.I42_BARS = list("Style's own", {
    Simple: "regle:Ruler, escalier:Stairs, chevrons:Chevrons, trame:Halftone, crayon:Pencil, pixels:Pixels, sucre:Candy cane",
    Moving: "liquide:Liquid, onde:Sound wave, vu:VU meter, feu:Fire, arcenciel:Rainbow, neon:Neon, eclair:Electric, etoiles:Stars, serpent:Snake, fusee:Rocket, coeurs:Hearts",
  });
  globalThis.I42_EDGES = list("Style's own", {
    Simple: "none:None, thin:Thin, thick:Thick, double:Double, dashed:Dashed, glow:Glow, coins:Corners, degrade:Gradient, couture:Stitches, pixel:Pixel, esquisse:Hand-drawn, vague:Wavy, ruban:Tape, crans:Notched, deco:Art deco",
    Moving: "tournant:Running light, arcenciel:Rainbow, pulse:Pulse, fourmis:Marching dashes, neon:Neon tube, electrique:Electric, ampoules:Light bulbs, feu:Fire, givre:Frost, scanner:Scanner, lierre:Ivy, etoiles:Stars",
  });
  globalThis.I42_MOTIFS = list("None", {
    Patterns: "points:Dots, quadrillage:Grid, rayures:Stripes, damier:Checkers, vagues:Waves, triangles:Triangles, hexagones:Hexagons, topo:Contour lines, circuit:Circuit, memphis:Confetti, feuillage:Leaves, terrazzo:Terrazzo",
    Moving: "aurore:Aurora, etoiles:Stars, bulles:Bubbles, neige:Snow, pluie:Code rain, houle:Swell, lave:Lava, braises:Embers, rayons:Rays, lucioles:Fireflies",
  });
})();

// La forme de la photo, sur la carte de profil. Dessinées dans styles/board/photo-shape.css.
globalThis.I42_SHAPES = [["", "Layout's own"], ["circle", "Circle"], ["soft", "Rounded"], ["square", "Square"], ["portrait", "Portrait"], ["arch", "Arch"], ["hexagon", "Hexagon"], ["leaf", "Leaf"]];
