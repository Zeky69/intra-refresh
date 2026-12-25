// Ce que les pages ont en commun : textes sans danger, et le cadre des pages de connexion (aucun script tiers).
import { signature } from "../../marque.js";

export const safe = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const shell = (title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site.css">
</head>
<body class="gate"><main>${body}</main>${signature()}</body>
</html>`;
