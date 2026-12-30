// Relit la V3 dans un cadre invisible, avec ta session : profile/v3.js y capte la frise, puis le cadre est retiré.
(() => {
  const { MINUTE, HOUR, parseDate } = I42.format;
  const { goalDate, otherLogin } = I42.page;
  const { state, onMyProfile } = I42;
  const M = I42.milestones;
  const REFRESH = 6 * HOUR; // au plus toutes les 6 h…
  const RETRY = 10 * MINUTE; // …et, pour ta frise, jamais deux essais en moins de 10 min

  const v3Page = () => `https://profile-v3.intra.42.fr/${onMyProfile() ? "" : `users/${otherLogin()}`}`;
  let frame = null;
  let triedOther = false; // profil de quelqu'un d'autre : un seul essai par ouverture de page
  function closeFrame() { frame?.remove(); frame = null; }

  function openFrame() {
    frame = document.createElement("iframe");
    frame.src = v3Page();
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;left:-3000px;top:0;width:1440px;height:900px;border:0;opacity:0;pointer-events:none";
    document.documentElement.append(frame);
    setTimeout(() => {
      if (!frame) return;
      closeFrame();
      if (!M.shownTimeline()) { state.failed = true; M.renderTrack(true); }
    }, 30000);
  }

  function refreshTrack() {
    if (I42.onV3) return; // la frise est déjà sur la page : profile/v3.js la lit
    if (!M.state.ready || frame || !state.on || !state.track || document.hidden) return;
    const mine = onMyProfile();
    if (!mine && !otherLogin()) return;
    const t = M.shownTimeline();
    const eta = goalDate("eta")?.trim();
    const moved = t && parseDate(eta) !== null && eta !== t.eta; // l'ETA du profil a changé : frise périmée. Dans le dernier pace, le site écrit une phrase à la place
    if (t && !moved && Date.now() - t.at < REFRESH) return;
    if (mine ? Date.now() - state.tried < RETRY : triedOther) return;
    if (mine) {
      state.tried = Date.now();
      chrome.storage.local.set({ tried: state.tried });
    } else triedOther = true;
    openFrame();
  }

  M.v3Page = v3Page;
  I42.onScan(refreshTrack);
  I42.settings.onLoaded(refreshTrack);
  I42.settings.onChanged(refreshTrack);
  document.addEventListener("visibilitychange", refreshTrack); // profil ouvert dans un onglet en arrière-plan
  chrome.storage.onChanged.addListener((changes) => {
    const arrived = onMyProfile() ? changes.timeline?.newValue : changes.timelines?.newValue?.[otherLogin()];
    if (arrived) setTimeout(closeFrame, 3000); // laisse le temps au compteur d'arriver
  });
})();
