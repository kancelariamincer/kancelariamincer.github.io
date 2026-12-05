/* Dane kontaktowe w rogu ekranu (komputer z myszką): najechanie na tel. lub e-mail powiększa linijkę
   jak ikony w Docku macOS. Wspólne dla strony głównej i bloga. */
"use strict";
// sąsiednie linijki rosną tym mniej, im dalej są od kursora, i rozsuwają się w górę (blok stoi przy dolnej krawędzi)
(function () {
    const mysz = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1100px)");
    const blokKontaktu = document.querySelector(".kontakt");
    if (!blokKontaktu) return;
    // elementy pobierane na nowo przy każdym starcie (zmiana języka podmienia treść bloku)
    let linie = [], strefa = [];
    const pobierz = () => {
      linie = [blokKontaktu.querySelector(".kontakt__jezyk"), blokKontaktu.querySelector(".kontakt__godziny"),
               ...blokKontaktu.querySelectorAll(".kontakt__maly a")].filter(Boolean);
      strefa = [...blokKontaktu.querySelectorAll(".kontakt__maly a")];
    };
    let baza = null, ramka = 0, yKursora = 0;
    const zmierz = () => {
      linie.forEach((el) => { el.style.transition = "none"; el.style.transform = ""; });
      baza = linie.map((el) => { const r = el.getBoundingClientRect(); return { gora: r.top, dol: r.bottom, srodek: r.top + r.height / 2, h: r.height }; });
      void blokKontaktu.offsetWidth;
      linie.forEach((el) => { el.style.transition = ""; });
    };
    const rysuj = () => {
      ramka = 0;
      if (!baza) return;
      const lh = baza[baza.length - 1].h, R = 2.6 * lh, n = baza.length;
      const skale = baza.map((b) => {
        const d = Math.abs(yKursora - b.srodek);
        return 1 + 0.5 * (d < R ? (Math.cos(Math.PI * d / R) + 1) / 2 : 0);   // 1,5× pod kursorem, łagodnie mniej dalej
      });
      // linijka pod kursorem zostaje pod kursorem (jak ikona w Docku), linijki nad nią rozsuwają się w górę, pod nią – w dół
      let k = 0;
      baza.forEach((b, i) => { if (Math.abs(yKursora - b.srodek) < Math.abs(yKursora - baza[k].srodek)) k = i; });
      const t = Math.max(0, Math.min(1, (yKursora - baza[k].gora) / baza[k].h));
      const nowe = new Array(n);
      const gk = yKursora - t * baza[k].h * skale[k];
      nowe[k] = { gora: gk, dol: gk + baza[k].h * skale[k] };
      for (let i = k - 1; i >= 0; i--) {
        const przerwa = baza[i + 1].gora - baza[i].dol, dol = nowe[i + 1].gora - przerwa;
        nowe[i] = { gora: dol - baza[i].h * skale[i], dol };
      }
      for (let i = k + 1; i < n; i++) {
        const przerwa = baza[i].gora - baza[i - 1].dol, gora = nowe[i - 1].dol + przerwa;
        nowe[i] = { gora, dol: gora + baza[i].h * skale[i] };
      }
      linie.forEach((el, i) => {
        const dy = (nowe[i].gora + nowe[i].dol) / 2 - baza[i].srodek;
        el.style.transform = `translateY(${dy.toFixed(1)}px) scale(${skale[i].toFixed(3)})`;
      });
    };
    const wyjdz = () => {
      if (!blokKontaktu.classList.contains("kontakt--dok")) return;
      blokKontaktu.classList.remove("kontakt--dok");
      linie.forEach((el) => { el.style.transform = ""; });
      baza = null;
    };
    document.addEventListener("mousemove", (e) => {
      const maly = blokKontaktu.querySelector(".kontakt__maly");
      if (!mysz.matches || !maly || parseFloat(getComputedStyle(maly).opacity) < 0.5 ||
          parseFloat(getComputedStyle(blokKontaktu).opacity) < 0.5) { wyjdz(); return; }
      if (!baza) { pobierz(); if (strefa.length < 2 || !strefa.some((a) => a.contains(e.target))) return; }      // start: kursor na tel. lub e-mailu
      if (!baza) { zmierz(); blokKontaktu.classList.add("kontakt--dok"); }
      // koniec: kursor wyszedł poza obszar linijek tel./e-mail (z zapasem pół linijki) lub poza blok w poziomie
      const g = baza[linie.length - 2], d = baza[linie.length - 1];
      const r = blokKontaktu.getBoundingClientRect();
      if (e.clientY < g.srodek - g.h || e.clientY > d.srodek + d.h || e.clientX < r.left - 40 || e.clientX > r.right + 20) { wyjdz(); return; }
      yKursora = Math.max(g.srodek, Math.min(d.srodek, e.clientY));
      if (!ramka) ramka = requestAnimationFrame(rysuj);
    }, { passive: true });
    window.addEventListener("scroll", wyjdz, { passive: true });
  })();

// po awaryjnym przejściu do drugiej wersji językowej – powrót w to samo miejsce strony
(function () {
  let y = null;
  try { y = sessionStorage.getItem("jezyk-przewiniecie"); sessionStorage.removeItem("jezyk-przewiniecie"); } catch (e) {}
  if (y === null) return;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const idz = () => window.scrollTo({ top: +y, behavior: "instant" });
  if (document.readyState === "complete") idz(); else window.addEventListener("load", idz, { once: true });
  requestAnimationFrame(idz);
})();
