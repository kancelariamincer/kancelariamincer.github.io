/* wersja 133 */
/* Podstrony usług: pasek menu przy przewijaniu – jak na stronie głównej i na blogu
   (przewinięcie w górę pokazuje menu, więc zawsze można wrócić na stronę główną). */
(function () {
  "use strict";
  // przejścia między stronami: na podstronie bez animacji (bez błędów odrzuconych obietnic)
  window.addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    ["ready", "finished", "updateCallbackDone"].forEach((k) => { const o = e.viewTransition[k]; if (o && o.catch) o.catch(() => {}); });
    e.viewTransition.skipTransition();
  });
  /* ---------- 1. Pasek menu ---------- */
  const naglowek = document.querySelector(".naglowek");
  let ostatnieY = window.scrollY, dolNaglowka = 0;
  function aktualizujPasek() {
    const y = window.scrollY;
    const pasek = naglowek.classList.contains("naglowek--pasek");
    if (!pasek) dolNaglowka = naglowek.offsetTop + naglowek.offsetHeight;
    if (!pasek && y > dolNaglowka + 40) {
      naglowek.classList.add("bez-przejscia", "naglowek--pasek", "naglowek--ukryty");
      void naglowek.offsetWidth;
      naglowek.classList.remove("bez-przejscia");
    } else if (pasek && y <= 2) {
      // jak na stronie kancelarii: na samej górze pasek odjeżdża (1 s, cień gaśnie przed końcem),
      // a w tej samej chwili wraca zwykły nagłówek – logotypy rosną z 60%, przyciski wychodzą z przezroczystości
      if (!naglowek.classList.contains("naglowek--ukryty")) {
        const kopia = naglowek.cloneNode(true);
        kopia.setAttribute("aria-hidden", "true");
        kopia.inert = true;
        kopia.style.viewTransitionName = "none";
        kopia.classList.remove("naglowek--wejscie");
        kopia.classList.add("naglowek--odjazd");
        document.body.appendChild(kopia);
        setTimeout(() => kopia.remove(), 1100);
      }
      naglowek.classList.add("bez-przejscia");
      naglowek.classList.remove("naglowek--pasek", "naglowek--ukryty", "naglowek--odjazd");
      void naglowek.offsetWidth;
      naglowek.classList.remove("bez-przejscia", "naglowek--wejscie");
      void naglowek.offsetWidth;
      naglowek.classList.add("naglowek--wejscie");
      setTimeout(() => naglowek.classList.remove("naglowek--wejscie"), 600);
    } else if (pasek) {
      if (y > ostatnieY + 3) naglowek.classList.add("naglowek--ukryty");
      else if (y < ostatnieY - 3 && performance.now() > bezPaskaDo) naglowek.classList.remove("naglowek--ukryty");
    }
    ostatnieY = y;
  }
  let bezPaskaDo = 0;   // przewijanie wywołane otwarciem/zamknięciem wpisu nie pokazuje paska menu
  let zaplanowane = false;
  window.addEventListener("scroll", () => {
    if (zaplanowane) return;
    zaplanowane = true;
    requestAnimationFrame(() => { aktualizujPasek(); zaplanowane = false; });
  }, { passive: true });

})();
