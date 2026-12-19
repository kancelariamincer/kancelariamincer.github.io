/* Przekierowania ze starych adresów strony na Wix z polskimi znakami.
   Główna obsługa: foldery o tych samych nazwach (/post/…/, /obsługa-przedsiębiorców/) z natychmiastowym przekierowaniem.
   Ten skrypt na stronie 404 zostaje jako zapas (np. dla nietypowo zakodowanych adresów). */
(function () {
  var mapa = {
    "/obsługa-przedsiębiorców": "/obsluga-przedsiebiorcow/",
    "/kopia-obsługa-przedsiębiorców": "/obsluga-przedsiebiorcow/",
    "/post/zachowek-kiedy-przysługuje-i-jak-skutecznie-go-dochodzić": "/blog/zachowek-kiedy-przysluguje.html",
    "/post/jak-napisać-testament-w-polsce-rodzaje-testamentów-i-ich-znaczenie": "/blog/jak-napisac-testament.html",
    "/post/rozdzielność-majątkowa-możliwości-procedury-i-wymogi-prawne": "/blog/rozdzielnosc-majatkowa.html",
    "/post/zasiedzenie-nieruchomości-czas-koszty-i-praktyczne-przykłady": "/blog/zasiedzenie-nieruchomosci.html",
    "/post/podział-nieruchomości-po-spadku-lub-rozwodzie-jaką-drogę-wybrać-kompleksowy-przewodnik": "/blog/podzial-nieruchomosci-po-spadku-lub-rozwodzie.html",
    "/post/nabycie-spadku-po-zmarłym-członku-rodziny-terminy-procedura-i-skutki-prawne": "/blog/nabycie-spadku.html",
    "/post/testament-w-polskim-prawie-rodzaje-warunki-ważności-i-możliwość-podważenia": "/blog/testament-w-polskim-prawie.html",
    "/post/sprawy-spadkowe-dlaczego-warto-zająć-się-nimi-na-bieżąco": "/blog/sprawy-spadkowe-na-biezaco.html",
    "/post/możliwości-sądowego-uregulowania-kontaktów-z-dzieckiem-oraz-ustalenia-opieki-naprzemiennej": "/blog/kontakty-z-dzieckiem.html",
    "/post/obowiązek-alimentacyjny-w-polskim-prawie-kto-i-na-jakich-zasadach-może-domagać-się-alimentów": "/blog/obowiazek-alimentacyjny.html",
    "/blog": "/blog/"
  };
  var sciezka;
  try { sciezka = decodeURIComponent(location.pathname).normalize("NFC").replace(/\/+$/, ""); } catch (e) { return; }
  var cel = mapa[sciezka] || (/^\/post\//.test(sciezka) ? "/blog/" : null);
  if (cel) location.replace(cel);
})();
