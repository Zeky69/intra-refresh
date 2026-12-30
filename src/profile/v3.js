// Lit la frise affichée sur un profil V3 et la garde dans le stockage local de l'extension :
// la tienne, ou celle d'une personne dont tu ouvres le profil. Sur la v3 elle-même, ou dans le cadre invisible de src/intra/milestones-v3.js.
// Rien n'est envoyé, et aucun jeton de connexion n'est lu.
(() => {
  const text = (el) => el?.textContent.trim() ?? "";
  const width = (el) => parseFloat(el.style.width) || 0;
  const leaf = (label) => [...document.querySelectorAll("div, span, p")].find((e) => !e.children.length && text(e) === label);

  function read() {
    const label = leaf("Common Core ETA:");
    const track = label?.parentElement.parentElement;
    if (!track) return null;
    const steps = [...track.querySelectorAll('[data-state][style*="width"]')].map((el) => ({
      label: text(el).replace("✓", "").trim(),
      w: width(el),
      done: text(el).startsWith("✓"),
    }));
    const months = [...track.querySelectorAll('div[style*="width"]:not([data-state])')]
      .filter((el) => !el.children.length && text(el))
      .map((el) => ({ label: text(el), w: width(el) }));
    const now = parseFloat(track.querySelector('[style*="padding-left"]')?.style.paddingLeft);
    if (!steps.length || !months.length || Number.isNaN(now)) return null;

    const ring = [...(leaf("Elapsed time")?.parentElement.querySelectorAll("svg text") ?? [])].map((t) => parseInt(text(t).replace(/\D/g, ""), 10));
    return {
      eta: text(label.nextElementSibling),
      pace: text(leaf("Pace")?.nextElementSibling),
      elapsed: ring[0] || 0,
      total: ring[1] || 0,
      steps, months, now,
    };
  }

  // La page elle-même est redessinée par src/v3/ : tout ce qui est lu ici reste à sa place dans la page, même caché.
  const me = () => text(document.querySelector(".App .dropdown > span")).toLowerCase();
  let last = "";
  let timer;
  function save() {
    const login = location.pathname.match(/^\/users\/([\w-]+)\/?$/)?.[1];
    if (location.pathname !== "/" && !login) return;
    if (login && window === top && !me()) return; // pas encore de quoi savoir si c'est toi
    const data = read();
    if (!data) return;
    const key = JSON.stringify(data);
    if (key === last) return;
    last = key;
    const entry = { ...data, at: Date.now() };
    if (!login || login.toLowerCase() === me()) return chrome.storage.local.set({ timeline: entry });
    chrome.storage.local.get({ timelines: {} }, ({ timelines }) => {
      // On ne garde que les 20 derniers profils.
      const recent = Object.entries({ ...timelines, [login]: entry }).sort((a, b) => b[1].at - a[1].at).slice(0, 20);
      chrome.storage.local.set({ timelines: Object.fromEntries(recent) });
    });
  }
  new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(save, 400); })
    .observe(document.documentElement, { childList: true, subtree: true });
  save();
})();
