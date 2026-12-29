// Signature « Frozen time » : la matière. Du verre noir épais, poli dehors, cassé dedans ; une lumière blanche était enfermée au cœur.
// Plus le verre est épais devant elle, plus elle rougit, puis s'éteint. Les éclats sont de vrais solides : un Voronoï en 3D, taillé plan par plan,
// aux cassures creusées en coquille comme celles de l'obsidienne. Deux voisins partagent la même surface : ils se referment exactement.
(() => {
  const I42 = globalThis.I42;
  const dice = (seed) => { let n = seed; return () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = long(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const middle = (list) => { const c = [0, 0, 0]; for (const p of list) for (let k = 0; k < 3; k++) c[k] += p[k] / list.length; return c; };

  // ---------- Tailler ----------
  const box = ([x, y, z], [X, Y, Z]) => { const p = (i) => [i & 1 ? X : x, i & 2 ? Y : y, i & 4 ? Z : z]; return [[[-1, 0, 0], 0, 2, 6, 4], [[1, 0, 0], 1, 3, 7, 5], [[0, -1, 0], 0, 1, 5, 4], [[0, 1, 0], 2, 3, 7, 6], [[0, 0, -1], 0, 1, 3, 2], [[0, 0, 1], 4, 5, 7, 6]].map(([n, ...at]) => ({ n, pts: at.map(p), kind: 1, who: -1 })); };
  // Garde ce qui est derrière le plan (n, d) ; la coupe devient une nouvelle face.
  function cut(faces, n, d, kind, who) {
    if (!faces.some((f) => f.pts.some((p) => dot(n, p) > d + 1e-7))) return faces;
    const out = [], rim = [];
    for (const f of faces) {
      const next = [], { pts } = f;
      for (let k = 0; k < pts.length; k++) {
        const a = pts[k], b = pts[(k + 1) % pts.length], u = dot(n, a) - d, v = dot(n, b) - d;
        if (u <= 0) next.push(a);
        if (u <= 0 !== v <= 0) { const q = add(a, sub(b, a), u / (u - v)); next.push(q); if (!rim.some((r) => Math.abs(r[0] - q[0]) + Math.abs(r[1] - q[1]) + Math.abs(r[2] - q[2]) < 1e-6)) rim.push(q); }
      }
      if (next.length > 2) out.push({ ...f, pts: next });
    }
    if (rim.length > 2) {
      const c = middle(rim), x = unit(cross(n, Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0])), y = cross(n, x), turn = (p) => { const q = sub(p, c); return Math.atan2(dot(q, y), dot(q, x)); };
      out.push({ n, pts: rim.map((p) => [turn(p), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p), kind, who });
    }
    return out;
  }
  // Les cellules de Voronoï des graines. skin(graine) : les plans polis [n, d] à ajouter. around : le voisin répété (un anneau se referme).
  function* cells(seeds, reach, skin, copies = (s) => [s]) { // une étape par cellule
    const all = seeds.flatMap((s, i) => copies(s).map((at, k) => ({ at, i, k }))), out = [];
    for (const [i, s] of seeds.entries()) {
      yield;
      let faces = box(add(s, [-reach, -reach, -reach]), add(s, [reach, reach, reach]));
      for (const [n, d] of skin(s)) faces = cut(faces, n, d, 0, -1);
      const near = all.map((o) => ({ ...o, far: long(sub(o.at, s)) })).filter((o) => o.far > 1e-9 && o.far < reach * 2).sort((a, b) => a.far - b.far);
      let most = 1e9;
      near.forEach((o, k) => {
        if (o.far > most * 2 || !faces.length) return;
        const n = unit(sub(o.at, s)); faces = cut(faces, n, dot(n, s) + o.far / 2, 1, o.i);
        if (k % 4 === 3) most = Math.max(0, ...faces.flatMap((f) => f.pts.map((p) => long(sub(p, s)))));
      });
      if (faces.length > 3) out.push({ i, seed: s, faces });
    }
    return out;
  }

  // ---------- Le relief d'une cassure ----------
  // Une houle douce, la même pour deux voisins : les arêtes ondulent au lieu d'être droites.
  const swell = (p, size) => { const [x, y, z] = [p[0] / size, p[1] / size, p[2] / size]; return [Math.sin(y * 2.1 + z * 1.3 + 0.7) + 0.6 * Math.sin(z * 4.3 - x * 3.1 + 2) + 0.3 * Math.sin(y * 9.1 + x * 7.3), Math.sin(z * 2.3 + x * 1.7 + 4) + 0.6 * Math.sin(x * 4.7 - y * 2.9 + 1) + 0.3 * Math.sin(z * 8.7 + y * 6.9), Math.sin(x * 1.9 + y * 2.2 + 2.2) + 0.6 * Math.sin(y * 3.9 - z * 3.7 + 5) + 0.3 * Math.sin(x * 9.7 + z * 7.1)]; };
  const pair = (a, b) => { const x = Math.sin(Math.min(a, b) * 12.9898 + Math.max(a, b) * 78.233) * 43758.5453; return x - Math.floor(x); };

  // Une facette polie, coupée en tranches le long de l'anneau : elle s'enroule sans angle.
  function strips(f, wide) {
    const xs = f.pts.map((p) => p[0]), low = Math.min(...xs), many = Math.ceil((Math.max(...xs) - low) / wide), out = [];
    const half = (pts, x, way) => pts.flatMap((a, k) => { const b = pts[(k + 1) % pts.length], u = (a[0] - x) * way, v = (b[0] - x) * way; return [...(u <= 0 ? [a] : []), ...(u * v < 0 ? [add(a, sub(b, a), u / (u - v))] : [])]; });
    for (let i = 0; i < many; i++) { let { pts } = f; if (i) pts = half(pts, low + i * wide, -1); if (i + 1 < many) pts = half(pts, low + (i + 1) * wide, 1); if (pts.length > 2) out.push({ ...f, pts }); }
    return out;
  }
  // Un maillage en construction. aPos : place, éclats assemblés ; aRip : depuis le point d'impact de la cassure ; aInfo : cassure ou poli, distance à l'arête, numéro de l'éclat, hasard de la face.
  function build() {
    const pos = [], normal = [], rip = [], info = [], index = [], table = [];
    // step : longueur d'un petit côté ; rings : couronnes d'une arête au milieu ; wave : force de la houle ; bowl : creux de la coquille ; warp : passe du dessin à plat à la forme finale.
    function piece({ i, faces, seed }, more, { step, rings = [1, 0.8, 0.4], wave = 0, size = 1, bowl = 0.12, warp = (p) => p, polish, slice = 0, hold = () => 1, all = faces }) {
      const id = table.length / 3, every = [];
      for (const f of all) f.d = dot(f.n, f.pts[0]);
      for (const f of faces.flatMap((f) => (slice && !f.kind ? strips(f, slice) : [f]))) {
        const rim = [], smooth = [], crowns = f.kind ? rings : [1], others = all.filter((g) => g.n !== f.n && (f.kind || g.kind)).map((g) => [g, Math.sqrt(Math.max(0.05, 1 - dot(f.n, g.n) ** 2))]);
        const edge = (p) => others.reduce((least, [g, sin]) => Math.min(least, (g.d - dot(g.n, p)) / sin), 9); // jusqu'à la cassure la plus proche : deux facettes polies n'ont pas d'arête entre elles
        f.pts.forEach((a, k) => { const b = f.pts[(k + 1) % f.pts.length], n = Math.max(1, Math.ceil(long(sub(b, a)) / step)); for (let j = 0; j < n; j++) rim.push(add(a, sub(b, a), j / n)); });
        const c = middle(rim), m = rim.length, small = Math.min(...f.pts.map((a, k) => { const b = f.pts[(k + 1) % f.pts.length], e = sub(b, a); return long(cross(sub(c, a), e)) / (long(e) || 1); }));
        const chance = f.kind ? pair(i, f.who + 1.7) : 0.5, side = i < f.who ? 1 : -1, start = pos.length / 3, turn = Math.floor(chance * m), hit = add(c, sub(rim[turn], c), 1.15);
        const put = (p, s) => {
          let q = f.kind ? add(p, f.n, side * bowl * small * (chance - 0.28) * 1.5 * (1 - s * s)) : p; // la coquille : creuse d'un côté, bombée de l'autre
          if (wave) q = add(q, swell(q, size), wave * hold(p)); // rien ne bouge sur le poli : il reste parfait
          if (!f.kind && polish) smooth.push(polish(q)); q = warp(q, f.kind); every.push(q); pos.push(...q); normal.push(0, 0, 0); info.push(f.kind, Math.max(0, edge(p)), id, chance);
          rip.push(...sub(q, warp(hit, f.kind)));
        };
        for (const s of crowns) for (const p of rim) put(add(c, sub(p, c), s), s);
        put(c, 0);
        const center = start + crowns.length * m, tri = (a, b, d) => {
          index.push(a, b, d);
          const P = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], n = cross(sub(P(b), P(a)), sub(P(d), P(a)));
          for (const v of [a, b, d]) for (let k = 0; k < 3; k++) normal[v * 3 + k] += n[k];
        };
        for (let r = 0; r < crowns.length; r++) for (let k = 0; k < m; k++) { const a = start + r * m + k, b = start + r * m + (k + 1) % m; if (r + 1 < crowns.length) { tri(a, b, a + m); tri(b, b + m, a + m); } else tri(a, b, center); }
        // Vers l'extérieur, et lisse sur le poli.
        const mid = [pos[center * 3], pos[center * 3 + 1], pos[center * 3 + 2]], heart = warp(seed, 1), out = dot([normal[center * 3], normal[center * 3 + 1], normal[center * 3 + 2]], sub(mid, heart)) < 0 ? -1 : 1;
        for (let v = start; v <= center; v++) {
          let n = smooth[v - start] ?? unit([normal[v * 3] * out, normal[v * 3 + 1] * out, normal[v * 3 + 2] * out]);
          if (!(long(n) > 0.5)) n = f.n; // un triangle écrasé n'a pas de direction : sans ça, un pixel sans valeur noircit toute l'image
          normal[v * 3] = n[0]; normal[v * 3 + 1] = n[1]; normal[v * 3 + 2] = n[2];
        }
      }
      const c = middle(every), wide = Math.max(...every.map((p) => long(sub(p, c))));
      table.push([...c, wide], ...more(c, wide, id));
      return id;
    }
    // Répète des formes toutes faites : put(i) rend { at, size, go, turn }.
    function scatter(forms, many, put) {
      const parts = forms.map((f) => f.arrays());
      for (let i = 0; i < many; i++) {
        const part = parts[i % parts.length], { at, size, go, turn } = put(i), first = pos.length / 3, [p, n, r, f] = [part.aPos[1], part.aNormal[1], part.aRip[1], part.aInfo[1]];
        for (let v = 0; v < p.length; v += 3) { pos.push(p[v] * size + at[0], p[v + 1] * size + at[1], p[v + 2] * size + at[2]); normal.push(n[v], n[v + 1], n[v + 2]); rip.push(r[v] * size, r[v + 1] * size, r[v + 2] * size); }
        for (let v = 0; v < f.length; v += 4) info.push(f[v], f[v + 1] * size, table.length / 3, f[v + 3]);
        for (const v of part.index[1]) index.push(v + first);
        table.push([...at, -size], go, turn); // une taille négative : un éclat libre, qui ne reprendra pas de place dans la page
      }
      return this;
    }
    return { piece, scatter, table, get count() { return table.length / 3; },
      arrays: () => ({ index: [1, new Uint32Array(index)], aPos: [3, new Float32Array(pos)], aNormal: [3, new Float32Array(normal)], aRip: [3, new Float32Array(rip)], aInfo: [4, new Float32Array(info)] }) };
  }
  // Un petit éclat libre : une boîte allongée, tranchée au hasard. shape : [longueur, largeur, épaisseur].
  function splinter(roll, at, size, shape, id) {
    const away = () => unit([roll() - 0.5, roll() - 0.5, roll() - 0.5]), [x, y] = [away(), away()], z = unit(cross(x, y)), w = cross(z, x), axes = [x, w, z];
    let faces = box([-1, -1, -1], [1, 1, 1]).map((f) => ({ ...f, who: 1 + Math.floor(roll() * 900) }));
    for (let k = 0; k < 7; k++) { const n = away(); faces = cut(faces, n, 0.34 + roll() * 0.42, 1, 1 + Math.floor(roll() * 900)); }
    const place = (p) => add(add(add(at, axes[0], p[0] * size * shape[0]), axes[1], p[1] * size * shape[1]), axes[2], p[2] * size * shape[2]);
    return { i: id, seed: at, faces: faces.map((f) => { const pts = f.pts.map(place), m = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))), n = dot(m, sub(pts[0], at)) < 0 ? m.map((v) => -v) : m; return { ...f, pts, n }; }) };
  }
  // Les fiches des éclats (trois lignes de quatre nombres chacun), lues par la carte graphique.
  const WIDE = 1536;
  function sheet(G, table) {
    const { gl } = G, high = Math.ceil(table.length / WIDE), data = new Float32Array(WIDE * high * 4), tex = gl.createTexture();
    table.forEach((row, i) => data.set(row, i * 4));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, WIDE, high, 0, gl.RGBA, gl.FLOAT, data);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    return { tex };
  }

  // ---------- En mouvement ----------
  // fly() place un éclat : sa position, son axe et son angle.
  const VERTEX = (fly) => /* glsl */ `precision highp sampler2D; precision highp int;
in vec3 aPos, aNormal, aRip; in vec4 aInfo;
uniform vec2 uRes; uniform vec3 uSpot; uniform float uT, uP; uniform vec2 uLook; uniform sampler2D uTable;
out vec3 vAt, vNormal, vRip, vHome; out vec4 vInfo; out vec4 vMore;
vec4 row(int i) { return texelFetch(uTable, ivec2(i % ${WIDE}, i / ${WIDE}), 0); }
vec3 spin(vec3 p, vec3 a, float r) { float c = cos(r), s = sin(r); return p * c + cross(a, p) * s + a * dot(a, p) * (1. - c); }
${fly}
void main() {
  int i = int(aInfo.z + .5) * 3; vec4 a = row(i), b = row(i + 1), c = row(i + 2); vec3 at, axis; float angle, grow = 1.; vMore = vec4(0);
  fly(a, b, c, at, axis, angle, grow, vMore);
  vec3 p = at + spin((aPos - a.xyz) * grow, axis, angle), n = spin(aNormal, axis, angle), r = spin(aRip, axis, angle);
  vInfo = aInfo; vHome = aPos; look(p, n, r, gl_Position); vAt = p; vNormal = n; vRip = r;
}`;

  // ---------- Le verre ----------
  const LIGHT = /* glsl */ `// Un nombre invalide noircirait toute l'image par le halo : on le reconnaît à ses bits.
float sane(float x) { return (floatBitsToUint(x) & 0x7f800000u) == 0x7f800000u ? 0. : x; }
vec3 sane(vec3 c) { return vec3(sane(c.r), sane(c.g), sane(c.b)); }
// La lumière du cœur à travers x épaisseurs de verre : blanche, ambre, rouge, une traîne violette, puis rien.
vec3 through(float x) { x = max(x, 0.); vec3 t = uTint.rgb / max(max(uTint.r, max(uTint.g, uTint.b)), .02), own = exp(-vec3(.42, 1.30, 2.9) * x) + vec3(.045, 0., .085) * x * x * exp(-1.25 * x); return mix(own, exp(-(.35 - log(clamp(t, .05, 1.)) * 1.1) * x), uTint.a); }
`;
  const GLASS = /* glsl */ `
in vec3 vAt, vNormal, vRip, vHome; in vec4 vInfo; in vec4 vMore; out vec4 o; uniform vec2 uLook;
${LIGHT}// Le plateau de tournage : noir, une grande boîte à lumière en haut à gauche, un ruban froid à droite, un fil derrière.
float pane(vec3 d, vec3 to, vec3 side, vec2 size, float soft) { float f = max(dot(d, to), .02); vec3 x = normalize(cross(side, to)), y = cross(to, x); vec2 q = abs(vec2(dot(d, x), dot(d, y)) / f) - size; return smoothstep(soft, -soft, max(q.x, q.y)); }
vec3 stage(vec3 d, float rough) {
  float s = .025 + rough * 1.1; d.xz = rot(uLook.x * .5) * d.xz; d.yz = rot(uLook.y * .35) * d.yz;
  vec3 c = mix(vec3(.004, .005, .008), vec3(.020, .024, .032), smoothstep(-.6, .9, d.y));
  float bay = pane(d, normalize(vec3(-.52, .72, .46)), vec3(0, 1, 0), vec2(.50, .012), s * .5); // la barre qui coupe la boîte en deux
  float key = pane(d, normalize(vec3(-.52, .72, .46)), vec3(0, 1, 0), vec2(.52, .30), s); c += vec3(.92, 1.02, 1.16) * key * (1. - bay * .8 * step(rough, .02)) * (.7 + 3.4 * pow(max(0., dot(d, normalize(vec3(-.52, .72, .46)))), 14.) + 1.2 * d.y) / (1. + rough * 5.);
  c += vec3(.62, .80, 1.15) * pane(d, normalize(vec3(.90, .12, .30)), vec3(0, 1, 0), vec2(.075, .85), s * .8) * 1.9 / (1. + rough * 6.);
  c += vec3(.55, .74, 1.15) * pane(d, normalize(vec3(-.93, -.10, .10)), vec3(0, 1, 0), vec2(.05, .9), s * .8) * 1.5 / (1. + rough * 6.);
  c += vec3(.75, .86, 1.10) * pane(d, normalize(vec3(-.35, -.80, -.42)), vec3(1, 0, 0), vec2(.9, .10), s) * .9 / (1. + rough * 4.);
  c += vec3(.80, .90, 1.10) * pane(d, normalize(vec3(.15, .55, -.82)), vec3(0, 1, 0), vec2(1.1, .07), s) * 1.3 / (1. + rough * 4.);
  return c;
}
// heart : la lumière (place), power : sa force, deep : épaisseur de verre jusqu'au cœur d'origine (0 : au cœur), size : la taille d'un éclat, open_ : 0 fermé, 1 écarté.
// own : 1, la cassure garde sa propre lumière ; 0, elle n'est éclairée que par le cœur, du côté qui lui fait face.
vec3 glass(vec3 eye, vec3 heart, float power, float deep, float size, float open_, float own) {
  vec3 n = vNormal / max(length(vNormal), 1e-4); if (dot(n, eye) > 0.) n = -n;
  float broken = step(.5, vInfo.x), edge = clamp(vInfo.y / size, 0., 9.), far = min(length(vRip) / size, 9.); // bornés : au bord d'un triangle, un pixel lit parfois un peu dehors
  vec3 way = vRip / max(length(vRip), 1e-5);
  // La cassure en coquille : des ondes autour du point d'impact, serrées puis larges, et de fines stries qui en partent.
  float phase = far * 21. + 1.6 * sin(far * 5. + vInfo.w * 40.), fade = smoothstep(0., .25, far), ribs = sin(phase) * (.10 + .10 * vInfo.w) * fade / (1. + far * .9) * smoothstep(1.8, .4, min(fwidth(phase), 9.));
  vec3 lace = cross(way, n); float hackle = noise(vec2(dot(normalize(vHome + 3.), lace) * 60. + vInfo.w * 90., far * 1.3)) - .5;
  vec3 m = normalize(n + broken * (way * ribs + lace * hackle * .16 * smoothstep(.2, 1.4, far)) + (1. - broken) * (vec3(noise(vHome * 7. / size), noise(vHome * 7. / size + 9.), .5) - .5) * mix(.05, .012, own) - (1. - broken) * (1. - own) * way * .16);
  float up = clamp(dot(-eye, m), 0., 1.), f = .045 + .955 * pow(1. - up, 5.);
  vec3 r = reflect(eye, m), c = stage(r, broken * .10 + min(.6, length(fwidth(r)) * .4)) * f * mix(1., .55 + .45 * open_, broken);
  c += (vec3(.010, .012, .016) + broken * vec3(.008, .009, .012)) * (.4 + .6 * m.y);
  // La lumière du cœur : elle sort par la cassure, elle traverse les bords minces, elle se reflète.
  vec3 to = heart - vAt; float d = length(to) / size; to /= max(length(to), 1e-5); float reach = power / (1. + d * d * .35);
  if (own > .5) c += broken * through(deep * 1.5) * power * exp(-deep * 1.1) * (.35 + .65 * up) * (1. + ribs * 3. + hackle * .8) * 1.6;
  else { // face au cœur : la lumière entre sous la surface, plus rouge à mesure qu'on s'éloigne, plus vive près des arêtes
    float shade = mix(1., .06 + smoothstep(.36, .66, noise(normalize(vHome + vec3(0, 0, .1)) * 4.5 + 20.)), smoothstep(1., 4., d)); // les éclats du dedans font de l'ombre à ceux du dehors
    float face_ = clamp(dot(m, to) * 1.1 - .08, 0., 1.), wet = pow(clamp(dot(r, to) * .5 + .5, 0., 1.), 7.);
    c += through(.30 + d * .17 + deep * .5 + (1. - face_) * .9) * power * (face_ * face_ * (.10 + .46 * exp(-edge * 7.)) + wet * .75 * (.3 + .7 * face_)) * 1.9 * shade / (1. + d * d * .035) * mix(.35, 1., broken);
  }
  float back = pow(clamp(dot(eye, to) * .5 + .5, 0., 1.), 4.), thin = edge * 9. + .5 + 1.4 * vInfo.w;
  c += through(thin) * exp(-thin * .6) * reach * back * 1.1;
  c += through(.3) * reach * pow(clamp(dot(r, to), 0., 1.), 90.) * 6. * f * 3.;
  c += through(1.2) * reach * max(0., dot(m, to)) * .035 * broken;
  // La lumière traverse l'éclat et se sépare en couleurs : une image du plateau par couleur, à peine décalées.
  if (own < .5) { vec3 q = refract(refract(eye, m, .67), normalize(-m + lace * .5 + way * .35), 1.5); float z = clamp(dot(q, to), 0., 1.); c += (pow(vec3(z), vec3(26., 40., 62.)) * reach * 1.6 + stage(q, .12) * .08) * step(.1, dot(q, q)) * exp(-edge * 7.) * mix(.2, 1., broken); }
  else for (int i = 0; i < 3; i++) { vec3 q = refract(eye, m, 1. / (1.44 + float(i) * .05)); q = refract(q, normalize(-m + lace * .5 + way * .35), 1.5); if (dot(q, q) > .1) c[i] += (stage(q, .10)[i] * .06 + pow(clamp(dot(q, to), 0., 1.), 40.) * reach * 1.6) * exp(-edge * 9.) * mix(.2, 1., broken); }
  // L'arête : un fil de lumière, large d'à peine un pixel.
  float w = min(fwidth(vInfo.y) * 1.2, size) + size * .004, line = smoothstep(w, 0., vInfo.y);
  c += line * (vec3(.30, .36, .46) * mix(.30 + .9 * step(.55, noise(vHome * 2.5 / size + 5.)), .5, own) * .6 * (.35 + .65 * clamp(m.y + m.x * -.4, 0., 1.)) + through(1.1) * reach * .5 * back);
  return clamp(sane(c), 0., 9.);
}`;

  const smooth = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  I42.signature.eclats = { smooth, dice, dot, sub, add, unit, long, cells, cut, build, splinter, sheet, swell, VERTEX, GLASS, LIGHT };
})();
