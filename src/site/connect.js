// Page affichée après la connexion avec 42 : termine la connexion dans ce navigateur.
(async () => {
  const box = document.getElementById("i42-connect");
  if (!box?.dataset.code) return;
  // Deux versions de l'extension peuvent être là en même temps (passage du .zip au Store) : celle qui n'a pas demandé la connexion laisse passer l'autre.
  const { signing } = await chrome.storage.local.get({ signing: null });
  if (!signing) await new Promise((next) => { setTimeout(next, 1500); });
  const { code } = box.dataset;
  if (!code) return;
  delete box.dataset.code;
  history.replaceState(null, "", "/"); // le code de 42 ne reste pas dans la barre d'adresse
  const make = (tag, content) => { const node = document.createElement(tag); node.textContent = content; return node; };
  const show = (title, line, choices = []) => {
    const status = make("p", line);
    status.setAttribute("role", "status");
    const buttons = document.createElement("div");
    buttons.className = "choices";
    for (const [name, main, onClick] of choices) {
      const button = make("button", name);
      button.type = "button";
      if (main) button.className = "main";
      button.addEventListener("click", () => { for (const other of buttons.children) other.disabled = true; onClick(); });
      buttons.append(button);
    }
    box.replaceChildren(make("h1", title), status, ...(choices.length ? [buttons] : []));
  };
  const send = async (message) => {
    const answer = await chrome.runtime.sendMessage(message);
    if (!answer || answer.error) throw new Error(answer?.error ?? "offline");
    return answer.value;
  };
  const open = () => { location.href = "https://profile.intra.42.fr/"; };
  const failed = (error) => show("Sign-in failed", error.message === "expired"
    ? "This sign-in has expired. Start again from the extension."
    : "The server did not answer. Start again from the extension.");
  // La marque à côté du login ne se montre qu'une fois la personne informée, ici ou dans la fenêtre de l'extension (popup/mark.js).
  // fresh : un compte tout neuf, partagé dès maintenant. C'est le moment de dire que tout ce qui est posé sur le profil est public.
  const done = async (fresh = false) => {
    const { account } = await chrome.storage.local.get({ account: null });
    const told = account?.mark !== false;
    const tell = fresh && account?.open === false;
    show("You are signed in", `Your page now follows you in every browser where you sign in.${told ? "" : " A small mark next to your login tells people who have the extension that you use it too."}${tell ? " Others can see your profile and everything you put on it, even notes, tasks and friends. You can turn this off in the extension's window." : ""}`, [
      ["Open the intra", true, open],
    ]);
    if (tell) send({ i42: "open" }).catch(() => {});
    if (!told) send({ i42: "mark" }).catch(() => {}); // sans réponse, la fenêtre de l'extension l'en informera
  };
  send({ i42: "finish", code }).then(({ login, choose, fresh }) => {
    if (!choose) return done(fresh);
    const pick = (choice) => () => send({ i42: "settle", choice }).then(() => done(), failed);
    const question = "You already have a saved page, and this browser has its own. Which one do you want to keep? The other one is replaced.";
    show(`Hello ${login}`, question, [
      ["Keep my saved page", true, pick("account")],
      ["Keep this browser's page", false, pick("here")],
    ]);
  }).catch(failed);
})();
