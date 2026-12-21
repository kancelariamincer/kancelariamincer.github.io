/* Włącza animacje wejścia (jeśli użytkownik nie wyłączył animacji w systemie).
   Bez animacji tylko wtedy, gdy ktoś przechodzi na drugą wersję językową tej samej strony
   (zapasowa ścieżka przełącznika PL / ENG). Bez JavaScriptu cała treść jest od razu widoczna. */
(function () {
  var malyRuch = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var zmianaJezyka = false;
  try {
    var r = document.referrer ? new URL(document.referrer) : null;
    var bezJezyka = function (p) { return p.replace(/^\/en\//, "/").replace(/index\.html$/, ""); };
    zmianaJezyka = !!r && r.origin === location.origin && r.pathname !== location.pathname &&
      bezJezyka(r.pathname) === bezJezyka(location.pathname);
  } catch (e) {}
  // przejście z bloga na stronę kancelarii: strona wjeżdża z prawej gotowa (bez animacji wejścia)
  var zBloga = false;
  try { var rr = document.referrer ? new URL(document.referrer) : null;
        zBloga = !!rr && rr.origin === location.origin && (/\/blog\//.test(rr.pathname) !== /\/blog\//.test(location.pathname))
                 && !/polityka|privacy/.test(rr.pathname); } catch (e) {}
  // każda strona (kancelaria, blog) animuje wejście tylko przy pierwszym wczytaniu w danej sesji
  var klucz = "widziano:" + location.pathname.replace(/[^/]*\.html$/, "").replace(/^\/en\//, "/");
  var widziana = false;
  try { widziana = sessionStorage.getItem(klucz) === "1"; sessionStorage.setItem(klucz, "1"); } catch (e) {}
  // przejście ze strony usługi (treść wjeżdża od dołu, gotowa – bez animacji wejścia)
  var uslugaRe = /^\/(en\/)?(mediacje-i-ugody|prawo-spadkowe|odszkodowania|obsluga-przedsiebiorcow|prawo-karne|prawo-rodzinne|prawo-pracy|prawo-rzeczowe|odzyskiwanie-dlugow|mediation|inheritance-law|personal-injury|business-law|criminal-law|family-law|employment-law|property-law|debt-recovery)\/?$/;
  var zUslugi = false;
  try { var od0 = (window.navigation && navigation.activation && navigation.activation.from) ? navigation.activation.from.url : document.referrer;
        var u0 = od0 ? new URL(od0) : null; zUslugi = !!u0 && u0.origin === location.origin && uslugaRe.test(u0.pathname); } catch (e) {}
  if (!malyRuch && !zmianaJezyka && !zBloga && !zUslugi && !widziana) document.documentElement.classList.add("anim");
  // telefon: po przejściu z bloga animujemy przyciski menu
  // telefon: przyciski menu wchodzą przy każdym wczytaniu strony kancelarii i bloga (także gdy reszta strony już się nie animuje)
  if (!malyRuch && !zmianaJezyka && window.matchMedia("(max-width: 1099px)").matches && !document.documentElement.classList.contains("anim"))
    document.documentElement.classList.add("anim-menu");

  // przejścia między stronami (View Transitions): tylko blog → kancelaria = przesunięcie w lewo
  // szerokość paska przewijania – zdjęcia stron w przejściu są o nią węższe, bez tej poprawki
  // między wyjeżdżającą a wjeżdżającą stroną widać wąski pasek tła

  // Pasek menu → zwykły nagłówek w miejscu (jak na stronach usług): tło i cień gasną (widać tło strony),
  // menu dojeżdża na swoje miejsce, małe znaki maleją ku dużym logotypom, a te wchodzą tuż przed końcem.
  // Używane po przejściu ze strony usługi – zamiast odjazdu paska i ponownego wejścia nagłówka.
  window.zjMorfPaska = function (naglowek) {
    var R = function (el) { return el.getBoundingClientRect(); };
    var widac = !naglowek.classList.contains("naglowek--ukryty");
    var menu = naglowek.querySelector(".menu");
    var srodek = function () { var r = R(menu.querySelector("a")); return [r.left + r.width / 2, r.top + r.height / 2]; };
    var menuA = srodek();
    var male = widac ? Array.prototype.slice.call(naglowek.querySelectorAll(".logo-kancelarii__sygnet, .logo-adwokatura__sygnet"))
      .map(function (el) { return { el: el, r: R(el) }; }).filter(function (m) { return m.r.width > 0; }) : [];
    var tlo = null;
    if (widac) {
      tlo = document.createElement("div");
      tlo.className = "zj-tlo-paska"; tlo.setAttribute("aria-hidden", "true");
      tlo.style.height = naglowek.offsetHeight + "px";
      document.body.appendChild(tlo);
    }
    var kopie = male.map(function (m) {
      var k = m.el.cloneNode(true);
      k.className = "zj-sygnet"; k.setAttribute("aria-hidden", "true");
      k.style.left = m.r.left + "px"; k.style.top = m.r.top + "px"; k.style.width = m.r.width + "px"; k.style.height = m.r.height + "px";
      document.body.appendChild(k);
      return { k: k, m: m };
    });
    naglowek.classList.add("bez-przejscia");
    naglowek.classList.remove("naglowek--pasek", "naglowek--ukryty", "naglowek--odjazd", "naglowek--wejscie");
    void naglowek.offsetWidth;
    naglowek.classList.remove("bez-przejscia");
    if (!widac || typeof menu.animate !== "function") return;
    var menuB = srodek();
    var bazaM = getComputedStyle(menu).transform, bm = bazaM === "none" ? "" : " " + bazaM;
    menu.animate([{ transform: "translate(" + (menuA[0] - menuB[0]) + "px, " + (menuA[1] - menuB[1]) + "px)" + bm }, { transform: bm.trim() || "none" }],
      { duration: 600, easing: "cubic-bezier(.33, 0, .2, 1)" });
    kopie.forEach(function (o) {
      var duzy = o.m.el.parentElement.querySelector('[class$="__pelne"]');
      var rb = duzy ? R(duzy) : o.m.r;
      var dx = rb.left + rb.width / 2 - (o.m.r.left + o.m.r.width / 2), dy = rb.top - (o.m.r.top + o.m.r.height / 2);
      var usun = function () { o.k.remove(); };
      o.k.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + dx + "px, " + dy + "px) scale(0)", opacity: 0 }],
        { duration: 500, easing: "cubic-bezier(.4, 0, .8, .6)", fill: "forwards" }).finished.then(usun, usun);
    });
    Array.prototype.forEach.call(naglowek.querySelectorAll(".logo-kancelarii__pelne, .logo-adwokatura__pelne"), function (el) {
      var bz = getComputedStyle(el).transform, b = bz === "none" ? "" : bz + " ", op = getComputedStyle(el).opacity;
      el.animate([{ transform: b + "scale(.6)", opacity: 0 }, { transform: b.trim() || "none", opacity: op }],
        { duration: 600, delay: 380, easing: "cubic-bezier(0, 0, .2, 1)", fill: "backwards" });
    });
    var usunT = function () { tlo.remove(); };
    tlo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, easing: "ease", fill: "forwards" }).finished.then(usunT, usunT);
  };

  var ustawPasek = function () {
    try { document.documentElement.style.setProperty("--sb", Math.max(0, window.innerWidth - document.documentElement.clientWidth) + "px"); } catch (x) {}
  };
  document.addEventListener("DOMContentLoaded", ustawPasek);
  window.addEventListener("pagereveal", function (e) {
    ustawPasek();
    if (!e.viewTransition) return;
    ["ready", "finished", "updateCallbackDone"].forEach(function (k) { var o = e.viewTransition[k]; if (o && o.catch) o.catch(function () {}); });
    var od = "";
    try { od = navigation.activation && navigation.activation.from ? new URL(navigation.activation.from.url).pathname : ""; } catch (x) {}
    if (!od) { try { var rf = document.referrer ? new URL(document.referrer) : null; if (rf && rf.origin === location.origin) od = rf.pathname; } catch (x) {} }
    var naBlogu = /\/blog\//.test(location.pathname), zBlogu = /\/blog\//.test(od);
    if (uslugaRe.test(od)) {
      // strona usługi → kancelaria / blog: treść wjeżdża od dołu pod pasek menu; pasek stoi w miejscu
      // (nowa strona startuje z nagłówkiem w postaci paska, a po przejściu sama decyduje o jego postaci)
      e.viewTransition.types.add("z-uslugi");
      var h = document.querySelector(".naglowek"), html = document.documentElement;
      if (h) {
        h.classList.add("bez-przejscia", "naglowek--pasek");
        void h.offsetWidth;
        h.classList.remove("bez-przejscia");
        html.classList.add("vt-z-uslugi");
        var koniec = function () {
          html.classList.remove("vt-z-uslugi");
          html.classList.add("z-uslugi-morf");          // na górze strony: pasek zmienia się w nagłówek w miejscu
          window.dispatchEvent(new Event("scroll"));
          setTimeout(function () { html.classList.remove("z-uslugi-morf"); }, 400);
        };
        e.viewTransition.finished.then(koniec, koniec);
      }
    }
    else if (zBlogu && !naBlogu) e.viewTransition.types.add("z-bloga");          // blog → kancelaria: w lewo
    else if (od && !zBlogu && naBlogu) e.viewTransition.types.add("do-bloga"); // kancelaria → blog: w prawo
    else e.viewTransition.skipTransition();
  });
})();
