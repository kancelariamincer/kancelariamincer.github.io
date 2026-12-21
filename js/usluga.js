/* wersja 146 */
/* Podstrony usług: pasek menu przy przewijaniu – jak na stronie głównej i na blogu
   (przewinięcie w górę pokazuje menu, więc zawsze można wrócić na stronę główną). */
(function () {
  "use strict";
  // strzałki klawiatury ← → przełączają na sąsiednią specjalizację (poza polami tekstowymi)
  document.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || "")) || e.target.isContentEditable) return;
    const a = e.key === "ArrowLeft" ? document.querySelector(".usluga__strzalka--lewo")
            : e.key === "ArrowRight" ? document.querySelector(".usluga__strzalka--prawo") : null;
    if (a) location.href = a.href;
  });
  // strzałki boczne: dokładna szerokość nazwy, żeby belka rozwijała się do końca płynnie
  document.querySelectorAll(".usluga__strzalka-nazwa").forEach((n) => {
    const r = document.createRange(); r.selectNodeContents(n);
    n.style.setProperty("--szer", Math.ceil(r.getBoundingClientRect().width) + 16 + "px");   /* + odstęp od kółka */
  });
  // belka specjalizacji na telefonie: przewiń tak, żeby bieżąca była widoczna
  const pm = document.querySelector(".usluga__podmenu ul"), biez = pm && pm.querySelector("[aria-current]");
  if (pm && biez && pm.scrollWidth > pm.clientWidth) {
    pm.scrollLeft = Math.max(0, biez.parentElement.offsetLeft - (pm.clientWidth - biez.offsetWidth) / 2);
  }
  // przejścia między stronami: na podstronie bez animacji (bez błędów odrzuconych obietnic)
  window.addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    ["ready", "finished", "updateCallbackDone"].forEach((k) => { const o = e.viewTransition[k]; if (o && o.catch) o.catch(() => {}); });
    e.viewTransition.skipTransition();
  });
  window.addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    ["ready", "finished", "updateCallbackDone"].forEach((k) => { const o = e.viewTransition[k]; if (o && o.catch) o.catch(() => {}); });
    e.viewTransition.skipTransition();
  });
  /* ---------- 0. Druga belka (specjalizacje) ----------
     Przy przewijaniu w górę wysuwa się razem z paskiem menu, przyklejona pod nim.
     Gdy zwykła belka pod nagłówkiem dojedzie do jej miejsca, przyklejona odpina się od ekranu
     w tym właśnie miejscu: cienie gasną, a w tej samej chwili pojawiają się cienkie linie –
     i zostaje już tylko zwykła belka (bez efektu dwóch jednakowych belek). */
  const podmenu = document.querySelector(".usluga__podmenu");
  const naglowekP = document.querySelector(".naglowek");
  if (podmenu && naglowekP) {
    const druga = podmenu.cloneNode(true);
    druga.classList.add("usluga__podmenu--pasek", "usluga__podmenu--ukryte");
    druga.setAttribute("aria-hidden", "true"); druga.inert = true;
    document.body.appendChild(druga);
    const ul2 = druga.querySelector("ul"), b2 = ul2 && ul2.querySelector("[aria-current]");
    let przyklejona = false, odpinanie = 0;
    const reflow = () => void druga.offsetWidth;
    const pokazDostepnosc = (tak) => { druga.inert = !tak; if (tak) druga.removeAttribute("aria-hidden"); else druga.setAttribute("aria-hidden", "true"); };
    const zakonczOdpinanie = () => {
      if (!odpinanie) return;
      clearTimeout(odpinanie); odpinanie = 0;
      druga.classList.add("bez-przejscia", "usluga__podmenu--ukryte");
      druga.classList.remove("usluga__podmenu--odpina");
      druga.style.position = ""; druga.style.top = naglowekP.offsetHeight + "px";
      reflow(); druga.classList.remove("bez-przejscia");
      podmenu.style.visibility = "";
    };
    const ustaw = () => {
      const pasek = naglowekP.classList.contains("naglowek--pasek");
      const widacPasek = pasek && !naglowekP.classList.contains("naglowek--ukryty");
      const dol = pasek ? naglowekP.offsetHeight : 0;
      const gora = podmenu.getBoundingClientRect().top;
      const ma = widacPasek && gora < dol - 0.5;
      if (ma === przyklejona) { if (ma && !odpinanie) druga.style.top = dol + "px"; return; }
      if (ma) {
        // przyklejenie: razem z wysuwanym paskiem albo (gdy pasek już jest) od razu, cień narasta
        zakonczOdpinanie();
        druga.style.top = dol + "px";
        if (!naglowekP.classList.contains("naglowek--wejscie") && druga.dataset.bylPasek === "1") {
          druga.classList.add("bez-przejscia", "usluga__podmenu--linie");
          druga.classList.remove("usluga__podmenu--ukryte"); reflow();
          druga.classList.remove("bez-przejscia", "usluga__podmenu--linie");
        } else {
          druga.classList.remove("usluga__podmenu--ukryte");
        }
        pokazDostepnosc(true);
        if (b2 && ul2.scrollWidth > ul2.clientWidth && !druga.dataset.przewiniete) {
          ul2.scrollLeft = Math.max(0, b2.parentElement.offsetLeft - (ul2.clientWidth - b2.offsetWidth) / 2);
          druga.dataset.przewiniete = "1";
        }
      } else if (widacPasek || (przyklejona && !pasek && gora > -podmenu.offsetHeight)) {
        // odpięcie: przyklejona belka „dokuje” w miejscu zwykłej belki – zjeżdża do niej (gdy pasek
        // znika przy szybkim powrocie na górę), cienie gasną, linie się pojawiają (0,45 s)
        const teraz = druga.getBoundingClientRect().top;
        druga.classList.add("bez-przejscia");
        druga.classList.remove("usluga__podmenu--ukryte");
        druga.style.position = "absolute";
        druga.style.top = (window.scrollY + gora) + "px";
        druga.style.transform = "translateY(" + (teraz - gora) + "px)";
        reflow(); druga.classList.remove("bez-przejscia");
        druga.classList.add("usluga__podmenu--odpina");
        druga.style.transform = "";
        podmenu.style.visibility = "hidden";
        pokazDostepnosc(false);
        odpinanie = setTimeout(zakonczOdpinanie, 470);
      } else {
        // pasek chowa się (przewijanie w dół) – druga belka odjeżdża razem z nim
        zakonczOdpinanie();
        druga.classList.add("usluga__podmenu--ukryte");
        pokazDostepnosc(false);
      }
      przyklejona = ma;
    };
    const naZmiane = () => { druga.dataset.bylPasek = (naglowekP.classList.contains("naglowek--pasek") && !naglowekP.classList.contains("naglowek--ukryty")) ? druga.dataset.bylPasek || "0" : "0"; ustaw(); setTimeout(() => { druga.dataset.bylPasek = "1"; }, 400); };
    new MutationObserver(naZmiane).observe(naglowekP, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", () => requestAnimationFrame(ustaw), { passive: true });
    window.addEventListener("resize", ustaw);
  }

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
      // podstrony: pasek nie odjeżdża – zostaje w miejscu i zamienia się w zwykły nagłówek:
      // tło i cień gasną, menu płynnie dojeżdża na swoje miejsce, małe znaki maleją do środka,
      // przesuwając się ku górnym krawędziom dużych logotypów, a duże wchodzą tuż przed końcem
      const widac = !naglowek.classList.contains("naglowek--ukryty");
      const R = (el) => el.getBoundingClientRect();
      const menu = naglowek.querySelector(".menu");
      const srodek = () => { const r = R(menu.querySelector("a")); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const menuA = srodek();
      const male = widac ? [...naglowek.querySelectorAll(".logo-kancelarii__sygnet, .logo-adwokatura__sygnet")]
        .map((el) => ({ el, r: R(el) })).filter((m) => m.r.width > 0) : [];
      let tlo = null;
      if (widac) {
        tlo = document.createElement("div");
        tlo.className = "zj-tlo-paska"; tlo.setAttribute("aria-hidden", "true");
        tlo.style.height = naglowek.offsetHeight + "px";
        document.body.appendChild(tlo);
      }
      const kopie = male.map((m) => {
        const k = m.el.cloneNode(true);
        k.className = "zj-sygnet"; k.setAttribute("aria-hidden", "true");
        Object.assign(k.style, { left: m.r.left + "px", top: m.r.top + "px", width: m.r.width + "px", height: m.r.height + "px" });
        document.body.appendChild(k);
        return { k, m };
      });
      naglowek.classList.add("bez-przejscia");
      naglowek.classList.remove("naglowek--pasek", "naglowek--ukryty", "naglowek--odjazd", "naglowek--wejscie");
      void naglowek.offsetWidth;
      naglowek.classList.remove("bez-przejscia");
      const duze = [...naglowek.querySelectorAll(".logo-kancelarii__pelne, .logo-adwokatura__pelne")];
      if (widac) {
        const menuB = srodek();
        const bazaM = getComputedStyle(menu).transform, bm = bazaM === "none" ? "" : " " + bazaM;   // menu ma własne przesunięcie (wyśrodkowanie)
        menu.animate([{ transform: `translate(${menuA[0] - menuB[0]}px, ${menuA[1] - menuB[1]}px)${bm}` }, { transform: bm.trim() || "none" }],
          { duration: 600, easing: "cubic-bezier(.33, 0, .2, 1)" });
        kopie.forEach(({ k, m }) => {
          const duzy = m.el.parentElement.querySelector('[class$="__pelne"]');
          const rb = duzy ? R(duzy) : m.r;
          const dx = rb.left + rb.width / 2 - (m.r.left + m.r.width / 2), dy = rb.top - (m.r.top + m.r.height / 2);
          k.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 }],
            { duration: 500, easing: "cubic-bezier(.4, 0, .8, .6)", fill: "forwards" }).finished.then(() => k.remove(), () => k.remove());
        });
        duze.forEach((el) => { const bz = getComputedStyle(el).transform, b = bz === "none" ? "" : bz + " "; const op = getComputedStyle(el).opacity; el.animate([{ transform: b + "scale(.6)", opacity: 0 }, { transform: b.trim() || "none", opacity: op }],
          { duration: 600, delay: 380, easing: "cubic-bezier(0, 0, .2, 1)", fill: "backwards" }); });
        tlo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: "ease", fill: "forwards" })
          .finished.then(() => tlo.remove(), () => tlo.remove());
      } else {
        // pasek był schowany – zwykły nagłówek wchodzi jak dotąd
        naglowek.classList.add("naglowek--wejscie");
        setTimeout(() => naglowek.classList.remove("naglowek--wejscie"), 600);
      }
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
