/* Strona z podglądem (podglad.adwokat-mincer.com): blokada indeksowania i widoczny znacznik „PODGLĄD”.
   Na stronie publicznej (www.adwokat-mincer.com) ten plik nic nie robi. */
(function () {
  if (!/^podglad\./.test(location.hostname)) return;
  var m = document.createElement("meta");
  m.name = "robots"; m.content = "noindex, nofollow";
  document.head.appendChild(m);
  document.addEventListener("DOMContentLoaded", function () {
    var z = document.createElement("div");
    z.textContent = "PODGLĄD";
    z.setAttribute("aria-hidden", "true");
    var s = z.style;
    s.position = "fixed"; s.left = "12px"; s.bottom = "12px"; s.zIndex = "2147483647";
    s.background = "#c0392b"; s.color = "#fff"; s.font = "600 12px/1 system-ui, sans-serif";
    s.letterSpacing = ".08em"; s.padding = "7px 10px"; s.borderRadius = "6px";
    s.pointerEvents = "none"; s.opacity = ".9";
    document.body.appendChild(z);
  });
})();
