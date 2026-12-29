// Un GIF trop lourd, allégé sans perdre son animation : chaque image du GIF est réduite, puis rangée dans un WebP animé.
// Tout se passe dans ce navigateur. Le GIF est lu par ImageDecoder ; le fichier WebP est assemblé ici, le navigateur ne sait pas le faire.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  // Essais, du plus beau au plus léger : [échelle, qualité, une image gardée sur…].
  const TRIES = [[1, 0.7, 1], [0.75, 0.65, 1], [0.6, 0.6, 1], [0.5, 0.55, 1], [0.5, 0.5, 2], [0.4, 0.45, 2]];
  const PATIENCE = 45000; // au-delà, le GIF est jugé trop lourd, en millisecondes
  const EARLY = 8; // images avant de juger qu'un essai sera trop lourd
  const heavy = () => Object.assign(new Error("heavy"), { heavy: true });

  // ---------- Le fichier WebP ----------
  const le = (value, size) => Array.from({ length: size }, (_, i) => Math.floor(value / 2 ** (8 * i)) % 256);
  const ascii = (text) => Array.from(text, (letter) => letter.charCodeAt(0));
  const chunk = (name, body) => [new Uint8Array([...ascii(name), ...le(body.length, 4)]), body, new Uint8Array(body.length % 2)];
  // Les morceaux d'un WebP fixe qui portent l'image : ALPH (transparence), puis VP8 ou VP8L.
  function partsOf(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), parts = [];
    for (let at = 12; at + 8 <= bytes.length;) {
      const name = String.fromCharCode(...bytes.subarray(at, at + 4)), size = view.getUint32(at + 4, true);
      const end = at + 8 + size + (size % 2);
      if (["ALPH", "VP8 ", "VP8L"].includes(name)) parts.push(bytes.subarray(at, end));
      at = end;
    }
    return parts;
  }
  // loop : nombre de passages, 0 pour toujours. frames : [{ bytes : un WebP fixe, time : durée en millisecondes }].
  function animate(width, height, loop, frames) {
    const size = [...le(width - 1, 3), ...le(height - 1, 3)];
    const parts = [...chunk("VP8X", new Uint8Array([0x12, 0, 0, 0, ...size])), ...chunk("ANIM", new Uint8Array([0, 0, 0, 0, ...le(loop, 2)]))];
    for (const { bytes, time } of frames) {
      const image = partsOf(bytes);
      // 2 : l'image remplace la précédente, sans s'y mélanger.
      const head = new Uint8Array([0, 0, 0, 0, 0, 0, ...size, ...le(Math.min(time, 0xffffff), 3), 2]);
      const long = head.length + image.reduce((sum, part) => sum + part.length, 0);
      parts.push(new Uint8Array([...ascii("ANMF"), ...le(long, 4)]), head, ...image);
    }
    const long = 4 + parts.reduce((sum, part) => sum + part.length, 0);
    return new Blob([new Uint8Array([...ascii("RIFF"), ...le(long, 4), ...ascii("WEBP")]), ...parts], { type: "image/webp" });
  }

  // ---------- Alléger ----------
  // Rend un WebP animé d'au plus « most » octets, ou null si le GIF n'a qu'une image. Une erreur « heavy » : il ne rentre pas.
  // max : largeur et hauteur ; alive() : faux quand la personne est partie, on s'arrête là.
  async function lighten(file, { max, most, alive }) {
    if (typeof ImageDecoder === "undefined") throw heavy();
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: "image/gif" });
    const until = performance.now() + PATIENCE;
    try {
      await decoder.completed;
      await decoder.tracks.ready;
      const { frameCount: count, repetitionCount } = decoder.tracks.selectedTrack;
      if (count < 2) return null;
      const loop = Number.isFinite(repetitionCount) ? Math.min(repetitionCount + 1, 0xffff) : 0;
      for (const [scale, quality, step] of TRIES) {
        const frames = [];
        let canvas = null, pen = null, weight = 0;
        for (let i = 0; i < count; i++) {
          if (!alive() || performance.now() > until) throw heavy();
          const { image } = await decoder.decode({ frameIndex: i });
          const time = Math.max(10, Math.round((image.duration || 1e5) / 1000));
          if (i % step) { image.close(); frames.at(-1).time += time; continue; }
          if (!canvas) {
            const fit = Math.min(1, max[0] / image.displayWidth, max[1] / image.displayHeight) * scale;
            canvas = new OffscreenCanvas(Math.max(1, Math.round(image.displayWidth * fit)), Math.max(1, Math.round(image.displayHeight * fit)));
            pen = canvas.getContext("2d", { willReadFrequently: true });
            pen.imageSmoothingQuality = "high";
          }
          pen.clearRect(0, 0, canvas.width, canvas.height);
          pen.drawImage(image, 0, 0, canvas.width, canvas.height);
          image.close();
          const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/webp", quality })).arrayBuffer());
          frames.push({ bytes, time });
          weight += bytes.length + 24;
          // Inutile de finir un essai qui dépassera.
          if (weight > most || (frames.length === EARLY && (weight / EARLY) * Math.ceil(count / step) > most * 1.3)) break;
        }
        if (frames.length < Math.ceil(count / step)) continue;
        const blob = animate(canvas.width, canvas.height, loop, frames);
        if (blob.size <= most) return blob;
      }
      throw heavy();
    } finally { decoder.close(); }
  }
  B.gif = { lighten };
})();
