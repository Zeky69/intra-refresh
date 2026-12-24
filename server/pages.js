// Les trois pages du site : accueil, connexion réussie, connexion ratée. Aucun script.
const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const shell = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  :root { color-scheme: light dark; --bg: light-dark(#fff, #0c0c0d); --ink: light-dark(#18181a, #f0f0f1); --soft: light-dark(#5f5f66, #a2a2a8); --line: light-dark(#dededf, #2a2a2d); --accent: light-dark(#007a80, #45bfb9); --on: light-dark(#fff, #062322); }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; align-content: center; justify-items: center; padding: 48px 24px; background: var(--bg); color: var(--ink); font: 16px/1.55 "Host Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { width: 100%; max-width: 520px; }
  h1 { margin: 0 0 10px; font-size: 30px; line-height: 1.2; font-weight: 650; letter-spacing: -.02em; text-wrap: balance; }
  h2 { margin: 32px 0 6px; font-size: 16px; font-weight: 650; }
  p { margin: 0 0 12px; color: var(--soft); }
  ul { margin: 0; padding: 0; list-style: none; color: var(--soft); }
  li { padding: 9px 0; border-top: 1px solid var(--line); }
  .choices { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 22px; }
  button { height: 44px; padding: 0 20px; border: 1px solid var(--line); border-radius: 12px; background: none; color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
  button.main { border-color: var(--accent); background: var(--accent); color: var(--on); }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  button:disabled { opacity: .5; cursor: default; }
</style>
</head>
<body><main>${body}</main></body>
</html>`;

export const home = () => shell("42beauty", `
<h1>42beauty</h1>
<p>Keeps your Intra Refresh page the same in every browser, and lets others see your profile the way you styled it.</p>
<p>To sign in, open the Intra Refresh extension and choose “Se connecter avec 42”.</p>
<h2>What is kept</h2>
<ul>
<li>Your 42 login and its number. Your password and your 42 access are never kept.</li>
<li>Your settings, layouts, friends list, notes and tasks. Only you can get them back.</li>
<li>Your profile style, only if you turn on sharing. Notes, tasks and friends are never part of it.</li>
</ul>
<h2>Leaving</h2>
<p>“Tout effacer” in the extension erases everything at once.</p>`);

export const signedIn = (login, code) => shell("Signed in", `
<div id="i42-connect" data-code="${safe(code)}">
<h1>Hello ${safe(login)}</h1>
<p role="status">Intra Refresh is finishing the sign-in. If nothing happens, reload the extension and try again.</p>
</div>`);

export const problem = (reason) => shell("Sign-in failed", `
<h1>Sign-in failed</h1>
<p>${safe(reason)} Close this page and start again from the extension.</p>`);
