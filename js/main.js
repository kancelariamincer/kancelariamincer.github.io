/* wersja 167 */
/* =========================================================
   Kancelaria Adwokacka – skrypty strony
   1. Dane kontaktowe i gradient przy przewijaniu
   2. Animacje wejścia: linijki tekstu + odsłanianie zdjęć
   3. Płynne przewijanie do sekcji (menu)
   4. Okienka z opisem usług
   5. Wybór aplikacji map (Google / Apple)
   6. Mapa interaktywna (Leaflet + OpenStreetMap)
   7. Formularz (tymczasowo nieaktywny)
   ========================================================= */
(function () {
  "use strict";

  const root = document.documentElement;
  const strona2 = document.getElementById("o-mnie") || document.getElementById("specjalizacje");   // pierwsza strona po stronie startowej
  const strona3 = document.getElementById("kontakt");
  const ogranicz = (v) => Math.min(1, Math.max(0, v));
  const wygladz = (t) => t * t * (3 - 2 * t); // smoothstep
  const malyRuch = window.matchMedia("(prefers-reduced-motion: reduce)");
  const animacje = root.classList.contains("anim");

  /* =========================================================
     1. Dane kontaktowe: duży wariant (strona 1) → mały (strona 2),
        godziny w miejscu; znikanie przed stroną 3; gradient → 0.
     ========================================================= */
  const PROPORCJA = 343 / 497; // szerokość e-maila: mały / duży wariant
  const blokKontaktu = document.querySelector(".kontakt");

  function aktualizujKontakt() {
    const vh = window.innerHeight;
    const y = window.scrollY;
    const start2 = strona2.offsetTop;
    const p = wygladz(ogranicz(y / Math.max(1, start2 - vh * 0.4)));
    root.style.setProperty("--duzy-krycie", ogranicz(1 - p / 0.5).toFixed(3));
    root.style.setProperty("--maly-krycie", ogranicz((p - 0.5) / 0.5).toFixed(3));
    root.style.setProperty("--duzy-skala", (1 - p * (1 - PROPORCJA)).toFixed(4));
    root.style.setProperty("--maly-skala", (1 / PROPORCJA - p * (1 / PROPORCJA - 1)).toFixed(4));

    const gora3 = strona3.getBoundingClientRect().top;
    let k = ogranicz((gora3 - vh * 0.65) / (vh * 0.3));
    const g = ogranicz((gora3 - vh * 0.4) / (vh * 0.6));
    const gradientKrycie = g;   // okienko usługi leży teraz nad danymi kontaktowymi – nic nie chowamy
    // krycie ustawiane wprost na elemencie (pewniejsze w Safari na iPadzie niż zmienne CSS)
    blokKontaktu.style.opacity = k.toFixed(3);
    blokKontaktu.style.visibility = k > 0.01 ? "visible" : "hidden";
    root.style.setProperty("--gradient", gradientKrycie.toFixed(3));
  }

  /* =========================================================
     2. Animacje wejścia
     a) Linijki tekstu i elementy wchodzą na krycie (opacity),
        każda kolejna startuje po 15% czasu poprzedniej – zazębiają się.
     b) Zdjęcia w tle odsłania przesuwający się gradient,
        którego strefa przejścia ma 1/3 wysokości ekranu.
     ========================================================= */
  const CZAS_LINII = 900;               // ms – czas pojawiania się jednej linijki
  const ZAKLADKA = 0.15 * CZAS_LINII;   // 15% → kolejna linijka startuje po 135 ms

  // grupy: [elementy-kontenery, linijki w kolejności czytania]
  const grupy = [];
  function dodajGrupe(kontenery, linie) {
    grupy.push({ kontenery, linie, pokazana: false });
  }
  dodajGrupe(
    [document.querySelector(".naglowek"), document.getElementById("kancelaria")],
    [...document.querySelectorAll(".naglowek .linia, #kancelaria .linia"), document.querySelector(".kontakt__wnetrze")]
  );
  document.querySelectorAll(".sekcja--omnie, .sekcja--uslugi, .sekcja--kontakt, .sekcja--faq, .stopka").forEach((el) =>
    dodajGrupe([el], [...el.querySelectorAll(".linia")])
  );
  root.style.setProperty("--czas-linii", CZAS_LINII + "ms");

  function pokazGrupe(gr, natychmiast) {
    if (gr.pokazana) return;
    gr.pokazana = true;
    gr.linie.forEach((el, i) => {
      if (natychmiast) el.classList.add("bez-animacji");
      else el.style.setProperty("--opoznienie", Math.round(i * ZAKLADKA) + "ms");
      el.classList.add("widoczna");
    });
  }

  // tło
  const tla = document.querySelector(".tla");
  let krawedz = 0, celKrawedzi = 0, animTla = null;
  function ustawTlo() {
    const pas = window.innerHeight / 3;
    tla.style.setProperty("--pas", pas.toFixed(0) + "px");
    tla.style.setProperty("--odkryj", krawedz.toFixed(1) + "px");
  }
  function krokTla() {
    const roznica = celKrawedzi - krawedz;
    if (Math.abs(roznica) < 0.5) { krawedz = celKrawedzi; ustawTlo(); animTla = null; return; }
    krawedz += roznica * 0.045;          // płynne doganianie celu (ok. 1,5 s)
    ustawTlo();
    animTla = requestAnimationFrame(krokTla);
  }
  function odslonDo(y, natychmiast) {
    if (y <= celKrawedzi) return;
    celKrawedzi = y;
    if (natychmiast) { krawedz = Math.max(krawedz, y); ustawTlo(); }
    if (!animTla) animTla = requestAnimationFrame(krokTla);
  }

  // telefon: strony 2 i 3 animują się dopiero po pierwszym przesunięciu palcem w górę
  const telefonWejscia = window.matchMedia("(max-width: 1099px)");
  let przesunieto = false;
  function sprawdzWejscia() {
    if (!animacje) return;
    if (window.scrollY > 5) przesunieto = true;
    const vh = window.innerHeight;
    grupy.forEach((gr, i) => {
      if (gr.pokazana) return;
      if (i > 0 && telefonWejscia.matches && !przesunieto) return;
      const r = gr.kontenery[0].getBoundingClientRect();
      if (r.bottom < 0) pokazGrupe(gr, true);          // już przewinięta – bez animacji
      else if (r.top < vh * 0.8) pokazGrupe(gr, false); // wjeżdża na ekran
    });
    odslonDo(window.scrollY + vh + vh / 3, false);
  }

  if (animacje) {
    krawedz = window.scrollY;           // zaczynamy od górnej krawędzi ekranu
    ustawTlo();
  } else {
    grupy.forEach((gr) => pokazGrupe(gr, true));
  }

  /* =========================================================
     2b. Pasek menu przy przewijaniu
     Po zjechaniu poniżej nagłówka: smukły pasek u góry ekranu.
     W dół – chowa się, w górę – wraca. Pogrubiona aktualna sekcja.
     ========================================================= */
  const naglowek = document.querySelector(".naglowek");
  const linkiMenu = [...document.querySelectorAll(".menu a")];
  let ostatnieY = window.scrollY;
  let ukryjPoKlikniecie = false;
  let dolNaglowka = 0;

  function pokazZwyklyNaglowek() {
    if (!naglowek.classList.contains("naglowek--pasek")) return;
    naglowek.classList.add("bez-przejscia");
    naglowek.classList.remove("naglowek--pasek", "naglowek--ukryty", "naglowek--odjazd");
    void naglowek.offsetWidth;
    naglowek.classList.remove("bez-przejscia");
    naglowek.classList.remove("naglowek--wejscie");
    void naglowek.offsetWidth;
    naglowek.classList.add("naglowek--wejscie");
    setTimeout(() => naglowek.classList.remove("naglowek--wejscie"), 600);
  }

  let pasekWstrzymany = false;           // zmiana języka: korekta przewinięcia nie może wysuwać paska menu
  function aktualizujPasek() {
    const y = window.scrollY;
    if (pasekWstrzymany) { ostatnieY = y; return; }
    if (root.classList.contains("vt-z-uslugi")) { ostatnieY = y; return; }   // trwa przejście ze strony usługi – pasek stoi
    const pasek = naglowek.classList.contains("naglowek--pasek");
    if (!pasek) dolNaglowka = naglowek.offsetTop + naglowek.offsetHeight;  // naturalne położenie
    const prog = dolNaglowka + 40;                                        // nagłówek już poza ekranem
    if (!pasek && y > prog) {
      // wejście w tryb paska – startuje schowany, bez mignięcia
      naglowek.classList.add("bez-przejscia", "naglowek--pasek", "naglowek--ukryty");
      void naglowek.offsetWidth;
      naglowek.classList.remove("bez-przejscia");
    } else if (pasek && y <= 2 && root.classList.contains("z-uslugi-morf") && window.zjMorfPaska) {
      // po przejściu ze strony usługi: pasek nie odjeżdża – zmienia się w nagłówek w miejscu
      root.classList.remove("z-uslugi-morf");
      window.zjMorfPaska(naglowek);
    } else if (pasek && y <= 2) {
      // sama góra strony: pasek odjeżdża za górną krawędź (ease-out, cień gaśnie przed końcem),
      // potem pojawia się zwykły nagłówek, a logotypy rosną z 60% i wychodzą z przezroczystości
      // (odjeżdża kopia paska – w tej samej chwili prawdziwy nagłówek wraca, a logotypy zaczynają rosnąć)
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
      pokazZwyklyNaglowek();
    } else if (pasek) {
      if (ukryjPoKlikniecie || y > ostatnieY + 3) {
        naglowek.classList.add("naglowek--ukryty");
      } else if (y < ostatnieY - 3) {
        naglowek.classList.remove("naglowek--ukryty", "naglowek--odjazd");
      }
    }
    ostatnieY = y;
    // pogrubienie aktualnej sekcji – od razu, także w zwykłym nagłówku
    const h = biezacaSekcja();
    linkiMenu.forEach((a) => a.classList.toggle("aktywny", a.getAttribute("href") === h));
  }

  /* bieżący rok w stopce (nie trzeba go zmieniać co roku) */
  function ustawRok() {
    document.querySelectorAll(".rok").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  }
  ustawRok();
  setTimeout(aktualizujPasek, 0);   // od razu po wczytaniu: pogrubiony przycisk bieżącej sekcji

  /* Strona "O mnie": gdy tekst zbliży się do zdjęcia na mniej niż 50 px (np. iPad),
     zdjęcie zwęża się proporcjonalnie (prawa krawędź zostaje na miejscu, środek w pionie też) */
  function dopasujZdjecieOMnie() {
    const z = document.querySelector(".omnie__zdjecie"), podpis = document.querySelector(".omnie__podpis");
    if (!z) return;
    ["left", "width", "height", "top"].forEach((w) => { z.style[w] = ""; if (podpis) podpis.style[w] = ""; });
    if (window.matchMedia("(max-width: 1099px)").matches) return;
    let prawa = 0;
    document.querySelectorAll(".naglowek-sekcji--omnie, .tekst--omnie .linia, .omnie__social").forEach((e) => {
      const r = document.createRange(); r.selectNodeContents(e);
      for (const q of r.getClientRects()) prawa = Math.max(prawa, q.right);
    });
    const zr = z.getBoundingClientRect();
    // prawa krawędź zdjęcia zawsze równo z prawą krawędzią skrajnie prawego kafla usług (1549 px na 1728)
    const prawaZdj = zr.right;
    if (zr.left - prawa >= 50) return;
    const lewa = Math.max(zr.left, prawa + 50), w = Math.max(80, prawaZdj - lewa), h = Math.min(zr.height, zr.height * (w / zr.width));
    const top = parseFloat(getComputedStyle(z).top) + (zr.height - h) / 2;
    Object.assign(z.style, { left: lewa + "px", width: w + "px", height: h + "px", top: top + "px" });
    if (podpis) { podpis.style.width = (lewa - 40) + "px"; podpis.style.top = (top + h - 16) + "px"; }
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(dopasujZdjecieOMnie);

  /* Zdjęcie na stronie "O mnie": animacja wejścia przy każdym pojawieniu się na ekranie po wczytaniu strony
     (najpierw szybko z przezroczystości, potem rozszerzanie z 50% do 100% i zaokrąglenie z 2× do docelowego) */
  const zdjecieOMnie = document.querySelector(".omnie__zdjecie");
  if (zdjecieOMnie && !malyRuch.matches && "IntersectionObserver" in window) {
    zdjecieOMnie.classList.add("zdjecie--czeka");
    zdjecieOMnie.loading = "eager";
    new IntersectionObserver((wpisy, obs) => {
      if (!wpisy[0].isIntersecting) return;
      obs.disconnect();
      // start dopiero po zdekodowaniu obrazu – bez szarpnięcia w trakcie animacji
      (zdjecieOMnie.decode ? zdjecieOMnie.decode() : Promise.resolve()).catch(() => {}).then(() => requestAnimationFrame(() => {
        zdjecieOMnie.classList.remove("zdjecie--czeka");
        zdjecieOMnie.classList.add("zdjecie--wejscie");
      }));
    }, { threshold: 0.25 }).observe(zdjecieOMnie);
  }

  /* Stopka: jeśli którykolwiek link do wpisu łamie się na więcej niż 2 linijki, w każdej kolumnie zostaje po jednym linku */
  function linkiStopki() {
    const kolumny = [...document.querySelectorAll(".stopka__kolumna")];
    kolumny.forEach((k) => k.classList.remove("stopka__kolumna--jeden"));
    // tylko w tej kolumnie, w której któryś link ma więcej niż 2 linijki
    kolumny.forEach((k) => {
      const za_dlugi = [...k.querySelectorAll("a")].some((a) => {
        const r = document.createRange(); r.selectNodeContents(a);
        return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top / 4))).size > 2;
      });
      k.classList.toggle("stopka__kolumna--jeden", za_dlugi);
    });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(linkiStopki);
  window.addEventListener("resize", linkiStopki);
  window.addEventListener("resize", dopasujZdjecieOMnie);

  /* wspólna obsługa przewijania */
  let zaplanowane = false;
  function naPrzewiniecie() {
    if (zaplanowane) return;
    zaplanowane = true;
    requestAnimationFrame(() => { aktualizujKontakt(); sprawdzWejscia(); aktualizujPasek(); zaplanowane = false; });
  }
  window.addEventListener("scroll", naPrzewiniecie, { passive: true });
  window.addEventListener("resize", naPrzewiniecie);
  aktualizujKontakt();
  // start: strona 1 buduje się po wczytaniu czcionek
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    requestAnimationFrame(() => {
      if (animacje && window.scrollY < window.innerHeight) pokazGrupe(grupy[0], false);
      sprawdzWejscia();
    });
  });

  /* =========================================================
     3. Płynne przewijanie do sekcji
     Odstęp od górnej krawędzi ekranu do tytułu = odstęp od dolnej
     krawędzi bloku do dolnej krawędzi ekranu. Oba tytuły ("ZAKRES USŁUG"
     i "NASZE BIURA…") lądują dzięki temu w tym samym miejscu.
     ========================================================= */
  const CZAS_PRZEWIJANIA = 2400;
  const KRZYWA = [0.3, 0.0, 0.0, 1.0];   // łagodny start, bardzo długie wyhamowanie

  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const fx = (t) => ((ax * t + bx) * t + cx) * t;
    const fy = (t) => ((ay * t + by) * t + cy) * t;
    return function (x) {
      let lo = 0, hi = 1, t = x;
      for (let i = 0; i < 30; i++) {
        const v = fx(t);
        if (Math.abs(v - x) < 1e-6) break;
        if (v < x) lo = t; else hi = t;
        t = (lo + hi) / 2;
      }
      return fy(t);
    };
  }
  const krzywa = bezier.apply(null, KRZYWA);

  // górna krawędź liter tytułu (bez pustego miejsca nad literami)
  function goraLiter(el) {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const c = document.createElement("canvas").getContext("2d");
    c.font = st.fontSize + " " + st.fontFamily;
    const m = c.measureText(el.textContent.trim());
    const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    return r.top + (r.height - (asc + desc)) / 2 + (asc - m.actualBoundingBoxAscent);
  }

  const CELE = {
    "#kancelaria": null,
    "#o-mnie": () => [document.querySelector(".naglowek-sekcji--omnie"), document.querySelectorAll(".omnie__zdjecie")],
    "#specjalizacje": () => [document.querySelector(".naglowek-sekcji--uslugi"), document.querySelectorAll(".kafle")],
    "#kontakt": () => [document.querySelector(".naglowek-sekcji--kontakt"), document.querySelectorAll(".mapa, .przycisk")],
  };

  function pozycjaCelu(hash) {
    const opis = CELE[hash];
    if (!opis) return 0;
    const [tytul, dolne] = opis();
    const y = window.scrollY;
    const vh = window.innerHeight;
    const gora = goraLiter(tytul) + y;
    let dol = 0;
    dolne.forEach((el) => { dol = Math.max(dol, el.getBoundingClientRect().bottom + y); });
    let blok = dol - gora;
    // "Nasze biura" dostaje tę samą wysokość bloku co "Zakres usług" –
    // dzięki temu oba tytuły lądują dokładnie w tym samym miejscu ekranu
    if (hash === "#kontakt") {
      const [t2, d2] = CELE["#specjalizacje"]();
      let dol2 = 0;
      d2.forEach((el) => { dol2 = Math.max(dol2, el.getBoundingClientRect().bottom + y); });
      blok = dol2 - (goraLiter(t2) + y);
    }
    const margines = blok < vh - 48 ? (vh - blok) / 2 : 24;
    const maks = document.documentElement.scrollHeight - vh;
    return Math.min(maks, Math.max(0, gora - margines));
  }

  let animacja = null;
  function przerwij() { if (animacja) { cancelAnimationFrame(animacja); animacja = null; ukryjPoKlikniecie = false; } }

  function przewin(hash) {
    przerwij();
    const cel = pozycjaCelu(hash);
    const start = window.scrollY;
    const roznica = cel - start;
    if (malyRuch.matches || Math.abs(roznica) < 2) { window.scrollTo(0, cel); return; }
    const t0 = performance.now();
    ukryjPoKlikniecie = true;               // pasek nie zasłania sekcji, do której jedziemy
    function krok(teraz) {
      const t = Math.min(1, (teraz - t0) / CZAS_PRZEWIJANIA);
      window.scrollTo(0, start + roznica * krzywa(t));
      animacja = t < 1 ? requestAnimationFrame(krok) : null;
      if (!animacja) setTimeout(() => { ukryjPoKlikniecie = false; }, 100);
    }
    animacja = requestAnimationFrame(krok);
  }

  ["wheel", "touchstart", "keydown", "mousedown"].forEach((typ) =>
    window.addEventListener(typ, przerwij, { passive: true })
  );

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    const hash = a.getAttribute("href");
    if (!(hash in CELE)) return;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const sekcja = document.querySelector(hash);
      if (sekcja) { sekcja.setAttribute("tabindex", "-1"); sekcja.focus({ preventScroll: true }); }
      history.pushState(null, "", hash);
      // Przy skoku do kontaktu strona z usługami jest już w pełni gotowa,
      // a animuje się dopiero strona kontaktowa.
      if (hash === "#kontakt" && animacje) {
        pokazGrupe(grupy[1], true);
        odslonDo(strona3.offsetTop, true);
      }
      setTimeout(() => przewin(hash), 0);
    });
  });

  /* =========================================================
     4. Okienka z opisem usług
     Pojawiają się obok klikniętego kafla (po prawej, a przy dwóch
     ostatnich kolumnach – po lewej). Górny rząd: wyrównane do góry
     kafla; dolny rząd: do dołu kafla. Wysokość = długość treści.
     Okienko wchodzi na krycie w 0,5 s, a tekst w nim – linijka po linijce.
     ========================================================= */
  const CZAS_OPISU = 450;                 // ms – jedna linijka w okienku (dłuższe, łagodne wejście)
  const ZAKLADKA_OPISU = 12;              // ms – kolejna linijka startuje tuż po poprzedniej: tekst wchodzi prawie cały naraz
  root.style.setProperty("--czas-opisu", CZAS_OPISU + "ms");

  const kafle = [...document.querySelectorAll(".kafel")];
  let otwarty = null;

  // dzieli akapit na słowa (raz), żeby dało się pokazywać go linijkami
  function podzielNaSlowa(p) {
    if (p.dataset.podzielony) return;
    const slowa = p.textContent.trim().split(/ +/);
    p.textContent = "";
    slowa.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "slowo";
      s.textContent = w;
      p.appendChild(s);
      if (i < slowa.length - 1) p.appendChild(document.createTextNode(" "));
    });
    p.dataset.podzielony = "1";
  }

  // zwraca listę "linijek" (tablice elementów) w kolejności od góry
  function linijkiOpisu(opis) {
    const linie = [];
    [...(opis.querySelector(".opis__tresc") || opis).children].forEach((el) => {
      if (el.classList.contains("ukryte")) return;
      if (el.tagName === "P") {
        podzielNaSlowa(el);
        let gora = null, biezaca = null;
        el.querySelectorAll(".slowo").forEach((s) => {
          if (s.offsetTop !== gora) { gora = s.offsetTop; biezaca = []; linie.push(biezaca); }
          biezaca.push(s);
        });
      } else if (el.tagName === "UL") {
        el.querySelectorAll("li").forEach((li) => linie.push([li]));
      } else {
        linie.push([el]);
      }
    });
    return linie;
  }

  function animujOpis(opis) {
    if (malyRuch.matches) return;
    opis.classList.add("opis--anim");
    const linie = linijkiOpisu(opis);
    linie.forEach((elementy, i) => elementy.forEach((el) => {
      el.classList.add("jednostka");
      el.classList.remove("widoczna");
      el.style.setProperty("--opoznienie", Math.round(250 + i * ZAKLADKA_OPISU) + "ms");   // najpierw tło (0,25 s), potem tekst
    }));
    void opis.offsetWidth;                // wymusza start animacji od zera
    linie.forEach((elementy) => elementy.forEach((el) => el.classList.add("widoczna")));
  }

  // jeśli okienko wystaje poza ekran – delikatnie przewijamy stronę
  // wysokość paska menu (przy przewijaniu w górę wysuwa się i mógłby zasłonić górę okienka)
  function wysokoscPaska() {
    const n = document.querySelector(".naglowek");
    if (n && n.classList.contains("naglowek--pasek")) return n.offsetHeight;
    const u = window.innerWidth / 1728;
    return Math.max(84, 96 * u);
  }
  function pokazCaleOkienko(opis) {
    if (getComputedStyle(opis).position === "fixed") return;   // telefon: okienko na środku ekranu
    const r = opis.getBoundingClientRect();
    const vh = window.innerHeight, m = 24, gora = wysokoscPaska() + 20;
    let dy = 0;
    if (r.height > vh - gora - m || r.top < gora) dy = r.top - gora;
    else if (r.bottom > vh - m) dy = r.bottom - (vh - m);
    if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: malyRuch.matches ? "auto" : "smooth" });
  }

  // ---- płynne przejście kafel ↔ okienko (FLIP): okienko startuje dokładnie w miejscu i rozmiarze kafla ----
  const MORF = !malyRuch.matches;
  function przesuniecieBazowe(opis) {           // własne przesunięcie okienka z CSS (np. translateY(-50%) na telefonie)
    const t = getComputedStyle(opis).transform;
    if (!t || t === "none") return [0, 0];
    const m = new DOMMatrixReadOnly(t);
    return [m.m41, m.m42];
  }
  function wygladKafla(opis, przycisk, prostKafla, prostOkna) {
    // warstwa "wygląd kafla" w okienku: nazwa w tym samym miejscu i rozmiarze co na kaflu (z uwzględnieniem skali)
    const naz = przycisk.querySelector(".kafel__nazwa"), cs = getComputedStyle(naz);
    const hk = prostKafla.width / przycisk.offsetWidth;         // powiększenie kafla (najechanie)
    const s = prostKafla.width / prostOkna.width;               // skala okienka na starcie (poziomo)
    const sy = prostKafla.height / prostOkna.height;            // pionowo (kafel 258 × 260 – nie idealny kwadrat)
    const k = hk / s;
    // warstwa "wygląd kafla" (tworzona w locie; klasa zj- – pomijana przy zmianie języka)
    let wk = opis.querySelector(":scope > .zj-kafel");
    if (!wk) { wk = document.createElement("span"); wk.className = "zj-kafel"; wk.setAttribute("aria-hidden", "true"); opis.prepend(wk); }
    wk.innerHTML = '<span class="zj-kafel__okno"><span class="zj-kafel__tekst"></span></span>';
    wk.querySelector(".zj-kafel__tekst").textContent = naz.textContent.trim();
    opis.style.setProperty("--kn-font", cs.fontFamily);
    opis.style.setProperty("--kn-opsz", parseFloat(cs.fontSize).toFixed(1));
    opis.style.setProperty("--kn-ls", ((parseFloat(cs.letterSpacing) || 0) * k).toFixed(3) + "px");
    opis.style.setProperty("--kn-roz", (parseFloat(cs.fontSize) * k).toFixed(2) + "px");
    opis.style.setProperty("--kn-lh", (parseFloat(cs.lineHeight) * k || parseFloat(cs.fontSize) * 1.2 * k).toFixed(2) + "px");
    // odstęp napisu od dołu i boków – z rzeczywistego położenia pudełka nazwy w kaflu
    const dolK = przycisk.clientHeight - (naz.offsetTop + naz.offsetHeight);
    opis.style.setProperty("--kn-dol", (dolK * hk / sy).toFixed(2) + "px");
    opis.style.setProperty("--kn-bok", (naz.offsetLeft * k).toFixed(2) + "px");
    // maska 20 px (na ekranie) tuż pod nazwą; zjazd nazwy = 2× ruch dolnej krawędzi (względem okienka: tyle, o ile zjeżdża krawędź)
    opis.style.setProperty("--kn-maska", (20 / sy).toFixed(2) + "px");
    const tekstH = wk.querySelector(".zj-kafel__tekst").offsetHeight;   // nazwa musi w całości schować się pod maską
    opis.style.setProperty("--kn-zjazd", Math.max(prostOkna.bottom - prostKafla.top - prostKafla.height, tekstH + 20 / sy).toFixed(1) + "px");
    return { s, sy, promien: parseFloat(getComputedStyle(przycisk).borderTopLeftRadius) * hk / s };
  }
  // nazwa w warstwie kafla: na ekranie zjeżdża (otwieranie) / wraca (zamykanie) 2× szybciej niż dolna krawędź okienka
  // nazwa w warstwie kafla – zawsze w rozmiarze z kafla (kompensacja skali okienka):
  // komputer/tablet: na ekranie zjeżdża (otwieranie) / wraca (zamykanie) 2× szybciej niż dolna krawędź, pod maską;
  // telefon: przesuwa się tylko o 5 px i znika (otwieranie) / pojawia się (zamykanie).
  // Klatki liczone z góry i zsynchronizowane z przejściem okienka (bez opóźnienia o klatkę).
  const krzywaCss = (x1, y1, x2, y2) => (t) => {
    let a = t;
    for (let i = 0; i < 10; i++) {
      const x = 3 * x1 * a * (1 - a) ** 2 + 3 * x2 * a * a * (1 - a) + a ** 3 - t;
      const dx = 3 * x1 * (1 - a) ** 2 + 6 * (x2 - x1) * a * (1 - a) + 3 * (1 - x2) * a * a;
      if (Math.abs(dx) < 1e-6) break;
      a = Math.min(1, Math.max(0, a - x / dx));
    }
    return 3 * y1 * a * (1 - a) ** 2 + 3 * y2 * a * a * (1 - a) + a ** 3;
  };
  const easeInOutCss = krzywaCss(0.42, 0, 0.58, 1);
  function prowadzNazwe(opis, otwieranie, czas, R0, R1) {
    const t = opis.querySelector(".zj-kafel__tekst");
    if (!t) return;
    t.getAnimations().forEach((x) => x.cancel());
    const wysPelna = opis.offsetHeight, szerPelna = opis.offsetWidth;
    const tel = window.innerWidth < 640;
    const lokalnieDol = t.offsetTop + t.offsetHeight;             // dół nazwy w układzie okienka
    const rect = (E) => ({ top: R0.top + (R1.top - R0.top) * E, h: R0.height + (R1.height - R0.height) * E,
                           w: R0.width + (R1.width - R0.width) * E });
    const kafel = otwieranie ? R0 : R1;                           // prostokąt kafla
    const sK = kafel.width / szerPelna;                           // skala, w której nazwa ma rozmiar z kafla
    const N = 40, klatki = [];
    let tekstStart = null;
    for (let i = 0; i <= N; i++) {
      const E = easeInOutCss(i / N), r = rect(E);
      const skala = r.h / wysPelna, skalaX = r.w / szerPelna;
      const dol = r.top + r.h, naturalnie = r.top + lokalnieDol * skala;
      let dy, op = 1;
      if (tel) {
        dy = 5 * (otwieranie ? E : 1 - E);
        op = otwieranie ? 1 - E : E;
      } else if (otwieranie) {
        if (tekstStart === null) tekstStart = naturalnie;
        dy = tekstStart + 2 * (dol - (R0.top + R0.height)) - naturalnie;
      } else {
        const sKon = R1.height / wysPelna;
        const tekstKoniec = R1.top + R1.height - (wysPelna - lokalnieDol) * sKon;
        dy = tekstKoniec + 2 * (dol - (R1.top + R1.height)) - naturalnie;
      }
      klatki.push({
        offset: i / N,
        transform: `translateY(${(Math.max(0, dy) / skala).toFixed(2)}px) scale(${(sK / skalaX).toFixed(4)})`,
        opacity: op
      });
    }
    t.style.transformOrigin = "50% 100%";
    const anim = t.animate(klatki, { duration: czas, easing: "linear", fill: otwieranie ? "forwards" : "none" });
    const przejscie = opis.getAnimations().find((x) => x.transitionProperty === "transform");
    if (przejscie && przejscie.startTime !== null) anim.startTime = przejscie.startTime;
  }

  function prostokatKafla(kafel, przycisk, powiekszony) {
    const r = kafel.getBoundingClientRect();
    if (!powiekszony) return r;
    const k = 278 / 258, w = r.width * k, h = r.height * k;
    return { left: r.left - (w - r.width) / 2, top: r.top - (h - r.height) / 2, width: w, height: h };
  }

  function zamknijOpis() {
    if (!otwarty) return;
    const { kafel, przycisk, opis } = otwarty;
    przycisk.setAttribute("aria-expanded", "false");
    kafel.classList.remove("kafel--otwarty");
    // kursor nad kaflem (także gdy w tym miejscu leży jeszcze okienko) – okienko wraca do powiększonego kafla
    const rk = kafel.getBoundingClientRect();
    const najechany = zHoverDuzy() && (przycisk.matches(":hover") ||
      (ostatniX >= rk.left && ostatniX <= rk.right && ostatniY >= rk.top && ostatniY <= rk.bottom));
    if (!najechany) kafel.classList.remove("kafel--powiekszony");
    root.classList.remove("opis-otwarty");
    aktualizujKontakt();
    otwarty = null;
    if (!MORF || opis.hidden) {
      opis.classList.remove("otwarty");
      const doUkrycia = opis;
      setTimeout(() => { if (!doUkrycia.classList.contains("otwarty")) doUkrycia.hidden = true; }, 300);
      return;
    }
    // okienko kurczy się z powrotem do kafla (0,5 s)
    opis.style.transform = "";
    opis.classList.remove("morf-anim");
    const P = opis.getBoundingClientRect(), [bx, by] = przesuniecieBazowe(opis);
    const T = prostokatKafla(kafel, przycisk, najechany);
    const { s, sy, promien } = wygladKafla(opis, przycisk, T, P);
    kafel.classList.add("kafel--zamykany");
    opis.style.transformOrigin = "0 0";
    opis.style.transform = `translate(${bx}px, ${by}px) scale(1, 1)`;
    void opis.offsetWidth;
    opis.classList.add("morf-zamyk", "morf-kafel", "morf-ukryj");
    opis.classList.toggle("morf-zoom", najechany);
    opis.style.transform = `translate(${T.left - P.left + bx}px, ${T.top - P.top + by}px) scale(${s}, ${sy})`;
    opis.style.borderRadius = promien.toFixed(2) + "px";
    opis._dolKafla = T.top + T.height; opis._wysKafla = T.height;
    prowadzNazwe(opis, false, CZAS_ZAMYKANIA, P, T);
    clearTimeout(opis._morfKoniec);
    opis._morfKoniec = setTimeout(() => {
      opis.classList.remove("otwarty", "morf-zamyk", "morf-kafel", "morf-ukryj", "morf-zoom");
      opis.style.transform = ""; opis.style.borderRadius = ""; opis.style.transformOrigin = "";
      opis.hidden = true;
      kafel.classList.remove("kafel--zamykany");
    }, CZAS_ZAMYKANIA);
    zamykanieDo = performance.now() + CZAS_ZAMYKANIA;
  }
  let ostatniX = -1, ostatniY = -1;
  document.addEventListener("mousemove", (e) => { ostatniX = e.clientX; ostatniY = e.clientY; }, { passive: true });
  const CZAS_ZAMYKANIA = 500;
  let zamykanieDo = 0;                 // do kiedy trwa zamykanie poprzedniego okienka (kolejkowanie)
  const zHoverDuzy = () => window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1100px)").matches;

  // „pokaż więcej” – na wysokości × i 10 px na lewo od niego (× ma różne położenie zależnie od szerokości ekranu)
  function ustawWiecej(opis) {
    // „Pokaż więcej” po lewej: środkiem na wysokości środka „×”, od lewej krawędzi tak daleko jak „×” od prawej
    const w = opis.querySelector(".opis__wiecej"), x = opis.querySelector(".opis__zamknij");
    if (!w || !x) return;
    w.style.borderTopLeftRadius = ""; w.style.right = "auto";
    if (x.offsetParent) {
      w.style.top = (x.offsetTop + x.offsetHeight / 2 - w.offsetHeight / 2) + "px";
      w.style.left = (opis.clientWidth - x.offsetLeft - x.offsetWidth) + "px";
    } else { w.style.top = "12px"; w.style.left = "12px"; }
  }
  window.addEventListener("resize", () => { const o = document.querySelector(".kafle .opis:not([hidden])"); if (o) ustawWiecej(o); });

  function otworzOpis(i) {
    const kafel = kafle[i];
    const przycisk = kafel.querySelector(".kafel__przycisk");
    const opis = kafel.querySelector(".opis");
    zamknijOpis();
    // kolejny kafel przy otwartym okienku: powiększa się jak przy najechaniu, a okienko wyrównuje się do jego krawędzi
    if (window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1100px)").matches) {
      kafle.forEach((k) => { if (k !== kafel) k.classList.remove("kafel--powiekszony"); });
      kafel.classList.add("kafel--powiekszony");
    }
    const kol = i % 5, rzad = Math.floor(i / 5);
    // okienko (770 px, ok. 65–70 znaków w linijce) pojawia się w miejscu kafla
    // (na komputerze kliknięty kafel jest powiększony o 10 px z każdej strony – okienko trzyma się jego krawędzi)
    const pow = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1100px)").matches ? 10 : 0;
    // skrajne kolumny: okienko równo z zewnętrzną krawędzią kafla; środkowe – położenie pośrednie
    // (średnia ważona skrajnych), więc nad środkowym kafla okienko jest dokładnie na jego środku
    const xLewy = -pow, xPrawy = 258 + pow - 770;
    opis.style.setProperty("--opis-x", (xLewy + (xPrawy - xLewy) * kol / 4).toFixed(2));
    opis.classList.toggle("opis--dol", rzad > 0);
    opis.hidden = false;
    ustawWiecej(opis);
    const tresc = opis.querySelector(".opis__tresc");
    tresc.scrollTop = 0;
    zanikOpisu(tresc);
    kafel.classList.add("kafel--otwarty");
    przycisk.setAttribute("aria-expanded", "true");
    root.classList.add("opis-otwarty");
    aktualizujKontakt();
    // poprzednie zamykanie tego okienka (jeśli trwa) – przerwane
    clearTimeout(opis._morfKoniec);
    kafel.classList.remove("kafel--zamykany");
    opis.classList.remove("morf-zamyk", "morf-anim");
    opis.style.transform = ""; opis.style.borderRadius = "";
    if (MORF) {
      // start: okienko w miejscu i rozmiarze kafla (z jego wyglądem), potem rośnie do pełnej wielkości (0,5 s)
      const P = opis.getBoundingClientRect(), [bx, by] = przesuniecieBazowe(opis);
      const T = przycisk.getBoundingClientRect();
      const { s, sy, promien } = wygladKafla(opis, przycisk, T, P);
      opis.classList.add("morf-bez", "otwarty", "morf-kafel", "morf-ukryj");
      opis.classList.toggle("morf-zoom", kafel.classList.contains("kafel--powiekszony") && zHoverDuzy());
      opis.style.transformOrigin = "0 0";
      opis.style.transform = `translate(${T.left - P.left + bx}px, ${T.top - P.top + by}px) scale(${s}, ${sy})`;
      opis.style.borderRadius = promien.toFixed(2) + "px";
      void opis.offsetWidth;
      opis.classList.remove("morf-bez");
      opis.classList.add("morf-anim");
      opis.style.transform = `translate(${bx}px, ${by}px) scale(1, 1)`;
      opis.style.borderRadius = "";
      opis.classList.remove("morf-kafel", "morf-ukryj", "morf-zoom");
      prowadzNazwe(opis, true, 500, T, P);
      opis._morfKoniec = setTimeout(() => {
        opis.classList.remove("morf-anim");
        opis.style.transform = ""; opis.style.transformOrigin = "";
      }, 500);
      setTimeout(() => { if (opis.classList.contains("otwarty")) animujOpis(opis); }, 230);
      requestAnimationFrame(() => pokazCaleOkienko(opis));
    } else {
      animujOpis(opis);
      requestAnimationFrame(() => { opis.classList.add("otwarty"); pokazCaleOkienko(opis); });
    }
    otwarty = { kafel, przycisk, opis };
    yPrzyOtwarciu = window.scrollY;
  }

  // dolny zanik tekstu (20 px), gdy treść sięga dolnego marginesu;
  // zmniejsza się do 0 przy dojściu do końca treści
  function zanikOpisu(tresc) {
    const reszta = tresc.scrollHeight - tresc.clientHeight - tresc.scrollTop;
    tresc.style.setProperty("--zanik", Math.max(0, Math.min(20, reszta)).toFixed(1) + "px");
    // górny zanik: rośnie do 20 px, gdy tekst przewinie się pod górną krawędź
    tresc.style.setProperty("--zanik-gora", Math.max(0, Math.min(20, tresc.scrollTop)).toFixed(1) + "px");
  }
  document.querySelectorAll(".opis__tresc").forEach((t) =>
    t.addEventListener("scroll", () => zanikOpisu(t), { passive: true }));

  // dane kontaktowe w rogu ekranu: jeśli powiększony kafel na nie nachodzi – znikają razem z powiększaniem
  function kontaktPodKaflem() {
    const pow = document.querySelector(".kafel--powiekszony .kafel__przycisk");
    let nachodzi = false;
    if (pow && blokKontaktu && getComputedStyle(blokKontaktu).visibility !== "hidden") {
      const r = pow.getBoundingClientRect();
      // docelowy rozmiar powiększonego kafla (skala 278/258 od środka), niezależnie od fazy animacji
      const s = 278 / 258, sx = r.left + r.width / 2, sy = r.top + r.height / 2;
      const w0 = pow.offsetWidth * s / 2, h0 = pow.offsetHeight * s / 2;
      const k = { left: sx - w0, right: sx + w0, top: sy - h0, bottom: sy + h0 };
      nachodzi = [...blokKontaktu.querySelectorAll("*")].some((el) => {
        if (!el.childNodes.length || el.children.length) return false;   // tylko elementy z tekstem
        const e = el.getBoundingClientRect();
        return e.width > 0 && e.left < k.right && e.right > k.left && e.top < k.bottom && e.bottom > k.top;
      });
    }
    blokKontaktu && blokKontaktu.classList.toggle("kontakt--pod-kaflem", nachodzi);
    root.classList.toggle("kontakt-pod-kaflem", nachodzi);
  }
  new MutationObserver(kontaktPodKaflem).observe(document.querySelector(".kafle"), { subtree: true, attributes: true, attributeFilter: ["class"] });
  window.addEventListener("scroll", () => { if (document.querySelector(".kafel--powiekszony")) kontaktPodKaflem(); }, { passive: true });

  // dłuższe zatrzymanie kursora (2 s) – kafel delikatnie się powiększa i pokazuje zachętę
  const zHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  kafle.forEach((kafel) => {
    let zegar = 0;
    const p = kafel.querySelector(".kafel__przycisk");
    p.addEventListener("pointerenter", () => {
      if (!zHover.matches) return;
      if (otwarty && otwarty.kafel !== kafel) return;   // otwarte okienko usługi blokuje powiększanie innych kafli
      clearTimeout(zegar);
      kafel.classList.add("kafel--powiekszony");     // powiększanie startuje od razu po najechaniu
    });
    p.addEventListener("pointerleave", () => {
      clearTimeout(zegar);
      kafel.classList.remove("kafel--kliknieto");
      // dopóki okienko usługi jest otwarte, kafel zostaje powiększony, a napis "Kliknij…" widoczny
      if (!kafel.classList.contains("kafel--otwarty")) kafel.classList.remove("kafel--powiekszony");
    });
  });

  // większy ekran niż telefon: przed pokazaniem okienka strona przewija się tak, żeby kafle były na środku ekranu
  const siatkaKafli = document.querySelector(".kafle");
  let czekaNaPrzewiniecie = 0;
  function wysrodkujKafle(gotowe) {
    if (window.innerWidth < 640 || !siatkaKafli) { gotowe(); return; }
    // zasięg samych kafli (pudełko siatki jest kilka pikseli wyższe)
    const gora = kafle[0].getBoundingClientRect().top, dol = kafle[kafle.length - 1].getBoundingClientRect().bottom;
    const g = { top: gora, height: dol - gora };
    const maks = document.documentElement.scrollHeight - window.innerHeight;
    // okienko wystaje nad i pod kafle (770 × 770 przy kaflach 540 wysokości) – mieści się w części ekranu
    // pod paskiem menu, żeby pasek nigdy nie zasłonił „×” i „pokaż więcej”
    const u = kafle[0].querySelector(".kafel__przycisk").offsetWidth / 258 || 1;
    const okno = { top: g.top - (770 * u - g.height) / 2, height: 770 * u };
    const pasek = wysokoscPaska(), m = 20;
    const wolne = window.innerHeight - pasek - 2 * m;
    const doGory = okno.height <= wolne ? pasek + m + (wolne - okno.height) / 2 : pasek + m;
    const cel = Math.max(0, Math.min(maks, Math.round(window.scrollY + okno.top - doGory)));
    if (Math.abs(cel - window.scrollY) < 2) { gotowe(); return; }
    const nr = ++czekaNaPrzewiniecie;
    window.scrollTo({ top: cel, behavior: malyRuch.matches ? "auto" : "smooth" });
    const start = performance.now();
    let ostatni = window.scrollY, stoi = 0;
    (function sprawdz() {
      if (nr !== czekaNaPrzewiniecie) return;               // w międzyczasie kliknięto coś innego
      const y = window.scrollY;
      stoi = Math.abs(y - ostatni) < 0.5 ? stoi + 1 : 0;
      ostatni = y;
      if (Math.abs(y - cel) < 1.5 || stoi >= 8 || performance.now() - start > 1500) { gotowe(); return; }
      requestAnimationFrame(sprawdz);
    })();
  }

  kafle.forEach((kafel, i) => {
    kafel.querySelector(".kafel__przycisk").addEventListener("click", (e) => {
      e.stopPropagation();
      kafel.classList.add("kafel--kliknieto");        // napis "Kliknij, żeby przeczytać więcej" znika do zjechania kursorem
      if (otwarty && otwarty.kafel === kafel) { czekaNaPrzewiniecie++; zamknijOpis(); return; }
      // kolejka: najpierw poprzednie okienko w całości wraca do swojego kafla, dopiero potem rośnie nowe
      zamknijOpis();
      const nr = ++czekaNaPrzewiniecie;
      const zaIle = Math.max(0, zamykanieDo - performance.now());
      setTimeout(() => { if (nr === czekaNaPrzewiniecie) wysrodkujKafle(() => otworzOpis(i)); }, zaIle);
    });
    kafel.querySelector(".opis").addEventListener("click", (e) => e.stopPropagation());
    kafel.querySelector(".opis__zamknij").addEventListener("click", () => { zamknijOpis(); });
  });
  document.addEventListener("click", zamknijOpis);
  // telefon: okienko nie jedzie za przewijaniem strony – przy przewinięciu gaśnie i się zamyka
  let yPrzyOtwarciu = 0;
  window.addEventListener("scroll", () => {
    if (!otwarty || getComputedStyle(otwarty.opis).position !== "fixed") return;
    if (Math.abs(window.scrollY - yPrzyOtwarciu) > 12) zamknijOpis();
  }, { passive: true });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && otwarty) { const p = otwarty.przycisk; zamknijOpis(); p.focus(); }
  });

  /* =========================================================
     4b. Przełącznik PL / ENG
     Przejście do drugiej wersji językowej zachowuje miejsce na stronie
     (ta sama sekcja) i nie odtwarza animacji wejścia (zob. js/start.js).
     ========================================================= */
  function biezacaSekcja() {
    const srodek = window.innerHeight / 2;
    let wynik = "#kancelaria";
    ["#kancelaria", "#o-mnie", "#specjalizacje", "#kontakt"].forEach((h) => {
      const el = document.querySelector(h);
      if (el && el.getBoundingClientRect().top <= srodek) wynik = h;
    });
    return wynik;
  }
  // po wejściu z przełącznika: od razu w tym samym miejscu, bez animacji
  if (!animacje && location.hash in CELE && document.referrer) {
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
      requestAnimationFrame(() => window.scrollTo(0, pozycjaCelu(location.hash)));
    });
  }

  /* =========================================================
     4c. Klauzula RODO – "… rozwiń" rozwija całą treść w miejscu (w dół), "zwiń" ją zwija
     (delegacja – przyciski są podmieniane przy zmianie języka)
     ========================================================= */
  document.addEventListener("click", (e) => {
    const rozwin = e.target.closest(".rodo__rozwin"), zwin = e.target.closest(".rodo__zwin");
    if (!rozwin && !zwin) return;
    const blok = (rozwin || zwin).closest(".formularz__rodo");
    blok.classList.toggle("rodo--rozwiniete", !!rozwin);
    const r = blok.querySelector(".rodo__rozwin");
    if (r) r.setAttribute("aria-expanded", String(!!rozwin));
  });

  /* =========================================================
     4d. Zmiana języka bez przeładowania strony
     Teksty bieżącego języka gasną falą litera po literze (rozrzut 10 liter),
     a gdy fala dojdzie do 7. litery, za nią tą samą falą zapala się tekst
     drugiego języka – przez 3 litery oba się nakładają. Wszystkie bloki naraz.
     Druga wersja jest pobierana z serwera (ta sama witryna) i podmieniana w miejscu.
     ========================================================= */
  const CZAS_ZMIANY = 1000;     // ms – zejście (i osobno wejście) tekstu jednego bloku
  const ROZRZUT = 10;           // ile liter naraz jest w trakcie obrotu
  const ATRYBUTY = ["href", "title", "aria-label", "placeholder", "data-tekst", "alt", "lang", "hreflang", "aria-current", "src", "data-adres", "data-nazwa"];
  let trwaZmiana = false;

  // elementy dodane przez skrypty (mapa Leaflet, podział na słowa/litery) – pomijamy
  const dynamiczny = (el) => !el.classList.contains("mapa") &&
    [...el.classList].some((c) => c.startsWith("leaflet-") || c.startsWith("maplibregl-") || c === "znacznik-biura" || c === "kursor-punkt-el" || c === "slowo" || c.startsWith("zj-"));
  const dzieci = (el) => [...el.children].filter((c) => !dynamiczny(c));
  const maWlasnyTekst = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());

  function zgodne(a, b) {
    if (a.tagName !== b.tagName) return false;
    const da = dzieci(a), db = dzieci(b);
    if (maWlasnyTekst(b)) return true;           // blok tekstu – treść i tak podmieniamy w całości
    if (da.length !== db.length) return false;
    return da.every((x, i) => zgodne(x, db[i]));
  }

  function paruj(zywy, wzor, bloki) {
    ATRYBUTY.forEach((n) => {
      if (wzor.hasAttribute(n)) { if (zywy.getAttribute(n) !== wzor.getAttribute(n)) zywy.setAttribute(n, wzor.getAttribute(n)); }
      else if (zywy.hasAttribute(n)) zywy.removeAttribute(n);
    });
    if (maWlasnyTekst(wzor)) {
      if (zywy.textContent.replace(/\s+/g, " ").trim() !== wzor.textContent.replace(/\s+/g, " ").trim()) bloki.push([zywy, wzor]);
      return;
    }
    const da = dzieci(zywy), db = dzieci(wzor);
    da.forEach((x, i) => paruj(x, db[i], bloki));
  }

  // owija litery w elementy do animacji; zwraca litery w kolejności czytania
  function rozbijNaLitery(el) {
    const wezly = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) if (w.currentNode.textContent.trim()) wezly.push(w.currentNode);
    const litery = [];
    wezly.forEach((wezel) => {
      // całość tekstu z jednego węzła w jednym elemencie – w kontenerach flex (np. menu)
      // nie rozsypie się na osobne elementy
      const frag = document.createElement("span");
      frag.className = "zj-tekst";
      wezel.textContent.split(/(\s+)/).forEach((kawalek) => {
        if (!kawalek) return;
        if (/^\s+$/.test(kawalek)) { frag.appendChild(document.createTextNode(kawalek)); return; }
        const slowo = document.createElement("span");
        slowo.className = "zj-slowo";
        Array.from(kawalek).forEach((z) => {
          const l = document.createElement("span");
          l.className = "zj-litera";
          l.textContent = z;
          slowo.appendChild(l);
          litery.push(l);
        });
        frag.appendChild(slowo);
      });
      wezel.parentNode.replaceChild(frag, wezel);
    });
    return litery;
  }

  // fala krycia: każda litera gaśnie/zapala się przez czas 10 "kroków" (rozrzut 10 liter),
  // kolejna startuje o 1 krok później
  function rozplanuj(litery, krok, start) {
    litery.forEach((l, i) => {
      l.style.setProperty("--zj-czas", Math.round(krok * ROZRZUT) + "ms");
      l.style.setProperty("--zj-opoznienie", Math.round(start + krok * i) + "ms");
    });
  }

  // gdy kopia z rozbitymi literami wyszła wyższa od oryginału (dodatkowe złamanie linii),
  // poszerzamy ją minimalnie, aż wysokości się zgodzą
  function dopasujSzerokosc(kopia, oryginal) {
    if (kopia.style.position === "absolute" && kopia.style.left.endsWith("px") && getComputedStyle(oryginal).position === "relative") return;
    const cel = oryginal.getBoundingClientRect().height;
    const baza = parseFloat(getComputedStyle(kopia).width) || 0;
    for (let dodatek = 0; dodatek <= 40 && kopia.getBoundingClientRect().height > cel + 0.5; dodatek += 2) {
      kopia.style.width = baza + dodatek + "px";
    }
  }

  function widoczny(el) {
    if (!el.getClientRects().length) return false;
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight && getComputedStyle(el).visibility !== "hidden";
  }

  function podmien(zywy, wzor) {
    zywy.innerHTML = wzor.innerHTML;
    zywy.removeAttribute("data-podzielony");
  }

  async function zmienJezyk(url, doHistorii) {
    if (trwaZmiana) return;
    trwaZmiana = true;
    try {
      const odp = await fetch(url, { credentials: "same-origin" });
      if (!odp.ok) throw new Error("brak strony");
      const nowy = new DOMParser().parseFromString(await odp.text(), "text/html");
      if (nowy.documentElement.lang === root.lang) { trwaZmiana = false; return; }
      if (!zgodne(document.body, nowy.body)) throw new Error("inna struktura");
      zamknijOpis();
      if (doHistorii) history.pushState({ jezyk: nowy.documentElement.lang }, "", url);

      root.lang = nowy.documentElement.lang;
      document.title = nowy.title;
      const opisMeta = document.querySelector('meta[name="description"]');
      const opisNowy = nowy.querySelector('meta[name="description"]');
      if (opisMeta && opisNowy) opisMeta.setAttribute("content", opisNowy.getAttribute("content"));

      const bloki = [];
      paruj(document.body, nowy.body, bloki);

      // Jednostki animacji: najbliższy pozycjonowany blok wokół zmienianego tekstu
      // (nad nim kładziemy kopie – starą i nową – więc oryginał z obsługą kliknięć zostaje nietknięty).
      const jednostka = (el) => {
        let x = el;
        while (x && x !== document.body) {
          const st = getComputedStyle(x);
          if (st.display !== "inline" && st.position !== "static") return x;
          x = x.parentElement;
        }
        return null;
      };
      let jednostki = [];
      bloki.forEach(([zywy]) => {
        if (malyRuch.matches || !widoczny(zywy)) return;
        const j = jednostka(zywy);
        if (j && !jednostki.includes(j)) jednostki.push(j);
      });
      jednostki = jednostki.filter((j) => !jednostki.some((k) => k !== j && k.contains(j)));

      const klonuj = (j) => {
        const k = j.cloneNode(true);
        k.classList.add("zj-klon");
        k.removeAttribute("id");
        k.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
        k.setAttribute("aria-hidden", "true");
        k.classList.remove("zj-ukryty");
        const st = getComputedStyle(j);
        if (st.position === "relative") {
          Object.assign(k.style, { position: "absolute", left: j.offsetLeft + "px", top: j.offsetTop + "px", width: j.offsetWidth + "px", margin: "0" });
        } else {
          // przypinamy kopię dokładnie w miejscu oryginału (niezależnie od reguł typu :nth-of-type)
          Object.assign(k.style, { left: st.left, top: st.top, right: "auto", bottom: "auto", width: st.width });
        }
        return k;
      };
      // kotwica przewijania: pierwszy element treści widoczny u góry ekranu – po podmianie tekstów
      // zostaje dokładnie w tym samym miejscu (strona się nie przesuwa)
      const kotwica = [...document.querySelectorAll(".sekcja h1, .sekcja h2, .sekcja h3, .sekcja p, .sekcja li, .kafel, .mapa, .faq__pytanie")]
        .find((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom > 0 && r.top >= -2; });
      const kotwicaY = kotwica ? kotwica.getBoundingClientRect().top : 0;
      // kopie ze starym tekstem (przed podmianą)
      const stare = jednostki.map(klonuj);
      // podmiana treści w oryginałach
      bloki.forEach(([zywy, wzor]) => podmien(zywy, wzor));
      if (kotwica) {
        const dy = kotwica.getBoundingClientRect().top - kotwicaY;
        if (Math.abs(dy) >= 1) {
          pasekWstrzymany = true;
          window.scrollTo({ top: window.scrollY + dy, behavior: "instant" });
          setTimeout(() => { pasekWstrzymany = false; }, 400);
        }
      }
      const nowe = jednostki.map(klonuj);

      if (jednostki.length) {
        // Nowy tekst rusza, gdy fala gaśnięcia starego dojdzie do 7. litery,
        // więc obie fale idą razem, a przez 3 litery nakładają się na siebie.
        const START_NOWEGO = 7;
        let najdluzej = 0;
        jednostki.forEach((j, i) => {
          j.classList.add("zj-ukryty");
          j.after(stare[i], nowe[i]);
          const ls = rozbijNaLitery(stare[i]), ln = rozbijNaLitery(nowe[i]);
          // kopie nie mogą łamać linii inaczej niż oryginał (inaczej tekst "skacze")
          [stare[i], nowe[i]].forEach((k) => dopasujSzerokosc(k, j));
          const krok = CZAS_ZMIANY / (Math.max(ls.length, ln.length) + ROZRZUT - 1);
          rozplanuj(ls, krok, 0);
          rozplanuj(ln, krok, START_NOWEGO * krok);
          najdluzej = Math.max(najdluzej, START_NOWEGO * krok + CZAS_ZMIANY);
          stare[i].classList.add("zj-out");
          nowe[i].classList.add("zj-in");
        });
        const NAKLADKA = najdluzej - CZAS_ZMIANY;
        setTimeout(() => {
          jednostki.forEach((j, i) => {
            j.classList.add("zj-bez-przejscia");   // oryginał wraca od razu, bez ponownego wygaszania
            j.classList.remove("zj-ukryty");
            void j.offsetWidth;
            stare[i].remove(); nowe[i].remove();
            j.classList.remove("zj-bez-przejscia");
          });
          aktualizujKontakt();
          ustawRok();
          trwaZmiana = false;
        }, NAKLADKA + CZAS_ZMIANY + 60);
      } else {
        ustawRok();
        trwaZmiana = false;
      }
    } catch (blad) {
      try { sessionStorage.setItem("jezyk-przewiniecie", String(Math.round(window.scrollY))); } catch (e) {}
      window.location.href = url;   // awaryjnie: zwykłe przejście na drugą stronę (z zachowaniem miejsca na stronie)
    }
  }

  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-przelacznik]");
    if (!a) return;
    e.preventDefault();
    a.blur();                                  // fokus nie zostaje na podmienianym linku (Safari przewijał wtedy stronę)
    if (a.hasAttribute("aria-current")) return;
    zmienJezyk(a.href.split("#")[0], true);
  });
  window.addEventListener("popstate", () => zmienJezyk(location.href.split("#")[0], false));

  /* =========================================================
     5. Wybór aplikacji map
     ========================================================= */
  const okno = document.getElementById("wybor-mapy");
  function linkGoogle(adres) {
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(adres);
  }
  function linkApple(adres) {
    return "https://maps.apple.com/?q=" + encodeURIComponent(adres);
  }
  function pokazWybor(adres) {
    if (!okno || typeof okno.showModal !== "function") {
      window.open(linkGoogle(adres), "_blank", "noopener");
      return;
    }
    okno.querySelector(".wybor-mapy__adres").textContent = adres;
    okno.querySelector('[data-mapy="google"]').href = linkGoogle(adres);
    okno.querySelector('[data-mapy="apple"]').href = linkApple(adres);
    okno.showModal();
  }
  if (okno) {
    okno.querySelector(".wybor-mapy__anuluj").addEventListener("click", () => okno.close());
    okno.querySelectorAll(".wybor-mapy__opcja").forEach((a) => a.addEventListener("click", () => okno.close()));
    okno.addEventListener("click", (e) => { if (e.target === okno) okno.close(); }); // klik w tło
  }
  // kliknięcie adresu: mapa centruje się na biurze (bez mapy – wybór aplikacji map)
  let pokazNaMapie = null;
  document.addEventListener("click", (e) => {
    const a = e.target.closest(".adres[data-adres]");
    if (!a) return;
    e.preventDefault();
    if (pokazNaMapie && pokazNaMapie(a.dataset.adres)) return;
    pokazWybor(a.dataset.adres);
  });

  /* =========================================================
     6. Mapa (MapLibre + kafelki wektorowe OpenFreeMap, własna kolorystyka)
     Przesuwanie jednym palcem, powiększanie rozsuwaniem dwóch palców.
     Kółko myszy nie powiększa mapy (żeby nie blokować przewijania
     strony) – na komputerze służą do tego przyciski +/– i dwuklik.
     ========================================================= */
  const BIURA = [
    // UWAGA: współrzędne przybliżone – do sprawdzenia
    { adres: "ul. Świętej Anny 9, Kraków", nazwa: "ul. Świętej Anny 9", wsp: [50.06205, 19.93445] },
    { adres: "ul. Urzędnicza 20, Kraków", nazwa: "ul. Urzędnicza 20/8", wsp: [50.07000, 19.92130] },
  ];
  const elMapy = document.getElementById("mapa");
  if (elMapy && window.maplibregl) {
    elMapy.classList.add("mapa--aktywna");
    maplibregl.setWorkerUrl("/vendor/maplibre/maplibre-gl-csp-worker.js");
    // Kolorystyka strony: tło białe, zabudowa w beżach/taupe, ulice ciemny brąz, zieleń – zielona
    const K = {
      tlo: "#ffffff", woda: "#dfe7ea", zielen: "#d3e4c2", las: "#c3d9ae",
      budynek: "#dccdb7", budynekObrys: "#c8b79f", zabudowa: "#f4eee5",
      // drogi: ciemny brąz rozjaśniony o 42% czerni (#47362a → #948a84, #6b513d → #a99a8e)
      droga: "#948a84", drogaJasna: "#a99a8e", tor: "#b9a68c", napis: "#47362a", dzielnice: "#6b513d", halo: "#ffffff",
    };
    const szer = (baza) => ["interpolate", ["exponential", 1.6], ["zoom"], 12, baza * 0.35, 15, baza, 18, baza * 4];
    const STYL = {
      version: 8,
      glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
      sources: { omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
      layers: [
        { id: "tlo", type: "background", paint: { "background-color": K.tlo } },
        { id: "zabudowa", type: "fill", source: "omt", "source-layer": "landuse",
          filter: ["in", ["get", "class"], ["literal", ["residential", "commercial", "retail", "industrial"]]],
          paint: { "fill-color": K.zabudowa } },
        { id: "zielen", type: "fill", source: "omt", "source-layer": "landcover",
          filter: ["in", ["get", "class"], ["literal", ["grass", "wood", "farmland", "wetland"]]],
          paint: { "fill-color": ["match", ["get", "class"], "wood", K.las, K.zielen] } },
        // warstwa "park" (obszary chronione, m.in. Park Kulturowy Stare Miasto) pominięta – zielony Rynek wprowadzał w błąd
        { id: "zielen-uzytki", type: "fill", source: "omt", "source-layer": "landuse",
          filter: ["in", ["get", "class"], ["literal", ["cemetery", "pitch", "playground", "garden", "grass"]]],
          paint: { "fill-color": K.zielen } },
        { id: "woda", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": K.woda } },
        { id: "rzeki", type: "line", source: "omt", "source-layer": "waterway", paint: { "line-color": K.woda, "line-width": 1.5 } },
        { id: "budynki", type: "fill", source: "omt", "source-layer": "building", minzoom: 13,
          paint: { "fill-color": K.budynek, "fill-outline-color": K.budynekObrys,
                   "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0.6, 15, 1] } },
        { id: "sciezki", type: "line", source: "omt", "source-layer": "transportation", minzoom: 15,
          filter: ["in", ["get", "class"], ["literal", ["path", "track"]]],
          paint: { "line-color": K.drogaJasna, "line-width": 0.6, "line-dasharray": [2, 2], "line-opacity": 0.7 } },
        { id: "tory", type: "line", source: "omt", "source-layer": "transportation",
          filter: ["in", ["get", "class"], ["literal", ["rail", "transit"]]],
          paint: { "line-color": K.tor, "line-width": 1, "line-dasharray": [3, 2] } },
        { id: "drogi-male", type: "line", source: "omt", "source-layer": "transportation",
          filter: ["in", ["get", "class"], ["literal", ["minor", "service"]]],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": K.droga, "line-width": szer(1.6), "line-opacity": 0.85 } },
        { id: "drogi", type: "line", source: "omt", "source-layer": "transportation",
          filter: ["in", ["get", "class"], ["literal", ["tertiary", "secondary", "primary", "trunk", "motorway"]]],
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": K.droga, "line-width": ["interpolate", ["exponential", 1.6], ["zoom"],
            12, ["match", ["get", "class"], ["primary", "trunk", "motorway"], 1.26, "secondary", 1.05, 0.84],
            15, ["match", ["get", "class"], ["primary", "trunk", "motorway"], 3.6, "secondary", 3, 2.4],
            18, ["match", ["get", "class"], ["primary", "trunk", "motorway"], 14.4, "secondary", 12, 9.6]] } },
        { id: "nazwy-ulic", type: "symbol", source: "omt", "source-layer": "transportation_name", minzoom: 15,
          layout: { "symbol-placement": "line", "text-field": ["coalesce", ["get", "name:pl"], ["get", "name"]],
                    "text-font": ["Noto Sans Regular"], "text-size": 11 },
          paint: { "text-color": K.napis, "text-halo-color": K.halo, "text-halo-width": 1.6 } },
        { id: "nazwy-miejsc", type: "symbol", source: "omt", "source-layer": "place",
          filter: ["in", ["get", "class"], ["literal", ["suburb", "quarter", "neighbourhood"]]],
          layout: { "text-field": ["coalesce", ["get", "name:pl"], ["get", "name"]], "text-font": ["Noto Sans Regular"],
                    "text-size": 12, "text-transform": "uppercase", "text-letter-spacing": 0.08 },
          paint: { "text-color": K.dzielnice, "text-halo-color": K.halo, "text-halo-width": 1.6 } },
      ],
    };
    // myszka: mapa jest oddalona o 15% przez skalowanie CSS warstwy z mapą (kadr 115% × 115%, skala 1/1,15);
    // po najechaniu kadr wraca do skali 1 – mapa cały czas ma ten sam poziom szczegółów, bez przeskoku kafelków
    const oddalana = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (oddalana) elMapy.classList.add("mapa--oddalana");
    const kadr = document.createElement("div");
    kadr.className = "maplibregl-kadr";
    elMapy.appendChild(kadr);
    const dodatek = oddalana ? 0.075 : 0;   // (1,15 − 1) / 2 – margines kadru poza widocznym polem
    const dW = elMapy.offsetWidth * dodatek, dH = elMapy.offsetHeight * dodatek;
    const mapa = new maplibregl.Map({
      container: kadr, style: STYL, attributionControl: false,
      minZoom: 11, maxZoom: 19, scrollZoom: false, dragRotate: false, pitchWithRotate: false,
      bounds: (() => { const lng = BIURA.map((b) => b.wsp[1]), lat = BIURA.map((b) => b.wsp[0]);
        return [[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]]; })(),
      // telefon/iPad: margines na podpisy adresów (ok. 180 px szerokości), żeby obie pinezki z podpisami mieściły się w kadrze
      fitBoundsOptions: { padding: ((p) => ({ top: p.top + dH, bottom: p.bottom + dH, left: p.left + dW, right: p.right + dW }))(
        window.innerWidth < 1100 ? { top: 80, bottom: 50, left: 112, right: 112 } : { top: 100, bottom: 40, left: 60, right: 60 }) },
    });
    mapa.touchZoomRotate.disableRotation();
    mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    mapa.addControl(new maplibregl.AttributionControl({ compact: true,
      customAttribution: '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }), "bottom-right");

    // przyciski +/− i "i" nie skalują się razem z mapą – przeniesione do zewnętrznej ramki mapy
    const sterowanie = kadr.querySelector(".maplibregl-control-container");
    if (sterowanie) elMapy.appendChild(sterowanie);

    // informacja o źródle map od początku zwinięta do przycisku "i"
    const zwinAtrybucje = () => {
      const a = elMapy.querySelector(".maplibregl-ctrl-attrib");
      if (a) { a.removeAttribute("open"); a.classList.remove("maplibregl-compact-show"); }
    };
    zwinAtrybucje();
    mapa.once("load", zwinAtrybucje);
    mapa.once("idle", zwinAtrybucje);

    const znaczniki = {};
    BIURA.forEach((b) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "znacznik-biura";
      el.setAttribute("aria-label", b.nazwa);
      el.innerHTML = '<span class="podpis-biura">' + b.nazwa + '</span><span class="pinezka"></span>';
      el.addEventListener("click", (e) => { e.stopPropagation(); pokazWybor(b.adres); });
      const m = new maplibregl.Marker({ element: el, anchor: "bottom", offset: [0, 10] }).setLngLat([b.wsp[1], b.wsp[0]]).addTo(mapa);
      znaczniki[b.adres] = m;
    });
    pokazNaMapie = (adres) => {
      const m = znaczniki[adres];
      if (!m) return false;
      const r = elMapy.getBoundingClientRect();
      if (r.top < 0 || r.bottom > window.innerHeight) elMapy.scrollIntoView({ behavior: malyRuch.matches ? "auto" : "smooth", block: "center" });
      mapa.flyTo({ center: m.getLngLat(), zoom: 16, duration: malyRuch.matches ? 0 : 1000 });
      return true;
    };
  }

  /* =========================================================
     7. Formularz – wysyłka przez Formspree
     Po założeniu konta wpisz identyfikator formularza (część adresu po /f/),
     np. "xabcdefg" z https://formspree.io/f/xabcdefg
     ========================================================= */
  const ID_FORMSPREE = "";
  const formularz = document.getElementById("formularz");
  if (formularz) {
    const status = formularz.querySelector(".formularz__status");
    const przycisk = formularz.querySelector('button[type="submit"]');
    const en = root.lang === "en";
    const T = en ? {
      nieaktywny: "The form is not active yet. Please write to kancelaria@adwokat-mincer.com.",
      wysylanie: "Sending…",
      ok: "Thank you – your message has been sent. We will reply as soon as possible.",
      blad: "The message could not be sent. Please try again or write to kancelaria@adwokat-mincer.com.",
    } : {
      nieaktywny: "Formularz nie jest jeszcze aktywny. Napisz na kancelaria@adwokat-mincer.com.",
      wysylanie: "Wysyłanie…",
      ok: "Dziękujemy – wiadomość została wysłana. Odpowiemy najszybciej, jak to możliwe.",
      blad: "Nie udało się wysłać wiadomości. Spróbuj ponownie albo napisz na kancelaria@adwokat-mincer.com.",
    };
    const ustawStatus = (tekst, rodzaj) => {
      status.textContent = tekst;
      status.dataset.rodzaj = rodzaj || "";
    };
    formularz.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!ID_FORMSPREE) { ustawStatus(T.nieaktywny, "blad"); return; }
      const dane = new FormData(formularz);
      if (dane.get("_gotcha")) { formularz.reset(); ustawStatus(T.ok, "ok"); return; }   // bot – udajemy sukces
      dane.append("_subject", (en ? "Website message: " : "Wiadomość ze strony: ") + (dane.get("temat") || dane.get("imie") || ""));
      dane.append("_language", en ? "EN" : "PL");
      przycisk.disabled = true;
      ustawStatus(T.wysylanie, "");
      try {
        const odp = await fetch("https://formspree.io/f/" + encodeURIComponent(ID_FORMSPREE), {
          method: "POST", body: dane, headers: { Accept: "application/json" },
        });
        if (!odp.ok) throw new Error(String(odp.status));
        formularz.reset();
        ustawStatus(T.ok, "ok");
      } catch (err) {
        ustawStatus(T.blad, "blad");
      } finally {
        przycisk.disabled = false;
      }
    });
  }
})();

