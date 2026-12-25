// Page d'un style partagé : en changeant de langue, le style écrit après « # » reste dans l'adresse.
for (const link of document.querySelectorAll(".langs a")) {
  link.addEventListener("click", () => { link.hash = location.hash; });
}
