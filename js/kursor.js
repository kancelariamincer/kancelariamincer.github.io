/* Kursor jak w iPadOS: czarny punkt (9 px) z delikatną białą poświatą.
   – nad przyciskami i linkami płynnie przygasa do 50%,
   – kliknięcie: w 0,3 s rośnie do 18 px i w kolejne 0,3 s wraca do 9 px,
   – w polach tekstowych zostaje zwykły kursor tekstowy (punkt się chowa).
   Tylko na urządzeniach z myszą / gładzikiem. */
(function () {
  if (!window.matchMedia || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const malyRuch = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const KLIKALNE = "a, button, [role='button'], label, summary, select, .kafel__przycisk, .karta__link, .zgody-otworz, .leaflet-marker-icon";
  const POLA = "input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']), textarea, [contenteditable='true']";
  const KLUCZ = "kursor-pozycja";

  const zew = document.createElement("div"), wew = document.createElement("div");
  zew.className = "kursor-punkt-el";
  zew.setAttribute("aria-hidden", "true");
  Object.assign(zew.style, { position: "fixed", left: "0", top: "0", width: "0", height: "0", zIndex: "2147483647",
    pointerEvents: "none", opacity: "0", transition: "opacity .2s ease", willChange: "transform" });
  Object.assign(wew.style, { position: "absolute", left: "-9px", top: "-9px", width: "18px", height: "18px", borderRadius: "50%",
    background: "rgba(0, 0, 0, 0.85)", boxShadow: "0 0 5px 2px rgba(255, 255, 255, 0.45)",
    transform: "scale(0.5)", transition: "opacity .3s ease" });
  zew.appendChild(wew);

  let x = -100, y = -100, zaplanowane = false;
  const ustaw = () => { zaplanowane = false; zew.style.transform = "translate3d(" + x + "px," + y + "px,0)"; };
  const przesun = (nx, ny) => { x = nx; y = ny; if (!zaplanowane) { zaplanowane = true; requestAnimationFrame(ustaw); } };

  // punkt w "górnej warstwie" przeglądarki (popover) – dzięki temu jest nad okienkami <dialog>
  // (np. wybór aplikacji map); po otwarciu okienka wynosimy go ponownie na sam wierzch
  const wierzch = typeof zew.showPopover === "function";
  if (wierzch) {
    zew.setAttribute("popover", "manual");
    Object.assign(zew.style, { inset: "0 auto auto 0", margin: "0", padding: "0", border: "0", background: "transparent", overflow: "visible" });
  }
  const naWierzch = () => {
    if (!wierzch) return;
    try { if (zew.matches(":popover-open")) zew.hidePopover(); zew.showPopover(); } catch (e) {}
  };
  function start() {
    document.body.appendChild(zew);
    naWierzch();
    new MutationObserver((zm) => { if (zm.some((m) => m.target.tagName === "DIALOG" && m.target.open)) naWierzch(); })
      .observe(document.body, { attributes: true, attributeFilter: ["open"], subtree: true });
    document.documentElement.classList.add("kursor-punkt");
    // po przejściu na inną stronę punkt od razu stoi tam, gdzie był (bez czekania na ruch myszy)
    try {
      const p = JSON.parse(sessionStorage.getItem(KLUCZ) || "null");
      if (p) { przesun(p.x, p.y); zew.style.opacity = "1"; }
    } catch (e) {}
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);

  document.addEventListener("pointermove", (e) => {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    przesun(e.clientX, e.clientY);
    const pole = e.target.closest && e.target.closest(POLA);
    zew.style.opacity = pole ? "0" : "1";
    wew.style.opacity = !pole && e.target.closest && e.target.closest(KLIKALNE) ? "0.5" : "1";
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => { zew.style.opacity = "0"; });
  document.addEventListener("pointerdown", (e) => {
    if (malyRuch || (e.pointerType && e.pointerType !== "mouse")) return;
    wew.animate([
      { transform: "scale(0.5)", easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      { transform: "scale(1)", offset: 0.5, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      { transform: "scale(0.5)" }
    ], { duration: 600 });
  });
  window.addEventListener("pagehide", () => {
    try { sessionStorage.setItem(KLUCZ, JSON.stringify({ x, y })); } catch (e) {}
  });
})();