/* ===== wieża (TYMCZASOWO, do wymiany zdjęć): na ekranach 1100–1728 px przesuwa zdjęcie 1 w prawo,
   tak żeby lewa krawędź wieży była co najmniej 50 px za najdalej wysuniętym tekstem strony 1 ===== */
(function () {
  const tlo = document.querySelector(".tlo--rynek");
  if (!tlo) return;
  const OBRAZ_W = 1469, OBRAZ_H = 979;
  // lewa krawędź wieży w pikselach obrazu, co 20 px wysokości (0–700); niżej podstawa ~640
  const PROFIL = [779, 777, 773, 773, 763, 763, 763, 752, 743, 743, 733, 733, 733, 733, 711, 700, 690, 690, 690, 693, 687, 666, 662, 650, 650, 650, 657, 660, 645, 645, 636, 631, 631, 631, 640, 641];
  const wiezaX = (yObraz) => {
    const i = Math.max(0, Math.min(PROFIL.length - 1, Math.floor(yObraz / 20)));
    return yObraz > 720 ? 631 : PROFIL[i];
  };
  function przelicz() {
    const szer = document.documentElement.clientWidth;
    tlo.classList.remove("tlo--przesuniete");
    if (szer < 1100 || szer > 1728) return;
    const tr = tlo.getBoundingClientRect();
    const skala = tr.height / OBRAZ_H, szerObrazu = OBRAZ_W * skala;
    const bazowa = (tr.width - szerObrazu) / 2;            // tak jak "center" przy dopasowaniu do wysokości
    const odstep = 50;
    let przes = 0;
    document.querySelectorAll(".sekcja--start .tytul, .sekcja--start .podtytul, .sekcja--start .tekst--start .linia, .sekcja--start .jezyki").forEach((e) => {
      const r = document.createRange(); r.selectNodeContents(e);
      for (const q of r.getClientRects()) {
        if (!q.width) continue;
        for (const y of [q.top, (q.top + q.bottom) / 2, q.bottom]) {
          const yObraz = (y - tr.top) / skala;
          const wieza = bazowa + wiezaX(yObraz) * skala;
          przes = Math.max(przes, q.right + odstep - wieza);
        }
      }
    });
    if (przes <= 0) return;
    tlo.style.setProperty("--lewa-zdj", (bazowa + przes).toFixed(1) + "px");
    tlo.classList.add("tlo--przesuniete");
  }
  przelicz();
  window.addEventListener("load", () => { przelicz(); setTimeout(przelicz, 1600); });
  window.addEventListener("resize", przelicz);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(przelicz);
  new MutationObserver(przelicz).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();

/* ===== FAQ: kliknięcie w pytanie rozwija / zwija odpowiedź ===== */
(function () {
  document.querySelectorAll(".faq__przycisk").forEach((b) => {
    b.addEventListener("click", () => {
      const otw = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(otw));
      document.getElementById(b.getAttribute("aria-controls")).classList.toggle("otwarte", otw);
    });
  });

  /* =========================================================
     Przejście z okienka usługi na stronę usługi („Pokaż więcej”) – View Transitions.
     Tuż przed zdjęciem obrazu starej strony okienko dostaje nazwy warstw: tło (rozlewa się na całą
     stronę), treść i przyciski (gasną), zdjęcie (osobny element – przesuwa się na miejsce zdjęcia
     na stronie usługi). Animacje opisuje style.css (typ przejścia „z-popupu”).
     ========================================================= */
  let okienkoDoUslugi = null;
  document.addEventListener("click", (e) => {
    const w = e.target.closest && e.target.closest(".opis__wiecej");
    if (!w || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) { okienkoDoUslugi = null; return; }
    okienkoDoUslugi = w.closest(".opis");
    try { sessionStorage.setItem("z-popupu", new URL(w.href, location.href).pathname); } catch (x) {}
  }, true);
  const sprzatnijOkienkoVT = () => {
    document.querySelectorAll(".zj-vt-zdjecie").forEach((el) => el.remove());
    document.querySelectorAll(".opis--vt").forEach((o) => {
      o.classList.remove("opis--vt");
      [o, ...o.querySelectorAll(".opis__tresc, .opis__wiecej, .opis__zamknij")].forEach((el) => { el.style.viewTransitionName = ""; });
    });
  };
  window.addEventListener("pageswap", (e) => {
    const o = okienkoDoUslugi;
    okienkoDoUslugi = null;
    if (!e.viewTransition || !o || !o.classList.contains("otwarty")) return;
    // zdjęcie okienka (rysowane przez ::before i nakładkę ::after) – jako osobny element
    const pb = getComputedStyle(o, "::before"), pa = getComputedStyle(o, "::after");
    const nakladka = pa.backgroundImage.split(/,\s*(?=linear-gradient)/);
    const rozmiaryA = pa.backgroundSize.split(/,\s*/), pozycjeA = pa.backgroundPosition.split(/,\s*/);
    const z = document.createElement("span");
    z.className = "zj-vt-zdjecie"; z.setAttribute("aria-hidden", "true");
    Object.assign(z.style, {
      backgroundImage: (nakladka[1] ? nakladka[1] + ", " : "") + pb.backgroundImage,
      backgroundSize: (nakladka[1] ? (rozmiaryA[1] || "100% 100%") + ", " : "") + pb.backgroundSize,
      backgroundPosition: (nakladka[1] ? (pozycjeA[1] || "0 0") + ", " : "") + pb.backgroundPosition,
      backgroundRepeat: "no-repeat",
      transform: pb.transform === "none" ? "" : pb.transform,
      viewTransitionName: "vt-zdjecie",
    });
    o.appendChild(z);
    o.classList.add("opis--vt");
    o.style.viewTransitionName = "vt-opis";
    const t = o.querySelector(".opis__tresc"), w = o.querySelector(".opis__wiecej"), x = o.querySelector(".opis__zamknij");
    if (t) t.style.viewTransitionName = "vt-opis-tekst";
    if (w) w.style.viewTransitionName = "vt-opis-wiecej";
    if (x) x.style.viewTransitionName = "vt-opis-x";
  });
  // powrót przyciskiem „wstecz” (strona z pamięci podręcznej) – okienko bez nazw i dodatkowego zdjęcia
  window.addEventListener("pageshow", sprzatnijOkienkoVT);
})();
