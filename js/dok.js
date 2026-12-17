/* Dane kontaktowe w rogu ekranu (ekrany od 1100 px z myszką lub gładzikiem – także iPad poziomo):
   najechanie na tel. lub e-mail powiększa linijkę jak ikony w Docku macOS; obok powiększonej linijki
   pojawia się przycisk kopiowania. Wspólne dla strony głównej i bloga. */
"use strict";
// sąsiednie linijki rosną tym mniej, im dalej są od kursora, i rozsuwają się w górę (blok stoi przy dolnej krawędzi)
(function () {
    const mysz = window.matchMedia("(any-hover: hover) and (any-pointer: fine) and (min-width: 1100px)");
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
      baza = linie.map((el) => { const r = el.getBoundingClientRect(); return { gora: r.top, dol: r.bottom, srodek: r.top + r.height / 2, h: r.height, prawa: r.right }; });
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
      // przycisk kopiowania – przy linijce tel./e-mail pod kursorem, na prawo od niej
      const ik = strefa.indexOf(linie[k]);
      strefa.forEach((a, i) => a.classList.toggle("kontakt__najechany", i === ik));   // podlew zostaje także na przycisku
      if (ik >= 0) pokazKopiuj(linie[k], baza[k].prawa + 16, (nowe[k].gora + nowe[k].dol) / 2);
    };

    // ---- przycisk kopiowania (dwa nakładające się kwadraty) ----
    const kopiuj = document.createElement("button");
    kopiuj.type = "button";
    kopiuj.className = "zj-kopiuj";
    document.body.appendChild(kopiuj);
    let doSkopiowania = null, potwierdzenie = 0;
    function pokazKopiuj(link, x, y) {
      const en = document.documentElement.lang === "en";
      const tel = link.getAttribute("href").startsWith("tel:");
      doSkopiowania = link.textContent.replace(/^[^:]*:\s*/, "").trim();
      kopiuj.setAttribute("aria-label", en ? (tel ? "Copy phone number" : "Copy e-mail address")
                                          : (tel ? "Kopiuj numer telefonu" : "Kopiuj adres e-mail"));
      kopiuj.title = kopiuj.getAttribute("aria-label");
      const nowy = !kopiuj.classList.contains("zj-kopiuj--widoczny");
      if (nowy) kopiuj.style.transition = "opacity .5s ease-in-out";   // pierwsze pokazanie – bez dojazdu z rogu ekranu
      kopiuj.style.left = x.toFixed(1) + "px";
      kopiuj.style.top = y.toFixed(1) + "px";
      kopiuj.classList.add("zj-kopiuj--widoczny");
      if (nowy) { void kopiuj.offsetWidth; requestAnimationFrame(() => { kopiuj.style.transition = ""; }); }
    }
    function schowajKopiuj() { kopiuj.classList.remove("zj-kopiuj--widoczny"); }
    kopiuj.addEventListener("click", async (e) => {
      e.preventDefault(); e.stopPropagation();
      if (!doSkopiowania) return;
      try { await navigator.clipboard.writeText(doSkopiowania); }
      catch (err) {
        const ta = document.createElement("textarea");
        ta.value = doSkopiowania; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e2) {}
        ta.remove();
      }
      kopiuj.classList.add("zj-kopiuj--ok");               // na chwilę "ptaszek"
      clearTimeout(potwierdzenie);
      potwierdzenie = setTimeout(() => kopiuj.classList.remove("zj-kopiuj--ok"), 1500);
    });
    const wyjdz = () => {
      if (!blokKontaktu.classList.contains("kontakt--dok")) return;
      blokKontaktu.classList.remove("kontakt--dok");
      linie.forEach((el) => { el.style.transform = ""; });
      baza = null;
      strefa.forEach((a) => a.classList.remove("kontakt__najechany"));
      schowajKopiuj();
    };
    document.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;               // dotyk ekranu nie uruchamia efektu (gładzik iPada – tak)
      const maly = blokKontaktu.querySelector(".kontakt__maly");
      if (!mysz.matches || !maly || parseFloat(getComputedStyle(maly).opacity) < 0.5 ||
          parseFloat(getComputedStyle(blokKontaktu).opacity) < 0.5) { wyjdz(); return; }
      if (!baza) { pobierz(); if (strefa.length < 2 || !strefa.some((a) => a.contains(e.target))) return; }
      const naPrzycisku = kopiuj.contains(e.target);      // start: kursor na tel. lub e-mailu
      if (!baza) { zmierz(); blokKontaktu.classList.add("kontakt--dok"); }
      // koniec: kursor wyszedł poza obszar linijek tel./e-mail (z zapasem pół linijki) lub poza blok w poziomie
      const g = baza[linie.length - 2], d = baza[linie.length - 1];
      const r = blokKontaktu.getBoundingClientRect();
      if (!naPrzycisku && (e.clientY < g.srodek - g.h || e.clientY > d.srodek + d.h || e.clientX < r.left - 40 || e.clientX > r.right + 70)) { wyjdz(); return; }
      if (naPrzycisku) return;                              // na przycisku kopiowania – układ stoi w miejscu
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
