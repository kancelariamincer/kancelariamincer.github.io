/* wersja 167 */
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
  // przejścia między stronami (View Transitions): ze strony usługi na każdą inną stronę – pasek menu
  // zostaje w miejscu (tylko przechodzi w postać nowej strony), a treść razem z belką specjalizacji
  // odjeżdża w górę pod pasek i wciąga za sobą treść nowej strony. Na stronę usługi – bez animacji.
  const uslugaRe = /^\/(en\/)?(mediacje-i-ugody|prawo-spadkowe|odszkodowania|obsluga-przedsiebiorcow|prawo-karne|prawo-rodzinne|prawo-pracy|prawo-rzeczowe|odzyskiwanie-dlugow|mediation|inheritance-law|personal-injury|business-law|criminal-law|family-law|employment-law|property-law|debt-recovery)\/?$/;
  const naUsluge = (u) => { try { const x = new URL(u, location.href); return x.origin !== location.origin || uslugaRe.test(x.pathname); } catch (e) { return true; } };
  let ostatniKlik = "";
  document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest("a[href]"); if (a) ostatniKlik = a.href; }, true);
  const cichoVT = (vt) => ["ready", "finished", "updateCallbackDone"].forEach((k) => { const o = vt[k]; if (o && o.catch) o.catch(() => {}); });
  window.addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    cichoVT(e.viewTransition);
    let cel = "";
    try { cel = e.activation && e.activation.entry ? e.activation.entry.url : ""; } catch (x) {}
    cel = cel || ostatniKlik;
    if (cel && naUsluge(cel)) { e.viewTransition.skipTransition(); return; }
    e.viewTransition.types.add("z-uslugi");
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
      // dystans: cała szerokość okna + zapas na cień zdjęcia, żeby treść w pełni chowała się za krawędzią
      const d = window.innerWidth + 60;
      const a1 = staryMain.animate([{ transform: "none" }, { transform: `translateX(${-d * kierunek}px)` }], czas);
      const a2 = wstaw.animate([{ transform: `translateX(${d * kierunek}px)` }, { transform: "none" }], czas);
      Promise.all([a1.finished, a2.finished]).catch(() => {}).then(() => {
        staryMain.remove(); a2.cancel(); korzen.style.overflowX = "";
        aktualizujUkrycieKontaktu();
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
    if (/^\/en\//.test(location.pathname) !== (document.documentElement.lang === "en")) { zmienJezyk(location.href, true); return; }
    const k = kolejnosc(), sc = location.pathname;
    const kier = k.indexOf(sc) >= k.indexOf(poprzednia) ? 1 : -1;
    if (przejdz.trwa) { location.reload(); return; }
    przejdz(sc, kier, true);
  });

  /* ---------- 6. Zmiana języka bez przeładowania (jak na stronie głównej i na blogu) ----------
     Teksty gasną falą litera po literze, a nowe zapalają się za nią (nakładka 3 liter).
     Belka specjalizacji jest jedną linijką: fala biegnie przez wszystkie nazwy po kolei. */
  const ATR = ["href", "src", "alt", "title", "aria-label", "lang", "hreflang", "aria-current", "data-tekst", "rel"];
  const KONT = [".naglowek", ".usluga__podmenu:not(.usluga__podmenu--pasek)", "main.usluga__uklad", ".usluga__strzalki", ".kontakt", ".blog-stopka", "#zgody"];
  const pomin = (x) => x.matches(".zj-stary, .zj-nowy, .zj-tlo-paska, .zj-sygnet") || !!x.closest(".zj-stary, .zj-nowy");
  const sygn = (el) => [el, ...el.querySelectorAll("*")].filter((x) => !pomin(x)).map((x) => x.tagName).join("|");
  const elementy = (el) => [el, ...el.querySelectorAll("*")].filter((x) => !pomin(x));
  const wlasnyTekst = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  // bloki tekstu: element z własnym tekstem albo najbliższy blokowy przodek elementu w linii
  function blokiTekstu(kont) {
    const lista = [];
    elementy(kont).forEach((x) => {
      if (!wlasnyTekst(x)) return;
      let b = x;
      while (b !== kont && getComputedStyle(b).display === "inline") b = b.parentElement;
      if (!lista.includes(b)) lista.push(b);
    });
    return lista.filter((b) => !lista.some((c) => c !== b && c.contains(b)));
  }
  function naLitery(el) {
    const litery = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), wezly = [];
    while (w.nextNode()) wezly.push(w.currentNode);
    wezly.forEach((t) => {
      const frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach((kaw) => {
        if (!kaw) return;
        if (/^\s+$/.test(kaw)) { frag.appendChild(document.createTextNode(kaw)); return; }
        const sl = document.createElement("span"); sl.style.whiteSpace = "nowrap";
        [...kaw].forEach((z) => { const l = document.createElement("span"); l.textContent = z; sl.appendChild(l); litery.push(l); });
        frag.appendChild(sl);
      });
      t.replaceWith(frag);
    });
    return litery;
  }
  // przygotowuje blok: nowy tekst w miejscu, stary – nakładka w tym samym miejscu; zwraca litery obu
  function przygotuj(el, nowyHTML) {
    const st = getComputedStyle(el);
    // pigułki i pozycje menu (w linii albo w rzędzie flex) zmieniają szerokość płynnie, w rytmie fali
    const plynnaSzer = st.display.startsWith("inline") || /flex/.test(getComputedStyle(el.parentElement).display);
    const w0 = plynnaSzer ? el.getBoundingClientRect().width : 0;
    const stary = document.createElement("span");
    stary.setAttribute("aria-hidden", "true");
    stary.className = "zj-stary";
    stary.innerHTML = el.innerHTML;
    Object.assign(stary.style, { left: st.paddingLeft, top: st.paddingTop, right: st.paddingRight, textAlign: st.textAlign });
    el.innerHTML = nowyHTML;
    if (st.position === "static") el.classList.add("zj-wzgledny");
    el.appendChild(stary);
    const ls = naLitery(stary);
    const nowy = document.createElement("span"); nowy.className = "zj-nowy";
    // w kontenerze flex (pozycje menu) nowy tekst musi być jednym elementem – inaczej słowa
    // stałyby się osobnymi elementami rzędu, bez spacji między nimi
    if (/flex/.test(st.display)) nowy.style.display = "inline";
    while (el.firstChild !== stary) nowy.appendChild(el.firstChild);
    el.insertBefore(nowy, stary);
    const wynik = { el, nowyHTML, ls, ln: naLitery(nowy) };
    if (plynnaSzer) {
      Object.assign(stary.style, { right: "auto", whiteSpace: "nowrap" });
      el.style.whiteSpace = "nowrap";
      wynik.w0 = w0; wynik.w1 = el.getBoundingClientRect().width;
      el.style.boxSizing = "border-box"; el.style.width = w0 + "px";
    }
    return wynik;
  }
  // fala przez grupę bloków (jedna linijka) – 600 ms jak na blogu
  function fala(grupa) {
    const ls = grupa.flatMap((g) => g.ls), ln = grupa.flatMap((g) => g.ln);
    const krok = (grupa.dlugo ? 1000 : 600) / (Math.max(ls.length, ln.length) + 9);
    ls.forEach((l, i) => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: krok * 10, delay: i * krok, fill: "forwards" }));
    ln.forEach((l, i) => l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: krok * 10, delay: (i + 7) * krok, fill: "backwards" }));
    let poz = 0;
    grupa.forEach((g) => {
      if (g.w0 !== undefined) {
        const n = Math.max(g.ls.length, g.ln.length);
        g.el.animate([{ width: g.w0 + "px" }, { width: g.w1 + "px" }], { duration: (n + 9) * krok, delay: poz * krok, easing: "ease-in-out", fill: "forwards" });
      }
      poz += g.ls.length;
    });
    setTimeout(() => grupa.forEach((g) => {
      g.el.innerHTML = g.nowyHTML; g.el.classList.remove("zj-wzgledny");
      if (g.w0 !== undefined) { g.el.getAnimations().forEach((a) => a.cancel()); ["width", "boxSizing", "whiteSpace"].forEach((k) => { g.el.style[k] = ""; }); }
    }),
      krok * (Math.max(ls.length, ln.length) + 17) + 50);
  }
  const naEkranie = (el) => { if (!el.getClientRects().length) return false; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight && getComputedStyle(el).visibility !== "hidden"; };
  function kopiujAtr(a, b) {
    const ea = elementy(a), eb = elementy(b);
    ea.forEach((x, i) => { const y = eb[i]; if (!y) return; ATR.forEach((n) => { if (y.hasAttribute(n)) { if (x.getAttribute(n) !== y.getAttribute(n)) x.setAttribute(n, y.getAttribute(n)); } else if (x.hasAttribute(n)) x.removeAttribute(n); }); });
  }
  let zmianaJ = false;
  async function zmienJezyk(url, zHistorii) {
    if (zmianaJ || przejdz.trwa) return;
    zmianaJ = true;
    try {
      const cel = new URL(url, location.href);
      const dok = new DOMParser().parseFromString(await pobierz(cel.pathname), "text/html");
      if (dok.documentElement.lang === document.documentElement.lang) { zmianaJ = false; return; }
      const pary = KONT.map((sel) => [document.querySelector(sel), dok.querySelector(sel.replace(":not(.usluga__podmenu--pasek)", ""))]);
      if (pary.some(([a, b]) => !a || !b)) throw new Error("brak");
      // adres najpierw (względne ścieżki), potem dane dokumentu
      if (!zHistorii) history.pushState({ usluga: cel.pathname }, "", cel.pathname);
      poprzednia = cel.pathname;
      document.documentElement.lang = dok.documentElement.lang;
      document.title = dok.title;
      ["meta[name=description]", "link[rel=canonical]", 'script[type="application/ld+json"]'].forEach((sel) => {
        const a = document.querySelector(sel), b = dok.querySelector(sel); if (a && b) a.replaceWith(document.importNode(b, true));
      });
      ["og:title", "og:description", "og:url", "og:locale", "og:locale:alternate"].forEach((n) => {
        const a = document.querySelector(`meta[property="${n}"]`), b = dok.querySelector(`meta[property="${n}"]`); if (a && b) a.setAttribute("content", b.getAttribute("content"));
      });
      document.body.dataset.usluga = dok.body.dataset.usluga || "";
      const bezAnimacji = typeof document.body.animate !== "function";
      const grupyFali = [];
      let mainInny = null;
      pary.forEach(([a, b], i) => {
        if (sygn(a) !== sygn(b)) {
          if (KONT[i] === "main.usluga__uklad") { mainInny = [a, b]; return; }
          throw new Error("inna struktura " + KONT[i]);
        }
        const ba = blokiTekstu(a), bb = blokiTekstu(b);
        // bloki muszą się zgadzać 1:1 – liczone po strukturze, więc po indeksie w drzewie
        const ea = elementy(a), eb = elementy(b);
        const zmiany = ba.map((x) => [x, eb[ea.indexOf(x)]]).filter(([x, y]) => y && x.innerHTML !== y.innerHTML);
        kopiujAtr(a, b);
        const jedenWiersz = KONT[i].startsWith(".usluga__podmenu");
        const grupa = [];
        zmiany.forEach(([x, y]) => {
          if (bezAnimacji || !naEkranie(x) || x.matches(".usluga__strzalka-nazwa")) { x.innerHTML = y.innerHTML; return; }
          const g = przygotuj(x, y.innerHTML);
          if (jedenWiersz) grupa.push(g); else grupyFali.push([g]);
        });
        if (grupa.length) { grupa.dlugo = true; grupyFali.push(grupa); }   // cała belka – jak długi wiersz na stronie głównej (1 s)
      });
      // przyklejona kopia belki – te same nazwy (jedna linijka, jak belka pod nagłówkiem)
      const pasek = document.querySelector(".usluga__podmenu--pasek"), wzorBelki = dok.querySelector(".usluga__podmenu");
      if (pasek && wzorBelki) {
        const la = [...pasek.querySelectorAll("a")], lb = [...wzorBelki.querySelectorAll("a")];
        const grupa = [];
        la.forEach((x, i) => {
          const y = lb[i]; if (!y) return;
          ["href", "aria-current"].forEach((n) => { if (y.hasAttribute(n)) x.setAttribute(n, y.getAttribute(n)); else x.removeAttribute(n); });
          if (x.innerHTML === y.innerHTML) return;
          if (bezAnimacji || !naEkranie(x)) x.innerHTML = y.innerHTML; else grupa.push(przygotuj(x, y.innerHTML));
        });
        if (grupa.length) { grupa.dlugo = true; grupyFali.push(grupa); }
        const nav = wzorBelki.getAttribute("aria-label"); if (nav) pasek.setAttribute("aria-label", nav);
      }
      grupyFali.forEach(fala);
      if (mainInny) {
        // inny układ treści (np. inna liczba wpisów) – treść przenika się w całości
        const [a, b] = mainInny, nowyM = document.importNode(b, true);
        if (bezAnimacji) a.replaceWith(nowyM);
        else { const z = a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
          z.onfinish = () => { a.replaceWith(nowyM); nowyM.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 }); }; }
      }
      zmierzNazwy();
      wysrodkujBelki(false);
      document.querySelectorAll(".rok").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
      setTimeout(() => { zmierzNazwy(); zmianaJ = false; aktualizujUkrycieKontaktu(); }, 1300);
    } catch (e) {
      location.href = url;                       // awaryjnie: zwykłe przejście
    }
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".kontakt__jezyk a");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    a.blur();
    if (a.hasAttribute("aria-current")) return;
    zmienJezyk(a.href, false);
  });

  /* ---------- 7. Dane kontaktowe w rogu i gradient chowają się przed częścią „Kontakt”
     (jak na stronie głównej przed sekcją kontaktu) ---------- */
  const blokKontaktuU = document.querySelector(".kontakt--usluga"), gradientU = document.querySelector(".gradient-kontakt");
  const ograniczU = (x) => Math.min(1, Math.max(0, x));
  function aktualizujUkrycieKontaktu() {
    if (!blokKontaktuU) return;
    const kontaktTresc = document.querySelector("main.usluga__uklad:not([aria-hidden]) .usluga__kontakt");
    const naglowekKontaktu = kontaktTresc && kontaktTresc.previousElementSibling;
    if (!naglowekKontaktu || getComputedStyle(blokKontaktuU).position !== "fixed") {
      blokKontaktuU.style.opacity = ""; blokKontaktuU.style.visibility = ""; if (gradientU) gradientU.style.opacity = ""; return;
    }
    // początek: gdy nagłówek „Kontakt” zbliża się do danych w rogu (a jeśli przy wczytaniu jest już
    // niżej na ekranie – od razu od tego miejsca, żeby na górze strony dane były w pełni widoczne);
    // koniec – zawsze osiągalny przy przewijaniu (także na krótkich stronach)
    const vh = window.innerHeight, g = naglowekKontaktu.getBoundingClientRect().top;
    const g0 = g + window.scrollY, maxY = document.documentElement.scrollHeight - vh;
    const B = blokKontaktuU.getBoundingClientRect().top;
    const minG = g0 - maxY + 10;
    const start = Math.min(g0, B + 100);
    const koniecK = Math.min(start - 80, Math.max(B - 150, minG));
    const koniecG = Math.min(start - 80, Math.max(B - 150 - vh * 0.15, minG));
    const k = ograniczU((g - koniecK) / Math.max(1, start - koniecK));      // dane gasną, zanim treść „Kontakt” do nich dojdzie
    const gr = ograniczU((g - koniecG) / Math.max(1, start - koniecG));     // gradient – razem z nimi, nieco dłużej
    blokKontaktuU.style.opacity = k.toFixed(3);
    blokKontaktuU.style.visibility = k > 0.01 ? "visible" : "hidden";
    if (gradientU) gradientU.style.opacity = gr.toFixed(3);
  }
  let ramkaU = 0;
  const planujU = () => { if (!ramkaU) ramkaU = requestAnimationFrame(() => { ramkaU = 0; aktualizujUkrycieKontaktu(); }); };
  window.addEventListener("scroll", planujU, { passive: true });
  window.addEventListener("resize", planujU);
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(planujU);
  planujU();
})();
