/* wersja 158 */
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
    if (a) { e.preventDefault(); przejdz(a.href, a.classList.contains("usluga__strzalka--lewo") ? -1 : 1); }
  });
  // strzałki boczne: dokładna szerokość nazwy, żeby belka rozwijała się do końca płynnie
  const zmierzNazwy = () => document.querySelectorAll(".usluga__strzalka-nazwa").forEach((n) => {
    const r = document.createRange(); r.selectNodeContents(n);
    n.style.setProperty("--szer", Math.ceil(r.getBoundingClientRect().width) + 16 + "px");   /* + odstęp od kółka */
  });
  zmierzNazwy();
  // belka specjalizacji na telefonie: przewinięta tak, żeby bieżąca była na środku (także po zmianie usługi)
  let blokadaLustra = 0;
  const wysrodkujBelki = (plynnie) => {
    blokadaLustra = performance.now() + 900;   // obie belki przewijają się same – bez wzajemnego kopiowania
    document.querySelectorAll(".usluga__podmenu ul").forEach((ul) => {
      const b = ul.querySelector("[aria-current]");
      if (!b || ul.scrollWidth <= ul.clientWidth) return;
      const cel = Math.max(0, b.parentElement.offsetLeft - (ul.clientWidth - b.parentElement.offsetWidth) / 2);
      ul.scrollTo({ left: cel, behavior: plynnie ? "smooth" : "auto" });
    });
  };
  wysrodkujBelki(false);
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
    const ul1 = podmenu.querySelector("ul");
    // obie belki zawsze przewinięte tak samo – przy zamianie jednej w drugą nic nie przeskakuje
    let sync = false;
    const lustro = (z, na) => z.addEventListener("scroll", () => { if (sync || performance.now() < blokadaLustra) return; sync = true; na.scrollLeft = z.scrollLeft; requestAnimationFrame(() => { sync = false; }); }, { passive: true });
    if (ul1 && ul2) { ul2.scrollLeft = ul1.scrollLeft; lustro(ul1, ul2); lustro(ul2, ul1); }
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
    const ustaw = (zPaska) => {
      const pasek = naglowekP.classList.contains("naglowek--pasek");
      const widacPasek = pasek && !naglowekP.classList.contains("naglowek--ukryty");
      const dol = pasek ? naglowekP.offsetHeight : 0;
      const gora = podmenu.getBoundingClientRect().top;
      const ma = widacPasek && gora < dol - 0.5;
      // cień paska menu tylko wtedy, gdy pod nim wisi przyklejona druga belka albo zwykłej belki nie widać
      const bezCienia = pasek && !ma && gora > -podmenu.offsetHeight && gora < window.innerHeight;
      naglowekP.classList.toggle("naglowek--bez-cienia", bezCienia);
      if (ma === przyklejona) { if (ma && !odpinanie) druga.style.top = dol + "px"; return; }
      if (ma) {
        // przyklejenie: razem z wysuwanym paskiem albo (gdy pasek już jest) od razu, cień narasta
        zakonczOdpinanie();
        druga.style.top = dol + "px";
        if (zPaska !== true) {
          // pasek menu już stoi na miejscu, a belka dochodzi do niego przewijaniem – przyklejenie od razu
          druga.classList.add("bez-przejscia", "usluga__podmenu--linie");
          druga.classList.remove("usluga__podmenu--ukryte"); reflow();
          druga.classList.remove("bez-przejscia", "usluga__podmenu--linie");
        } else {
          // pasek menu właśnie się wysuwa – druga belka wysuwa się razem z nim, tym samym ruchem
          druga.classList.remove("usluga__podmenu--ukryte");
        }
        pokazDostepnosc(true);
        if (ul1 && ul2) ul2.scrollLeft = ul1.scrollLeft;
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
        if (ul1 && ul2) ul1.scrollLeft = ul2.scrollLeft;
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
    const naZmiane = () => ustaw(true);
    new MutationObserver(naZmiane).observe(naglowekP, { attributes: true, attributeFilter: ["class"] });
    window.addEventListener("scroll", () => requestAnimationFrame(() => ustaw(false)), { passive: true });
    window.addEventListener("resize", () => ustaw(false));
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
        if (naglowek.classList.contains("naglowek--bez-cienia")) tlo.style.boxShadow = "none";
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
      naglowek.classList.remove("naglowek--pasek", "naglowek--ukryty", "naglowek--odjazd", "naglowek--wejscie", "naglowek--bez-cienia");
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


  /* ---------- 2. Przechodzenie między specjalizacjami bez przeładowania ----------
     Treść przesuwa się w lewo lub w prawo (jak przejście między stroną główną a blogiem: 0,8 s),
     belki stoją w miejscu, przewinięcie strony zostaje takie samo. */
  function przejdz(adres, kierunek, zHistorii) {
    if (przejdz.trwa) return;
    const cel = new URL(adres, location.href);
    if (!zHistorii && cel.pathname === location.pathname) return;
    przejdz.trwa = true;
    poprzednia = cel.pathname;
    pobierz(cel.pathname).then((html) => {
      const dok = new DOMParser().parseFromString(html, "text/html");
      const nowyMain = dok.querySelector("main.usluga__uklad"), noweStrzalki = dok.querySelector(".usluga__strzalki");
      if (!nowyMain) { location.href = cel.href; return; }
      const staryMain = document.querySelector("main.usluga__uklad");
      // podmiana danych strony
      document.title = dok.title;
      ["meta[name=description]", "link[rel=canonical]", 'script[type="application/ld+json"]'].forEach((sel) => {
        const a = document.querySelector(sel), b = dok.querySelector(sel); if (a && b) a.replaceWith(document.importNode(b, true));
      });
      document.querySelectorAll('link[rel=alternate][hreflang]').forEach((l) => {
        const n = dok.querySelector(`link[rel=alternate][hreflang="${l.getAttribute("hreflang")}"]`); if (n) l.href = n.href;
      });
      document.querySelectorAll(".kontakt__jezyk a").forEach((l) => {
        const n = dok.querySelector(`.kontakt__jezyk a[hreflang="${l.getAttribute("hreflang")}"]`); if (n) l.setAttribute("href", n.getAttribute("href"));
      });
      document.body.dataset.usluga = dok.body.dataset.usluga || "";
      // obwódka bieżącej specjalizacji w obu belkach (gaśnie i zapala się łagodnie)
      document.querySelectorAll(".usluga__podmenu a").forEach((a) => {
        if (new URL(a.href).pathname === cel.pathname) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      });
      wysrodkujBelki(true);
      // strzałki boczne
      const stareStrzalki = document.querySelector(".usluga__strzalki");
      if (stareStrzalki && noweStrzalki) {
        stareStrzalki.querySelectorAll(".usluga__strzalka").forEach((a, i) => {
          const b = noweStrzalki.querySelectorAll(".usluga__strzalka")[i]; if (!b) return;
          a.setAttribute("href", b.getAttribute("href")); a.setAttribute("aria-label", b.getAttribute("aria-label"));
          a.querySelector(".usluga__strzalka-nazwa").textContent = b.querySelector(".usluga__strzalka-nazwa").textContent;
        });
        zmierzNazwy();
      }
      if (!zHistorii) history.pushState({ usluga: cel.pathname }, "", cel.pathname);
      const wstaw = document.importNode(nowyMain, true);
      // przesunięcie jak przy przejściu strona główna ↔ blog (tam też bez względu na ustawienie „ogranicz ruch”)
      const bezRuchu = typeof wstaw.animate !== "function";
      if (bezRuchu) { staryMain.replaceWith(wstaw); przejdz.trwa = false; return; }
      // przesunięcie: stara treść wyjeżdża, nowa wjeżdża z drugiej strony
      const y = window.scrollY;
      const korzen = document.documentElement;
      korzen.style.overflowX = "clip";
      Object.assign(staryMain.style, { position: "absolute", top: staryMain.offsetTop + "px", left: "0", right: "0", width: getComputedStyle(staryMain).width === "auto" ? "" : "" });
      staryMain.setAttribute("aria-hidden", "true"); staryMain.inert = true;
      staryMain.after(wstaw);
      window.scrollTo(0, y);
      const czas = { duration: 800, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "both" };
      const a1 = staryMain.animate([{ transform: "none" }, { transform: `translateX(${-100 * kierunek}%)` }], czas);
      const a2 = wstaw.animate([{ transform: `translateX(${100 * kierunek}%)` }, { transform: "none" }], czas);
      Promise.all([a1.finished, a2.finished]).catch(() => {}).then(() => {
        staryMain.remove(); a2.cancel(); korzen.style.overflowX = "";
        przejdz.trwa = false;
        try { if (window.gtag) window.gtag("event", "page_view", { page_location: location.href, page_title: document.title }); } catch (e) {}
      });
    }).catch(() => { location.href = cel.href; });
  }
  const pamiec = {};
  function pobierz(sciezka) {
    if (!pamiec[sciezka]) pamiec[sciezka] = fetch(sciezka, { credentials: "same-origin" }).then((r) => { if (!r.ok) throw 0; return r.text(); })
      .catch((e) => { delete pamiec[sciezka]; throw e; });
    return pamiec[sciezka];
  }
  const kolejnosc = () => [...document.querySelectorAll(".usluga__podmenu:not(.usluga__podmenu--pasek) a")].map((a) => new URL(a.href).pathname);
  const kierunekDo = (sciezka) => { const k = kolejnosc(); return k.indexOf(sciezka) >= k.indexOf(location.pathname) ? 1 : -1; };
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest(".usluga__podmenu a, .usluga__strzalka");
    if (!a) return;
    e.preventDefault();
    const sc = new URL(a.href).pathname;
    const k = a.classList.contains("usluga__strzalka--lewo") ? -1 : a.classList.contains("usluga__strzalka--prawo") ? 1 : kierunekDo(sc);
    a.blur();
    przejdz(a.href, k);
  });
  // wcześniejsze pobranie po najechaniu – przejście startuje bez czekania
  document.addEventListener("pointerover", (e) => {
    const a = e.target.closest && e.target.closest(".usluga__podmenu a, .usluga__strzalka");
    if (a) pobierz(new URL(a.href).pathname).catch(() => {});
  });
  history.replaceState({ usluga: location.pathname }, "", location.href);
  var poprzednia = location.pathname;
  window.addEventListener("popstate", () => {
    const k = kolejnosc(), sc = location.pathname;
    const kier = k.indexOf(sc) >= k.indexOf(poprzednia) ? 1 : -1;
    if (przejdz.trwa) { location.reload(); return; }
    przejdz(sc, kier, true);
  });
})();
