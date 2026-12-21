/* wersja 166 */
/* =========================================================
   Blog kancelarii
   1. Pasek menu przy przewijaniu (jak na stronie głównej)
   2. Wyszukiwarka, słowa kluczowe i strony 1, 2, 3…
   3. Rozwijanie kafla we wpis (i zwijanie przyciskiem ×)
   4. Bieżący rok w stopce
   ========================================================= */
(function () {
  "use strict";

  const malyRuch = window.matchMedia("(prefers-reduced-motion: reduce)");
  const NA_STRONE = 6;

  /* ---------- 1. Pasek menu ---------- */
  const naglowek = document.querySelector(".naglowek");
  let ostatnieY = window.scrollY, dolNaglowka = 0;
  function aktualizujPasek() {
    const y = window.scrollY;
    if (document.documentElement.classList.contains("vt-z-uslugi")) { ostatnieY = y; return; }   // trwa przejście ze strony usługi – pasek stoi
    const pasek = naglowek.classList.contains("naglowek--pasek");
    if (!pasek) dolNaglowka = naglowek.offsetTop + naglowek.offsetHeight;
    if (!pasek && y > dolNaglowka + 40) {
      naglowek.classList.add("bez-przejscia", "naglowek--pasek", "naglowek--ukryty");
      void naglowek.offsetWidth;
      naglowek.classList.remove("bez-przejscia");
    } else if (pasek && y <= 2 && document.documentElement.classList.contains("z-uslugi-morf") && window.zjMorfPaska) {
      // po przejściu ze strony usługi: pasek nie odjeżdża – zmienia się w nagłówek w miejscu
      document.documentElement.classList.remove("z-uslugi-morf");
      window.zjMorfPaska(naglowek);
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

  /* ---------- 2. Wyszukiwarka, słowa kluczowe, strony ---------- */
  const uklad = document.querySelector(".blog-uklad");
  const obszar = document.querySelector(".blog-karty-obszar");
  const karty = [...document.querySelectorAll(".karta")];
  const pole = document.getElementById("blog-szukaj");
  const tagi = [...document.querySelectorAll(".blog-tagi button")];
  const stronyEl = document.querySelector(".blog-strony");
  const brak = document.querySelector(".blog-brak");
  let strona = 1;

  const normalizuj = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");

  let tagAktywny = null;   // kliknięte słowo kluczowe: wpisy oznaczone tym słowem
  function pasujace() {
    if (tagAktywny) return karty.filter((k) => k.dataset.tagi.split("|").includes(tagAktywny));
    const slowa = normalizuj(pole.value.trim()).split(/\s+/).filter(Boolean);
    return karty.filter((k) => slowa.every((s) => k.dataset.szukaj.includes(s)));
  }

  function pokazKarty() {
    const lista = pasujace();
    const ileStron = Math.max(1, Math.ceil(lista.length / NA_STRONE));
    strona = Math.min(strona, ileStron);
    karty.forEach((k) => { k.hidden = true; });
    lista.slice((strona - 1) * NA_STRONE, strona * NA_STRONE).forEach((k) => { k.hidden = false; });
    brak.hidden = lista.length > 0;
    stronyEl.innerHTML = "";
    rysujDol(ileStron);
    if (ileStron > 1) {
      for (let i = 1; i <= ileStron; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = String(i);
        b.setAttribute("aria-label", (document.documentElement.lang === "en" ? "Page " : "Strona ") + i);
        if (i === strona) b.setAttribute("aria-current", "page");
        b.addEventListener("click", () => {
          strona = i;
          zamknij(false);
          pokazKarty();
          przewinDo(obszar);
        });
        stronyEl.appendChild(b);
      }
    }
  }

  // Wyraźna nawigacja pod kafelkami: „← Poprzednia  1  2  Następna →”
  function rysujDol(ileStron) {
    const en = document.documentElement.lang === "en";
    let dol = obszar.querySelector(".zj-strony");
    if (!dol) {
      dol = document.createElement("nav");
      dol.className = "zj-strony";
      obszar.querySelector(".blog-karty").after(dol);
    }
    dol.setAttribute("aria-label", en ? "Blog pages" : "Strony bloga");
    dol.innerHTML = "";
    dol.hidden = ileStron < 2;
    if (ileStron < 2) return;
    const przycisk = (tekst, cel, etykieta, biezacy) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = tekst;
      if (etykieta) b.setAttribute("aria-label", etykieta);
      if (biezacy) b.setAttribute("aria-current", "page");
      b.addEventListener("click", () => { strona = cel; zamknij(false); pokazKarty(); przewinDo(obszar); });
      dol.appendChild(b);
    };
    if (strona > 1) przycisk(en ? "← Previous" : "← Poprzednia", strona - 1, null, false);
    for (let i = 1; i <= ileStron; i++) przycisk(String(i), i, (en ? "Page " : "Strona ") + i, i === strona);
    if (strona < ileStron) przycisk(en ? "Next →" : "Następna →", strona + 1, null, false);
  }

  function filtruj() {
    zamknij(false);
    strona = 1;
    tagi.forEach((t) => t.setAttribute("aria-pressed", String(t.textContent === tagAktywny)));
    pokazKarty();
  }
  pole.addEventListener("input", () => { tagAktywny = null; filtruj(); });
  tagi.forEach((t) => t.addEventListener("click", () => {
    const aktywny = tagAktywny === t.textContent;
    tagAktywny = aktywny ? null : t.textContent;
    pole.value = tagAktywny || "";
    filtruj();
  }));
  // link z podstrony usługi: blog/?tag=… od razu filtruje wpisy po słowie kluczowym
  try {
    const q = new URLSearchParams(location.search).get("tag");
    if (q && karty.some((k) => (k.dataset.tagi || "").split("|").includes(q))) {
      tagAktywny = q; pole.value = q; filtruj();
    }
  } catch (e) {}

  function przewinDo(el) {
    const y = el.getBoundingClientRect().top + window.scrollY - 40;
    if (Math.abs(window.scrollY - y) > 2 && window.scrollY > y) {
      bezPaskaDo = performance.now() + 1500;
      if (naglowek.classList.contains("naglowek--pasek")) naglowek.classList.add("naglowek--ukryty");
      window.scrollTo({ top: y, behavior: malyRuch.matches ? "auto" : "smooth" });
    }
  }

  /* ---------- Dane kontaktowe przy otwartym wpisie ----------
     Komputer: w prawym dolnym rogu, wyrównane do przycisku ×, widoczne tylko nad białą częścią wpisu
     (tekst jest czarny). Telefon: belka na dole ekranu, stale przy otwartym wpisie. */
  const blogKontakt = document.querySelector(".blog-kontakt");
  const telefon = window.matchMedia("(max-width: 1099px)");
  function aktualizujKontaktBloga() {
    if (!blogKontakt) return;
    let widac = !!otwarty;
    if (widac && !telefon.matches) {
      const w = otwarty.getBoundingClientRect(), k = blogKontakt.getBoundingClientRect();
      const bialeOd = w.top + otwarty.querySelector(".wpis__okladka").offsetHeight;
      widac = k.top > bialeOd && k.bottom < w.bottom - 20;
    }
    blogKontakt.classList.toggle("widoczny", widac);
    zwijanieKontaktu();
  }

  /* Węższy ekran: gdy lewa krawędź danych kontaktowych zbliży się na 50 px do prawej krawędzi
     tekstu wpisu, dane odjeżdżają w prawo (0,5 s, ease-in-out) aż zostanie "tel…" i "e-mail…".
     Jeden egzemplarz tekstu – każda linijka przesuwa się o tyle, ile trzeba; prawa krawędź to maska. */
  let stanZwin = null, zegarMaski = 0;
  function zwijanieKontaktu() {
    if (!blogKontakt) return;
    const linie = [...blogKontakt.querySelectorAll(".blog-kontakt__w")];
    if (!otwarty || telefon.matches) {
      if (stanZwin !== null) { blogKontakt.classList.remove("bk--zwin"); linie.forEach((l) => l.style.removeProperty("--x")); stanZwin = null; }
      return;
    }
    const tresc = otwarty.querySelector(".wpis__tresc");
    const tr = tresc.getBoundingClientRect();
    const kolumna = tr.right - parseFloat(getComputedStyle(tresc).paddingRight);
    const prawa = blogKontakt.getBoundingClientRect().right;
    const pelna = Math.max(...linie.map((l) => l.offsetWidth));
    const zwin = prawa - pelna - kolumna < 50;
    let widoczna = 0;
    linie.forEach((l) => {
      const pref = l.querySelector(".blog-kontakt__pref"), wielo = l.querySelector(".blog-kontakt__wielo");
      if (pref) {
        const w = pref.offsetWidth + wielo.offsetWidth;
        l.style.setProperty("--pref", pref.offsetWidth + "px");
        l.dataset.x = l.offsetWidth - w;
        widoczna = Math.max(widoczna, w);
      } else {
        l.dataset.x = 0;                              // dni i godziny zostają na miejscu
        widoczna = Math.max(widoczna, l.offsetWidth);
      }
    });
    blogKontakt.style.setProperty("--szer", (zwin ? widoczna : pelna) + "px");
    if (zwin === stanZwin) { if (zwin) linie.forEach((l) => l.style.setProperty("--x", l.dataset.x + "px")); return; }
    const pierwszy = stanZwin === null;
    stanZwin = zwin;
    if (pierwszy) blogKontakt.classList.add("bk--bez-animacji");     // małe okno od początku: od razu skrót
    blogKontakt.classList.toggle("bk--zwin", zwin);
    linie.forEach((l) => { if (zwin) l.style.setProperty("--x", l.dataset.x + "px"); else l.style.removeProperty("--x"); });
    if (pierwszy) { void blogKontakt.offsetWidth; requestAnimationFrame(() => blogKontakt.classList.remove("bk--bez-animacji")); return; }
    // maska prawej krawędzi: zakres gradientu 0 → 10 px → 0 w trakcie ruchu
    blogKontakt.classList.remove("bk--maska"); void blogKontakt.offsetWidth; blogKontakt.classList.add("bk--maska");
    clearTimeout(zegarMaski); zegarMaski = setTimeout(() => blogKontakt.classList.remove("bk--maska"), 550);
  }
  // najechanie na zwinięte dane: pełny tekst wychodzi z prawej do lewej (ta sama animacja w drugą stronę)
  function maskaKontaktu() {
    blogKontakt.classList.remove("bk--maska"); void blogKontakt.offsetWidth; blogKontakt.classList.add("bk--maska");
    clearTimeout(zegarMaski); zegarMaski = setTimeout(() => blogKontakt.classList.remove("bk--maska"), 550);
  }
  if (blogKontakt) {
    blogKontakt.addEventListener("pointerenter", () => {
      if (!stanZwin) return;
      const pelna = Math.max(...[...blogKontakt.querySelectorAll(".blog-kontakt__w")].map((l) => l.offsetWidth));
      blogKontakt.dataset.szerZwin = blogKontakt.style.getPropertyValue("--szer");
      blogKontakt.style.setProperty("--szer", pelna + "px");
      blogKontakt.classList.add("bk--hover"); maskaKontaktu();
    });
    blogKontakt.addEventListener("pointerleave", () => {
      if (!blogKontakt.classList.contains("bk--hover")) return;
      blogKontakt.classList.remove("bk--hover");
      if (blogKontakt.dataset.szerZwin) blogKontakt.style.setProperty("--szer", blogKontakt.dataset.szerZwin);
      maskaKontaktu();
    });
  }
  window.addEventListener("scroll", () => requestAnimationFrame(aktualizujKontaktBloga), { passive: true });
  window.addEventListener("resize", aktualizujKontaktBloga);

  // flagi PL / ENG prowadzą do tej samej strony (lista albo ten sam wpis) w drugim języku
  function ustawFlagi(slug) {
    document.querySelectorAll(".blog-jezyki a, .kontakt__jezyk a").forEach((a) => {
      const baza = a.getAttribute("href").replace(/[^/]*$/, "");
      a.setAttribute("href", baza + (slug ? slug + ".html" : ""));
    });
  }

  /* ---------- 3. Rozwijanie kafla we wpis ----------
     Otwieranie: przyciemnienie kafla gaśnie (0,3 s), potem kafel rośnie do pełnego wpisu,
     a spod jego dolnej krawędzi wyjeżdża biały gradient (3 s, wyhamowanie). Teksty wpisu
     pojawiają się kolejno już w trakcie. Wszystko maskowane przez kafel.
     Zamykanie: odwrotnie. Pozostałe kafle cały czas leżą pod spodem (bez błyskania). */
  const CZAS = 700, WYGASZENIE = 0, BIEL = 750;   // biel wchodzi od razu i szybko
  const KRZYWA = "cubic-bezier(0.2, 0.7, 0.1, 1)";
  const indeksBloga = document.body.dataset.indeks || "./";
  let otwarty = null, trwa = null;

  function prostokat(el) {
    const a = obszar.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { left: r.left - a.left, top: r.top - a.top, width: r.width, height: r.height };
  }
  // minHeight 0: bez tego CSS-owe min-height wpisu (1555 px) blokowało animację wysokości –
  // kafel rósł tylko w poziomie, a w pionie od razu "skakał" do 1555 px
  const px = (r) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", minHeight: "0px" });

  function linieWpisu(wpis) {
    const tytul = wpis.querySelector(".wpis__tytul");
    const data = wpis.querySelector(".wpis__data");
    const el = data.dataset.lot ? [wpis.querySelector(".wpis__zamknij")] : [data, wpis.querySelector(".wpis__zamknij")];
    if (!tytul.dataset.lot) el.push(tytul);              // tytuł animowany przelotem – osobno
    el.push(wpis.querySelector(".wpis__lead"));
    wpis.querySelectorAll(".wpis__tresc > *").forEach((x) => {
      if (x.tagName === "UL" || x.tagName === "OL") el.push(...x.children); else el.push(x);
    });
    el.push(wpis.querySelector(".wpis__autor"));
    return el;
  }
  function pokazTeksty(wpis, start) {
    linieWpisu(wpis).forEach((el, i) => {
      el.classList.add("wpis-linia");
      el.style.setProperty("--opoznienie", Math.round(start + Math.min(i, 30) * 70) + "ms");
    });
    void wpis.offsetWidth;
    wpis.classList.remove("wpis--teksty-ukryte");
  }

  /* Treść wpisu jest tylko na jego własnej stronie (slug.html) – dzięki temu każdy adres
     ma unikalną treść dla Google. Lista dociąga wpis w tle (już przy najechaniu na kafel). */
  const pobrane = {};
  function pobierzWpis(slug) {
    const jest = document.getElementById("wpis-" + slug);
    if (jest) return Promise.resolve(jest);
    if (!pobrane[slug]) {
      pobrane[slug] = fetch(slug + ".html", { credentials: "same-origin" })
        .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then((tekst) => {
          const doc = new DOMParser().parseFromString(tekst, "text/html");
          const art = doc.getElementById("wpis-" + slug);
          if (!art) throw new Error("brak wpisu");
          const wpis = document.importNode(art, true);
          wpis.hidden = true;
          const h1 = wpis.querySelector("h1.wpis__tytul");   // na liście tytuł wpisu to h2
          if (h1) { const h2 = document.createElement("h2"); h2.className = h1.className; h2.innerHTML = h1.innerHTML; h1.replaceWith(h2); }
          obszar.appendChild(wpis);
          wpis.querySelector(".wpis__zamknij").addEventListener("click", (e) => { e.preventDefault(); zamknij(true, true); });
          return wpis;
        })
        .catch((e) => { delete pobrane[slug]; throw e; });
    }
    return pobrane[slug];
  }

  function otworz(slug, animacja, doHistorii) {
    const jest = document.getElementById("wpis-" + slug);
    if (!jest) {
      pobierzWpis(slug).then(() => otworz(slug, animacja, doHistorii))
        .catch(() => { location.href = slug + ".html"; });   // awaryjnie zwykłe przejście na stronę wpisu
      return;
    }
    const wpis = jest;
    if (otwarty === wpis) return;
    zamknij(false);
    const karta = karty.find((k) => k.dataset.slug === slug);
    const ruch = animacja && !malyRuch.matches;
    wpis.hidden = false;
    wpis.classList.add("wpis--teksty-ukryte");
    linieWpisu(wpis).forEach((el) => el.classList.add("wpis-linia"));
    const cel = { left: 0, top: 0, width: wpis.offsetWidth, height: wpis.offsetHeight };
    obszar.style.minHeight = cel.height + "px";
    uklad.classList.add("wpis-otwarty");
    otwarty = wpis;
    setTimeout(aktualizujKontaktBloga, CZAS + 50);
    if (doHistorii) history.pushState({ wpis: slug }, "", slug + ".html");
    document.title = wpis.dataset.tytul + (document.body.dataset.sufiks || "");
    ustawFlagi(slug);

    if (ruch && karta && !karta.hidden) {
      const lot = telefon.matches ? null : przygotujLot(karta, wpis);   // tytuł "przelatuje" z kafla
      const start = prostokat(karta.querySelector(".karta__link"));
      karta.style.visibility = "hidden";                 // wpis zastępuje kafel – bez "duplikatu" pod spodem
      wpis.classList.add("wpis--start");                 // przyciemnienie 100%, biel schowana pod kaflem
      Object.assign(wpis.style, px(start));
      // zdjęcie wpisu na starcie ma wysokość kafla (bez pustego paska u dołu), potem dochodzi do swojej wysokości
      const okl = wpis.querySelector(".wpis__okladka"), hOkl = okl.offsetHeight;
      okl.animate([{ height: Math.max(start.height, hOkl) + "px" }, { height: hOkl + "px" }], { duration: CZAS, delay: WYGASZENIE, easing: KRZYWA, fill: "backwards" });
      przewinDo(obszar);
      void wpis.offsetWidth;
      wpis.querySelector(".wpis__ciemne").style.opacity = "0";   // 1) przyciemnienie gaśnie
      trwa = setTimeout(() => {
        // 2) kafel rośnie, biel wyjeżdża spod spodu, teksty wchodzą
        const a = wpis.animate([px(start), px(cel)], { duration: CZAS, easing: KRZYWA, fill: "forwards" });
        // styl startowy zostaje do końca animacji – inaczej przez klatkę wpis miga w pełnym rozmiarze
        a.onfinish = () => { wpis.style.cssText = ""; a.cancel(); };
        wpis.classList.remove("wpis--start");
        wpis.querySelector(".wpis__ciemne").style.opacity = "";
        const biel = wpis.querySelector(".wpis__biel");
        if (true) {   // biel startuje tuż pod dolną krawędzią kafla (komputer i telefon)
          // telefon: biel startuje tuż pod dolną krawędzią kafla i płynnie wsuwa się
          // (przesunięcie + rozciąganie w pionie + krycie), zamiast "wskakiwać" z daleka
          const d = Math.max(0, start.height - biel.offsetTop);
          biel.style.transformOrigin = "top";
          biel.animate(
            [{ transform: `translateY(${d}px) scaleY(0.3)`, opacity: 0 },
             { transform: `translateY(${d * 0.4}px) scaleY(0.75)`, opacity: 1, offset: 0.35 },
             { transform: "translateY(0) scaleY(1)", opacity: 1 }],
            { duration: BIEL, easing: "cubic-bezier(0.2, 0, 0.1, 1)" });
        } else {
          biel.animate(
            [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
            { duration: BIEL, easing: "cubic-bezier(0, 0, 0.2, 1)" });
        }
        pokazTeksty(wpis, 150);
        if (lot) lot.start(start, cel);
      }, WYGASZENIE);
    } else {
      pokazTeksty(wpis, 300);           // np. wejście prosto na adres wpisu – teksty wchodzą kolejno
    }
  }

  /* tekst kafla jako pojedyncze litery (słowa się nie rozdzielają) */
  function litery(karta) {
    if (!karta.dataset.litery) {
      karta.querySelectorAll(".karta__data, .karta__tytul").forEach((el) => {
        const tekst = el.textContent;
        el.textContent = "";
        tekst.split(/(\s+)/).forEach((kawalek) => {
          if (/^\s+$/.test(kawalek)) { el.appendChild(document.createTextNode(kawalek)); return; }
          const slowo = document.createElement("span");
          slowo.className = "karta__slowo";
          [...kawalek].forEach((z) => {
            const l = document.createElement("span");
            l.className = "karta__litera";
            l.textContent = z;
            slowo.appendChild(l);
          });
          el.appendChild(slowo);
        });
      });
      karta.dataset.litery = "1";
    }
    return [...karta.querySelectorAll(".karta__litera")];
  }
  function ukryjTekstKarty(karta) { litery(karta).forEach((l) => { l.style.opacity = "0"; }); }
  function napiszTekstKarty(karta) {
    const l = litery(karta), krok = Math.min(18, 700 / l.length);
    l.forEach((x, i) => {
      x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: i * krok, easing: "ease-out", fill: "forwards" })
        .onfinish = () => { x.style.opacity = ""; };
    });
  }

  /* Przelot tytułu: pierwsza linijka tytułu z kafla leci na miejsce pierwszej linijki tytułu we wpisie,
     dalsze linijki kafla gasną, a reszta tytułu wpisu (z łamaniem jak we wpisie) pisze się w trakcie otwierania. */
  function slowaTytulu(el) {
    if (!el.dataset.slowa) {
      const tekst = el.textContent.trim();
      el.textContent = "";
      tekst.split(/\s+/).forEach((slowo, i) => {
        if (i) el.appendChild(document.createTextNode(" "));
        const sp = document.createElement("span");
        sp.className = "karta__slowo";
        [...slowo].forEach((z) => { const l = document.createElement("span"); l.className = "karta__litera"; l.textContent = z; sp.appendChild(l); });
        el.appendChild(sp);
      });
      el.dataset.slowa = "1";
    }
    return [...el.querySelectorAll(".karta__slowo")];
  }
  /* Data publikacji jest "przyczepiona" do lewego górnego rogu kafla/wpisu: rusza się razem z nim,
     a jej odległość od krawędzi płynnie zmienia się z odległości na kaflu do odległości we wpisie. */
  function lotDaty(dk, dw, otwieranie, ps, pe) {
    if (!dk || !dw) return null;
    const o = obszar.getBoundingClientRect(), rk = dk.getBoundingClientRect(), rw = dw.getBoundingClientRect();
    const sk = rk.width / (dk.offsetWidth || rk.width);                       // skala powiększonego kafla
    // odstępy od lewego górnego rogu: na kaflu i we wpisie
    const kafel = otwieranie ? ps : pe;
    const wr = dw.closest(".wpis").getBoundingClientRect();                  // odstęp daty od rogu wpisu (stały)
    const offK = { x: rk.left - o.left - kafel.left, y: rk.top - o.top - kafel.top };
    const offW = { x: rw.left - wr.left, y: rw.top - wr.top };
    const t = `translate(${offK.x - offW.x}px, ${offK.y - offW.y}px) scale(${sk})`;
    dw.dataset.lot = "1";
    dw.classList.remove("wpis-linia");
    dw.style.opacity = "";
    dw.style.transformOrigin = "0 0";
    return {
      start() {
        const kl = otwieranie ? [{ transform: t }, { transform: "translate(0, 0) scale(1)" }]
                              : [{ transform: "translate(0, 0) scale(1)" }, { transform: t }];
        dw.animate(kl, { duration: CZAS, delay: otwieranie ? 0 : 200, easing: KRZYWA, fill: otwieranie ? "backwards" : "forwards" });
        setTimeout(() => {
          delete dw.dataset.lot;
          if (!otwieranie) dw.getAnimations().forEach((x) => x.cancel());   // wpis jest już schowany
        }, CZAS + 250);
      },
    };
  }

  function przygotujLot(karta, wpis) {
    const tk = karta.querySelector(".karta__tytul"), tw = wpis.querySelector(".wpis__tytul");
    litery(karta);
    const sk = [...tk.querySelectorAll(".karta__slowo")];
    const sw = slowaTytulu(tw);
    if (!sk.length || sk.length !== sw.length) return null;
    const gora = sk[0].getBoundingClientRect().top;
    const n = sk.filter((x) => Math.abs(x.getBoundingClientRect().top - gora) < 4).length;
    const o = obszar.getBoundingClientRect(), rk = tk.getBoundingClientRect(), rw = tw.getBoundingClientRect();
    // dolne linijki tytułu z kafla: nieruchoma kopia, która szybko gaśnie
    const klon = tk.cloneNode(true);
    klon.classList.add("tytul-lot");
    Object.assign(klon.style, { left: rk.left - o.left + "px", top: rk.top - o.top + "px", width: tk.offsetWidth + "px",
      transform: `scale(${rk.width / (tk.offsetWidth || rk.width)})`, transformOrigin: "0 0" });
    [...klon.querySelectorAll(".karta__slowo")].forEach((x, i) => { if (i < n) x.style.opacity = "0"; });
    const dk = karta.querySelector(".karta__data"), dw = wpis.querySelector(".wpis__data");
    if (dw) { dw.dataset.lot = "1"; dw.classList.remove("wpis-linia"); dw.style.opacity = ""; }
    const skala = rk.width / (tk.offsetWidth || rk.width);                  // kafel mógł być powiększony (hover)
    tw.style.width = rw.width + "px";          // stałe łamanie linijek przez cały lot
    tw.style.maxWidth = "none";
    tw.dataset.lot = "1";
    tw.classList.remove("wpis-linia");
    tw.style.opacity = "";
    sw.forEach((x, i) => { x.style.opacity = i < n ? "" : "0"; x.querySelectorAll(".karta__litera").forEach((l) => { l.style.opacity = ""; }); });
    return {
      // start / cel – prostokąty wpisu (względem obszaru) na początku i na końcu rozwijania
      start(start, cel) {
        // sam tytuł wpisu leci: jego pierwsza linijka startuje dokładnie z miejsca pierwszej linijki kafla.
        // Ruch = ruch rozwijającego się wpisu + przesunięcie zanikające tą samą krzywą → idealnie w parze.
        const sx = rk.left - (rw.left + (start.left - cel.left)), sy = rk.top - (rw.top + (start.top - cel.top));
        tw.style.transformOrigin = "0 0";
        tw.animate([{ transform: `translate(${sx}px, ${sy}px) scale(${skala})` }, { transform: "translate(0, 0) scale(1)" }],
          { duration: CZAS, easing: KRZYWA, fill: "backwards" });
        const data = lotDaty(dk, dw, true, start, cel);
        obszar.appendChild(klon);
        [...klon.querySelectorAll(".karta__slowo")].slice(n).forEach((x) =>
          x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" }));
        setTimeout(() => klon.remove(), 200);
        // reszta tytułu pojawia się słowo po słowie
        const reszta = sw.slice(n);
        const krok = reszta.length ? 1000 / reszta.length : 0;
        reszta.forEach((x, i) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, delay: 260 + i * krok, fill: "forwards" })
          .onfinish = () => { x.style.opacity = ""; });
        if (data) data.start();
        setTimeout(() => { tw.style.width = ""; tw.style.maxWidth = ""; }, CZAS + 30);
        setTimeout(() => { delete tw.dataset.lot; }, 260 + 1000 + 500);
      },
    };
  }

  /* Powrót tytułu: pierwsza linijka tytułu kafla leci z miejsca tytułu we wpisie na kafel,
     dalsze słowa tytułu wpisu szybko gasną, a reszta tytułu (i data) na kaflu pisze się w trakcie zamykania. */
  function przygotujPowrot(karta, wpis) {
    const tk = karta.querySelector(".karta__tytul"), tw = wpis.querySelector(".wpis__tytul");
    litery(karta);
    const sk = [...tk.querySelectorAll(".karta__slowo")];
    const sw = slowaTytulu(tw);
    if (!sk.length || sk.length !== sw.length) return null;
    const gora = sk[0].getBoundingClientRect().top;
    const n = sk.filter((x) => Math.abs(x.getBoundingClientRect().top - gora) < 4).length;
    const o = obszar.getBoundingClientRect(), rk = tk.getBoundingClientRect(), rw = tw.getBoundingClientRect();
    const klon = tk.cloneNode(true);
    klon.classList.add("tytul-lot");
    Object.assign(klon.style, { left: rk.left - o.left + "px", top: rk.top - o.top + "px", width: rk.width + "px" });
    [...klon.querySelectorAll(".karta__slowo")].forEach((x, i) => {
      x.style.opacity = i < n ? "" : "0";
      x.querySelectorAll(".karta__litera").forEach((l) => { l.style.opacity = ""; });
    });
    const dx = rw.left - rk.left, dy = rw.top - rk.top;
    const data = lotDaty(karta.querySelector(".karta__data"), wpis.querySelector(".wpis__data"), false, prostokat(wpis), prostokat(karta.querySelector(".karta__link")));
    return {
      start() {
        if (data) data.start();
        // tytuł we wpisie: pierwsza linijka od razu "przechodzi" w lecący klon, reszta szybko gaśnie
        sw.slice(0, n).forEach((x) => { x.style.opacity = "0"; });
        sw.slice(n).forEach((x) => x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: "forwards" }));
        obszar.appendChild(klon);
        klon.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
          { duration: CZAS, delay: 200, easing: KRZYWA, fill: "both" });
        // kafel: pierwsza linijka ukryta do końca lotu, reszta tytułu pojawia się słowo po słowie
        litery(karta).forEach((l) => { l.style.opacity = ""; });
        sk.slice(0, n).forEach((x) => { x.style.opacity = "0"; });
        // reszta tytułu na kaflu bez osobnej animacji – pojawia się raz, razem z gaśnięciem wpisu (bez „podwójnego” zapalania)
        sk.slice(n).forEach((x) => { x.style.opacity = ""; });
        setTimeout(() => {
          sk.slice(0, n).forEach((x) => { x.style.opacity = ""; });
          klon.remove();
          sw.forEach((x) => { x.style.opacity = ""; x.getAnimations().forEach((a) => a.cancel()); });
        }, 200 + CZAS + 30);
      },
    };
  }

  function zamknij(animacja, doHistorii) {
    const wpis = otwarty;
    if (!wpis) return;
    otwarty = null;
    clearTimeout(trwa);
    aktualizujKontaktBloga();
    const karta = karty.find((k) => k.dataset.slug === wpis.dataset.slug);
    if (karta) karta.style.visibility = "";             // kafel wraca pod wpis (przy zamykaniu przenika się z nim)
    const koniec = () => {
      if (document.activeElement && wpis.contains(document.activeElement) || document.activeElement && document.activeElement.closest && document.activeElement.closest(".karta")) document.activeElement.blur();
      wpis.hidden = true;
      wpis.style.cssText = "";
      wpis.classList.remove("wpis--start", "wpis--teksty-ukryte");
      wpis.querySelector(".wpis__ciemne").style.opacity = "";
      obszar.style.minHeight = "";
      uklad.classList.remove("wpis-otwarty");
    };
    if (doHistorii) history.pushState({}, "", indeksBloga);
    document.title = document.body.dataset.tytulBloga;
    ustawFlagi(null);
    if (animacja && !malyRuch.matches && karta && !karta.hidden) {
      wpis.classList.add("wpis--teksty-ukryte");                     // teksty gasną, gradient zostaje
      // start = tylko widoczna część wpisu (od góry wpisu do dolnej krawędzi ekranu) –
      // dzięki temu wszystkie krawędzie dochodzą do kafla w tym samym czasie, proporcjonalnie
      const r = wpis.getBoundingClientRect();
      const start = prostokat(wpis), cel = prostokat(karta.querySelector(".karta__link"));
      start.height = Math.max(cel.height, Math.min(r.height, window.innerHeight - r.top));
      Object.assign(wpis.style, px(start));
      const a = wpis.animate([px(start), px(cel)], { duration: CZAS, easing: KRZYWA, delay: 200, fill: "forwards" });
      // na samym końcu wpis łagodnie przechodzi w kafel pod spodem
      wpis.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: CZAS, delay: 200, fill: "forwards" });
      setTimeout(() => { wpis.querySelector(".wpis__ciemne").style.opacity = "1"; }, 200 + CZAS - 300);
      // tytuł wraca "przelotem" (jak przy otwieraniu, tylko w drugą stronę); na telefonie – pisanie litera po literze
      const powrot = telefon.matches ? null : przygotujPowrot(karta, wpis);
      if (powrot) powrot.start();
      else {
        ukryjTekstKarty(karta);
        setTimeout(() => napiszTekstKarty(karta), 200 + CZAS - 500);
      }
      przewinDo(obszar);
      a.onfinish = () => {
        Object.assign(wpis.style, px(cel));
        wpis.getAnimations().forEach((x) => x.cancel());
        koniec();
      };
    } else {
      wpis.querySelector(".wpis__biel").getAnimations().forEach((x) => x.cancel());
      koniec();
    }
  }

  karty.forEach((k) => {
    const wstepnie = () => { pobierzWpis(k.dataset.slug).catch(() => {}); };
    k.addEventListener("pointerenter", wstepnie, { once: true });
    k.addEventListener("touchstart", wstepnie, { once: true, passive: true });
    k.addEventListener("focusin", wstepnie, { once: true });
    k.querySelector("a").addEventListener("click", (e) => {
      e.preventDefault();
      otworz(k.dataset.slug, true, true);
    });
  });
  document.querySelectorAll(".wpis__zamknij").forEach((x) => x.addEventListener("click", (e) => {
    e.preventDefault();
    zamknij(true, true);
  }));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && otwarty) zamknij(true, true); });

  function zAdresu() {
    const m = location.pathname.match(/\/blog\/([^/]+)\.html$/);
    return m && m[1] !== "index" ? m[1] : null;
  }
  window.addEventListener("popstate", () => {
    // powrót przez historię do drugiej wersji językowej – zwykłe wczytanie strony
    const jezykAdresu = /\/en\//.test(location.pathname) ? "en" : "pl";
    if (jezykAdresu !== document.documentElement.lang) { location.reload(); return; }
    const slug = zAdresu();
    if (slug) otworz(slug, true, false); else zamknij(true, false);
  });

  /* ---------- Animacje wejścia tekstów (jak na stronie kancelarii) ---------- */
  const animacje = document.documentElement.classList.contains("anim");
  const ZAKLADKA = 135;
  function odslon(elementy) {
    elementy.forEach((el, i) => {
      el.style.setProperty("--opoznienie", i * ZAKLADKA + "ms");
      el.classList.add("widoczna");
    });
  }
  if (animacje) {
    // nagłówek, tytuł, opis, wyszukiwarka i słowa kluczowe – od razu po wczytaniu
    const gora = [...document.querySelectorAll(".naglowek .linia, .blog-glowa .linia, .blog-boczny .linia")];
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(() => odslon(gora)));
    // kafle i stopka – gdy wjadą na ekran (także po zmianie strony / filtrze)
    let kolejka = [], zaplanowano = false;
    const obs = new IntersectionObserver((wpisy) => {
      wpisy.forEach((w) => { if (w.isIntersecting) { kolejka.push(w.target); obs.unobserve(w.target); } });
      if (!zaplanowano && kolejka.length) {
        zaplanowano = true;
        requestAnimationFrame(() => { odslon(kolejka.map((el, i) => el)); kolejka = []; zaplanowano = false; });
      }
    }, { threshold: 0.1 });
    document.querySelectorAll(".karta, .blog-stopka .linia").forEach((el) => obs.observe(el));
  } else {
    document.querySelectorAll(".linia").forEach((el) => el.classList.add("widoczna"));
  }

  /* start */
  pokazKarty();
  const naStarcie = document.body.dataset.wpis;
  if (naStarcie) {
    const k = karty.find((x) => x.dataset.slug === naStarcie);
    if (k && k.hidden) { strona = Math.floor(karty.indexOf(k) / NA_STRONE) + 1; pokazKarty(); }
    otworz(naStarcie, false, false);
  }

  /* ---------- 5. Zmiana języka bez przeładowania (jak na stronie kancelarii) ----------
     Teksty gasną falą litera po literze, a nowe zapalają się za nią z nakładką kilku liter.
     Treść otwartego wpisu (inny układ akapitów) przenika się w całości. */
  const KONTENERY = [".naglowek", ".blog-glowa", ".blog-boczny", ".blog-karty", ".blog-kontakt", ".kontakt", ".blog-stopka", "#zgody"];
  const TEKSTY = ".menu a, .blog-tytul, .blog-opis .linia, .blog-tagi button, .karta__data, .karta__tytul, .blog-brak, " +
                 ".blog-kontakt__w, .kontakt__godziny, .kontakt__maly, .blog-stopka p, .zgody__tytul, .zgody__tekst, .zgody__opcja span, .zgody .przycisk, label.ukryte";
  const ATRYBUTY = ["href", "src", "alt", "title", "aria-label", "placeholder", "lang", "hreflang", "aria-current",
                    "data-tekst", "data-tagi", "data-szukaj", "datetime", "data-tytul"];
  // porównujemy układ (znaczniki), bez klas dodawanych w trakcie działania strony (widoczna, aktywny…)
  const DYNAMICZNE = ".zj-stary, .zj-nowy, .karta__slowo, .karta__litera, .blog-strony button, .zj-strony";
  const sygnatura = (el) => [el, ...el.querySelectorAll("*")].filter((x) => !x.matches(DYNAMICZNE) && !x.closest(".zj-stary")).map((x) => (x.matches(".blog-tytul") ? "TYTUL" : x.tagName)).join("|");   // h1 na liście, p na stronie wpisu
  function kopiujAtrybuty(a, b) {
    const ea = [a, ...a.querySelectorAll("*")], eb = [b, ...b.querySelectorAll("*")];
    ea.forEach((x, i) => {
      const y = eb[i]; if (!y) return;
      ATRYBUTY.forEach((n) => { if (y.hasAttribute(n)) x.setAttribute(n, y.getAttribute(n)); else if (x.hasAttribute(n)) x.removeAttribute(n); });
    });
  }
  function rozbijNaLitery(el) {
    const litery = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const wezly = []; while (w.nextNode()) wezly.push(w.currentNode);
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
  function zamienTekst(el, nowyHTML) {
    if (el.innerHTML === nowyHTML) return;
    if (malyRuch.matches) { el.innerHTML = nowyHTML; return; }
    // element w linii (np. linijki opisu na telefonie, które płyną jak zwykły akapit) i tagi
    // (zmieniają szerokość i przeskakują między wierszami): nakładka ze starym tekstem nie ma tu
    // stałego miejsca – całość gaśnie i zapala się w miejscu
    if (getComputedStyle(el).display.startsWith("inline") || el.matches(".blog-tagi button")) {
      const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      a.onfinish = () => { el.innerHTML = nowyHTML; a.cancel(); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 }); };
      return;
    }
    const stary = document.createElement("span");
    stary.setAttribute("aria-hidden", "true");
    stary.className = "zj-stary";
    stary.innerHTML = el.innerHTML;
    el.innerHTML = nowyHTML;
    if (getComputedStyle(el).position === "static") el.classList.add("zj-wzgledny");
    el.appendChild(stary);
    const ls = rozbijNaLitery(stary);
    const nowy = document.createElement("span"); nowy.className = "zj-nowy";
    while (el.firstChild !== stary) nowy.appendChild(el.firstChild);
    el.insertBefore(nowy, stary);
    const ln = rozbijNaLitery(nowy);
    const krok = 600 / (Math.max(ls.length, ln.length) + 9);
    ls.forEach((l, i) => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: krok * 10, delay: i * krok, fill: "forwards" }));
    ln.forEach((l, i) => l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: krok * 10, delay: (i + 7) * krok, fill: "backwards" }));
    setTimeout(() => { el.innerHTML = nowyHTML; el.classList.remove("zj-wzgledny"); }, krok * (Math.max(ls.length, ln.length) + 17) + 50);
  }
  let zmiana = false;
  async function zmienJezyk(url) {
    if (zmiana) return;
    zmiana = true;
    try {
      const r = await fetch(url, { credentials: "same-origin" });
      if (!r.ok) throw new Error(r.status);
      const doc = new DOMParser().parseFromString(await r.text(), "text/html");
      const pary = KONTENERY.map((sel) => [document.querySelector(sel), doc.querySelector(sel)]);
      if (pary.some(([a, b]) => !a || !b || sygnatura(a) !== sygnatura(b))) throw new Error("inna struktura");
      const wpis = otwarty, nowyWpis = wpis ? doc.getElementById(wpis.id) : null;
      if (wpis && !nowyWpis) throw new Error("brak wpisu");
      // adres zmieniamy PRZED podmianą atrybutów: względne ścieżki (logo, linki) Safari rozwiązuje
      // od razu względem bieżącego adresu – inaczej po powrocie na PL szukałby obrazków w /en/img/
      history.pushState({ jezyk: doc.documentElement.lang }, "", url);
      // teksty: zamiana z animacją; atrybuty (linki, opisy, dane wyszukiwarki) – od razu
      pary.forEach(([a, b]) => {
        const ta = [...a.querySelectorAll(TEKSTY)], tb = [...b.querySelectorAll(TEKSTY)];
        kopiujAtrybuty(a, b);
        ta.forEach((x, i) => { if (tb[i]) zamienTekst(x, tb[i].innerHTML); });
      });
      karty.forEach((k) => { delete k.dataset.litery; });
      // otwarty wpis: tytuł, data, wstęp i autor – falą; treść – przenikanie
      if (wpis) {
        ["data-tytul"].forEach((n) => wpis.setAttribute(n, nowyWpis.getAttribute(n)));
        wpis.querySelector(".wpis__zamknij").setAttribute("aria-label", nowyWpis.querySelector(".wpis__zamknij").getAttribute("aria-label"));
        [".wpis__data", ".wpis__tytul", ".wpis__lead", ".wpis__autor"].forEach((sel) => {
          const x = wpis.querySelector(sel), y = nowyWpis.querySelector(sel);
          if (sel === ".wpis__tytul") delete x.dataset.slowa;
          zamienTekst(x, y.innerHTML);
        });
        const tr = wpis.querySelector(".wpis__tresc"), ty = nowyWpis.querySelector(".wpis__tresc");
        const a = tr.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
        a.onfinish = () => {
          tr.innerHTML = ty.innerHTML;
          a.cancel();
          tr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
          setTimeout(aktualizujKontaktBloga, 60);
        };
      }
      // pozostałe, wcześniej pobrane wpisy są w starym języku – usuwamy je z pamięci
      document.querySelectorAll(".wpis").forEach((w) => { if (w !== wpis) w.remove(); });
      Object.keys(pobrane).forEach((k) => delete pobrane[k]);
      // dokument: język, tytuł, adres
      document.documentElement.lang = doc.documentElement.lang;
      document.body.className = doc.body.className;
      ["indeks", "tytulBloga", "sufiks"].forEach((k) => { if (doc.body.dataset[k] !== undefined) document.body.dataset[k] = doc.body.dataset[k]; });
      document.title = doc.title;
      tagAktywny = null; pole.value = ""; strona = 1;
      tagi.forEach((t) => t.setAttribute("aria-pressed", "false"));
      setTimeout(() => {
        pokazKarty();
        document.querySelectorAll(".rok").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
        zmiana = false;
      }, 1200);
    } catch (e) {
      try { sessionStorage.setItem("jezyk-przewiniecie", String(Math.round(window.scrollY))); } catch (e) {}
      location.href = url;                       // awaryjnie: zwykłe przejście (z zachowaniem miejsca na stronie)
    }
  }
  document.querySelectorAll(".blog-jezyki a, .kontakt__jezyk a").forEach((a) => a.addEventListener("click", (e) => {
    if (a.getAttribute("aria-current")) { e.preventDefault(); return; }
    e.preventDefault();
    zmienJezyk(a.href);
  }));

  /* dane kontaktowe po prawej (jak na stronie kancelarii) gasną przed stopką */
  const kontaktBlog = document.querySelector(".kontakt--blog"), gradientBlog = document.querySelector(".gradient-kontakt");
  const stopkaBlog = document.querySelector(".blog-stopka");
  function aktualizujKontaktListy() {
    if (!kontaktBlog || !stopkaBlog || telefon.matches) return;
    const vh = window.innerHeight, g = stopkaBlog.getBoundingClientRect().top;
    const dol = vh - parseFloat(getComputedStyle(kontaktBlog).bottom);   // dolna krawędź danych
    const k = Math.min(1, Math.max(0, (g - dol) / 200));   // gaśnie, zanim stopka wejdzie pod dane
    kontaktBlog.style.setProperty("--krycie-stopki", k.toFixed(3));
    if (gradientBlog) gradientBlog.style.setProperty("--krycie-stopki", k.toFixed(3));
  }
  window.addEventListener("scroll", () => requestAnimationFrame(aktualizujKontaktListy), { passive: true });
  window.addEventListener("resize", aktualizujKontaktListy);
  aktualizujKontaktListy();

  /* kliknięcie poza otwartym wpisem zamyka go */
  document.addEventListener("click", (e) => {
    if (!otwarty || zmiana) return;
    if (e.target.closest(".wpis, .karta, .naglowek, .blog-jezyki, .kontakt, .blog-kontakt, .zgody, .okno-rodo, a, button, input, label")) return;
    zamknij(true, true);
  });

  /* ---------- 4. Rok w stopce ---------- */
  document.querySelectorAll(".rok").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
})();
