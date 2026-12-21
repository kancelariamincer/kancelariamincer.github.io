/* wersja 167 */
/* Przejścia między stronami (View Transitions) – skrypt w <head>, żeby zdążył przed pierwszym
   wyświetleniem nowej strony:
   – strona usługi: wejście z okienka na stronie głównej („Pokaż więcej”) – okienko rozlewa się na
     całą stronę, zdjęcie przesuwa się na swoje miejsce, a tekst pojawia się od góry do dołu;
     każde inne wejście – bez animacji;
   – polityka prywatności: wejście ze strony usługi – treść wjeżdża od dołu (jak na stronie głównej). */
"use strict";
(function () {
  var uslugaRe = /^\/(en\/)?(mediacje-i-ugody|prawo-spadkowe|odszkodowania|obsluga-przedsiebiorcow|prawo-karne|prawo-rodzinne|prawo-pracy|prawo-rzeczowe|odzyskiwanie-dlugow|mediation|inheritance-law|personal-injury|business-law|criminal-law|family-law|employment-law|property-law|debt-recovery)\/?$/;
  var html = document.documentElement;
  window.addEventListener("pagereveal", function (e) {
    var vt = e.viewTransition;
    var zPopupu = false;
    try { zPopupu = sessionStorage.getItem("z-popupu") === location.pathname; sessionStorage.removeItem("z-popupu"); } catch (x) {}
    if (!vt) return;
    ["ready", "finished", "updateCallbackDone"].forEach(function (k) { var o = vt[k]; if (o && o.catch) o.catch(function () {}); });
    if (uslugaRe.test(location.pathname)) {
      if (!zPopupu) { vt.skipTransition(); return; }
      vt.types.add("z-popupu");
      html.classList.add("wejscie-z-popupu");
      var zdj = document.querySelector(".usluga__zdjecie");
      if (zdj) zdj.style.viewTransitionName = "vt-zdjecie";
      var koniec = function () {
        if (zdj) zdj.style.viewTransitionName = "";
        setTimeout(function () { html.classList.remove("wejscie-z-popupu"); }, 1500);
      };
      vt.finished.then(koniec, koniec);
      return;
    }
    var od = "";
    try { od = navigation.activation && navigation.activation.from ? new URL(navigation.activation.from.url).pathname : ""; } catch (x) {}
    if (!od) { try { var rf = document.referrer ? new URL(document.referrer) : null; if (rf && rf.origin === location.origin) od = rf.pathname; } catch (x) {} }
    if (uslugaRe.test(od)) vt.types.add("z-uslugi");
  });
})();
