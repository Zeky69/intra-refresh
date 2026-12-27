// Recherche rapide : les personnes que le site propose pendant la frappe, comme dans sa barre du haut.
// Le site donne cinq personnes au plus (login, photo) et refuse de répondre si on lui demande trop souvent : on attend une pause, on retient tout.
// Aucun accès à la page : se charge aussi dans Node pour les tests.
(() => {
  const { palette: P } = globalThis.I42;
  const SITE = "https://profile.intra.42.fr";
  const LEAST = 3; // lettres, comme le site
  const PAUSE = 300;
  const TIMEOUT = 10000;
  const MOST = 5;

  const known = new Map(); // login -> { login, photo, name } ; name reste vide tant qu'il n'est pas lu
  const answers = new Map(); // mot demandé -> logins
  const asking = new Map(); // demandes en route : personne n'est demandé deux fois
  let wanted = ""; // le texte affiché dans la recherche
  let changed = () => {};
  let timer = 0;
  let quietUntil = 0;

  // Le site perd les lettres accentuées et ne cherche qu'un mot à la fois : il reçoit le plus long, sans accents. Les autres trient ses réponses.
  const wordsOf = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/\s+/).filter(Boolean);
  const longest = (words) => { const word = words.reduce((a, b) => (b.length > a.length ? b : a), ""); return word.length < LEAST ? "" : word; };
  const askedNow = () => longest(wordsOf(wanted));

  // Personne pour « xyz » : personne non plus pour « xyzt ».
  function answerTo(word) {
    for (let n = LEAST; n <= word.length; n++) {
      const logins = answers.get(word.slice(0, n));
      if (logins && (n === word.length || !logins.length)) return logins;
    }
    return null;
  }
  function fits({ login, name }, word) {
    const part = P.fold(word).joined;
    return login.includes(word) || P.fold(name).words.some((_, i, all) => all.slice(i).join("").startsWith(part));
  }

  // Ce qu'on peut montrer tout de suite : la réponse du site ou, en l'attendant, les personnes déjà vues qui conviennent.
  function list(text) {
    const words = wordsOf(text);
    const word = longest(words);
    if (!word) return [];
    const answer = answerTo(word);
    const others = answer ? words.filter((other) => other !== word) : words;
    const near = ({ login }) => (login === word ? 0 : login.startsWith(word) ? 1 : 2);
    return (answer ? answer.map((login) => known.get(login)) : [...known.values()])
      .filter((person) => others.every((other) => fits(person, other)))
      .sort((a, b) => near(a) - near(b)).slice(0, MOST);
  }

  async function read(path) {
    const response = await fetch(SITE + path, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(TIMEOUT) });
    if (response.status === 429) {
      const { retry_after: wait } = await response.json().catch(() => ({}));
      quietUntil = Date.now() + Math.min(60, Math.max(5, Number(wait) || 30)) * 1000;
    }
    if (!response.ok) throw new Error(`${path} ${response.status}`);
    return response.json();
  }
  function once(key, work) {
    if (!asking.has(key)) asking.set(key, work().finally(() => asking.delete(key)));
    return asking.get(key);
  }

  const ask = (word) => once(`?${word}`, async () => {
    const found = (await read(`/searches/search.json?query=${encodeURIComponent(word)}`)).filter((p) => typeof p?.login === "string" && p.login);
    for (const { login, cdn_uri: photo } of found) known.set(login, { login, photo: photo ?? "", name: known.get(login)?.name ?? "" });
    answers.set(word, found.map(({ login }) => login));
  });
  // Le site trouve aussi par le nom, mais ne le donne pas : sans lui, « marie » proposerait des logins sans rapport visible.
  const nameOf = (login) => once(login, async () => {
    const user = await read(`/users/${encodeURIComponent(login)}?ams=true`);
    known.get(login).name = String(user?.usual_full_name || user?.full_name || "");
  });

  async function run(word) {
    // Une réponse dépassée est retenue, jamais montrée.
    const tell = () => { if (askedNow() === word) changed(); };
    try {
      if (!answerTo(word)) { await ask(word); tell(); }
      const unnamed = (answerTo(word) ?? []).filter((login) => !known.get(login).name);
      if (askedNow() !== word || !unnamed.length) return;
      await Promise.allSettled(unnamed.map(nameOf));
      tell();
    } catch {} // site muet ou déconnecté : la recherche garde ce qu'elle a déjà
    // Trop de demandes : on reprend quand le site le permet, si le texte est toujours là.
    if (quietUntil > Date.now() && askedNow() === word) plan(word);
  }
  function plan(word) {
    clearTimeout(timer);
    if (word) timer = setTimeout(run, Math.max(PAUSE, quietUntil - Date.now()), word);
  }

  // À chaque frappe. onChange : une réponse est arrivée pour ce texte. Un texte vide arrête tout.
  function search(text, onChange = () => {}) {
    wanted = text;
    changed = onChange;
    plan(askedNow());
  }

  P.people = { search, list };
})();
