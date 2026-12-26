// Fonds vivants : les scènes. Ciel du jour, jeu de la vie, pluie de code. La toile vient de bg-lines.js.
(() => {
  const I42 = globalThis.I42;
  const { fx, bgMath: { random, light, contrast, sky, shade, life } } = I42;
  const { backdrop } = fx;
  const FPS = 24;

  // ---------- Ciel : la teinte suit l'heure réelle ----------
  const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  const night = (hour) => hour < 6.5 || hour > 20;
  function drawSky(s) {
    const { ctx, w, h, t, pen } = s, hour = hourNow();
    // La clarté du fond du style, à peine déplacée : assez pour voir la teinte, pas assez pour gêner la lecture.
    const bg = pen.rgb("bg"), room = Math.min(1.2, Math.max(1, contrast(pen.rgb("soft"), bg) / 4.8));
    const wanted = s.light ? (light(bg) + 0.05) / room - 0.05 : (light(bg) + 0.05) * room - 0.05;
    const fill = ctx.createLinearGradient(0, 0, 0, h);
    sky(hour).forEach((color, i) => fill.addColorStop(i, `rgb(${shade(color, wanted).join(" ")} / .85)`));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, w, h);
    s.drawn = t;
    if (night(hour)) {
      const r = random(4);
      for (let i = 0; i < 150; i++) {
        ctx.fillStyle = pen.dot("ink", (0.4 + r() * 0.6) * (0.75 + 0.25 * Math.sin(t * 0.7 + i)));
        ctx.beginPath();
        ctx.arc(r() * w, r() * h, 0.6 + r() * 0.8, 0, 7);
        ctx.fill();
      }
      return;
    }
    // Le soleil : un simple disque, plus haut à midi.
    const day = (hour - 6.5) / 13.5;
    ctx.fillStyle = pen("accent", 0.6);
    ctx.beginPath();
    ctx.arc(w * (0.04 + day * 0.92), h * (0.72 - Math.sin(day * Math.PI) * 0.56), 30, 0, 7);
    ctx.fill();
  }
  // De nuit, les étoiles scintillent à peine ; de jour, une image par minute suffit.
  const skyMoves = (s) => s.t - (s.drawn ?? 0) > (night(hourNow()) ? 0.12 : 60);

  // ---------- Jeu de la vie : la souris sème des cellules ----------
  const CELL = 11, TURN = 0.7, FADE = 0.45;
  function sow(s, count, side) {
    for (let n = 0; n < count; n++) {
      const x = Math.floor(Math.random() * s.nx), y = Math.floor(Math.random() * s.ny);
      for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) if (Math.random() < 0.35) s.grid[((y + j) % s.ny) * s.nx + ((x + i) % s.nx)] = 1;
    }
  }
  function placeCells(s) {
    const nx = Math.ceil(s.w / CELL), ny = Math.ceil(s.h / CELL);
    if (s.nx === nx && s.ny === ny) return;
    const r = random(12);
    let grid = new Uint8Array(nx * ny).map(() => (r() < 0.2 ? 1 : 0));
    for (let i = 0; i < 12; i++) grid = life(grid, nx, ny); // le premier semis est du bruit : on le laisse prendre forme
    Object.assign(s, { nx, ny, grid, before: grid, turned: s.t, still: false });
  }
  function turnCells(s) {
    const { mouse, nx, ny } = s;
    if (s.t - s.turned > TURN) {
      s.before = s.grid;
      s.grid = life(s.grid, nx, ny);
      if (mouse.on > 0.5) {
        const i = Math.floor(mouse.x / CELL), j = Math.floor(mouse.y / CELL);
        if (i !== s.seen?.[0] || j !== s.seen?.[1]) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [1, -1]]) s.grid[((j + b + ny) % ny) * nx + ((i + a + nx) % nx)] = 1;
        s.seen = [i, j];
      }
      let alive = 0;
      for (const cell of s.grid) alive += cell;
      if (alive < nx * ny * 0.05) sow(s, 3, 9);
      Object.assign(s, { turned: s.t, still: false });
    }
    if (s.still) return false; // entre deux tours, rien ne bouge
    s.still = s.t - s.turned > FADE;
  }
  function cells({ ctx, nx, ny, grid, before, turned, t, pen }) {
    const part = Math.min(1, (t - turned) / FADE);
    const [stay, born, gone] = [new Path2D(), new Path2D(), new Path2D()];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const at = j * nx + i;
      if (grid[at] || before[at]) (grid[at] ? (before[at] ? stay : born) : gone).rect(i * CELL + 1.5, j * CELL + 1.5, CELL - 3, CELL - 3);
    }
    for (const [path, name, force] of [[stay, "ink", 0.45], [gone, "ink", 0.45 * (1 - part)], [born, "accent", 0.8 * part]]) { ctx.fillStyle = pen(name, force); ctx.fill(path); }
  }

  // ---------- Pluie de code : chaque colonne écrit une ligne de C, de haut en bas ----------
  const LINES = ["while(*s++)", "return(0);", "int main(void)", "malloc(42);", "free(ptr);", "if(!str)", "*dst=*src;", "#include<unistd.h>", "write(1,&c,1);", "char**argv", "i=-1;", "node->next", "sizeof(int)", "NULL;}"];
  const WIDE = 26, TALL = 16, TAIL = 6; // colonnes, lignes, nuances de la traîne
  const GLYPHS = [...new Set(LINES.join(""))];
  // Les caractères sont dessinés une fois par couleur, puis recopiés : écrire du texte à chaque image coûterait bien plus.
  function letters({ pen, ctx }) {
    const ratio = ctx.getTransform().a, node = document.createElement("canvas"), pencil = node.getContext("2d");
    Object.assign(node, { width: GLYPHS.length * TALL * ratio, height: (TAIL + 1) * TALL * ratio });
    pencil.scale(ratio, ratio);
    pencil.font = "13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    pencil.textAlign = "center";
    pencil.textBaseline = "middle";
    for (let row = 0; row <= TAIL; row++) {
      pencil.fillStyle = row ? pen("accent", 1 - (row - 1) / TAIL) : pen("ink");
      GLYPHS.forEach((glyph, i) => pencil.fillText(glyph, (i + 0.5) * TALL, (row + 0.5) * TALL));
    }
    return { node, ratio, pen };
  }
  const placeRain = (s) => {
    s.columns = Array.from({ length: Math.ceil(s.w / WIDE) }, (_, i) => {
      const r = random(i + 3);
      return { x: i * WIDE + (WIDE - TALL) / 2, speed: 2 + r() * 4, tail: 10 + Math.floor(r() * 12), start: r() * 90, line: [...LINES[Math.floor(r() * LINES.length)], " "].map((c) => GLYPHS.indexOf(c)) };
    });
    s.sheet = null;
  };
  const headOf = ({ start, speed, tail }, s) => Math.floor((start + s.t * speed) % (s.h / TALL + tail));
  function rainMoves(s) {
    const heads = s.columns.map((column) => headOf(column, s)).join();
    if (heads === s.heads) return false;
    s.heads = heads;
  }
  function rain(s) {
    if (s.sheet?.pen !== s.pen) s.sheet = letters(s);
    const { ctx, h } = s, { node, ratio } = s.sheet, side = TALL * ratio;
    for (const column of s.columns) {
      const head = headOf(column, s);
      for (let j = 0; j < column.tail; j++) {
        const row = head - j, glyph = column.line[row % column.line.length];
        if (row < 0 || row * TALL > h || glyph < 0) continue;
        ctx.drawImage(node, glyph * side, (j ? 1 + Math.floor((j / column.tail) * TAIL) : 0) * side, side, side, column.x, row * TALL, TALL, TALL);
      }
    }
  }

  fx.add("bg", {
    ciel: backdrop({ fps: 10, step: skyMoves, draw: drawSky }),
    vie: backdrop({ fps: FPS, setup: placeCells, step: turnCells, draw: cells }),
    pluie: backdrop({ fps: 12, setup: placeRain, step: rainMoves, draw: rain }),
  }, ["bgColor"]);
})();
