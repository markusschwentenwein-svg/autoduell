/* Einwilligung und Google-Tag (Google Tag Manager GTM-TCDHCB59)
   Wird auf jeder Seite im <head> geladen. Der Google-Tag lädt NUR, wenn im
   Cookie-Banner „Marketing“ erlaubt wurde (§ 165 Abs. 3 TKG 2021, Art. 6
   Abs. 1 lit. a DSGVO). Vorher wird Google Consent Mode v2 auf „abgelehnt“
   gesetzt, nach der Zustimmung auf „erlaubt“.
   Die Auswahl liegt im notwendigen Cookie „consent“ (12 Monate) und gilt so
   auch auf den Ratgeberseiten, die keinen eigenen Banner haben. */
(function(){
  var GTM_ID = 'GTM-TCDHCB59';
  var BANNER_VERSION = 2;            // erhöhen, wenn sich der Banner-Inhalt ändert → neue Abfrage
  var DAUER = 365 * 24 * 3600;       // 12 Monate in Sekunden

  window.dataLayer = window.dataLayer || [];
  function gtag(){ dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied',
    ad_personalization: 'denied', analytics_storage: 'denied',
    wait_for_update: 500
  });

  var geladen = false;
  function ladeGoogleTag(){
    if(geladen) return;
    geladen = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
  }

  function anwenden(c){
    if(!c) return;
    var m = c.mark ? 'granted' : 'denied';
    gtag('consent', 'update', {
      ad_storage: m, ad_user_data: m, ad_personalization: m, analytics_storage: m
    });
    if(c.mark) ladeGoogleTag();
    else googleCookiesLoeschen();
  }

  /* Bei Widerruf: Erstanbieter-Cookies von Google Ads/Analytics entfernen */
  function googleCookiesLoeschen(){
    var domains = ['', location.hostname, '.' + location.hostname.replace(/^www\./, '')];
    document.cookie.split(';').forEach(function(teil){
      var name = teil.split('=')[0].trim();
      if(!/^(_gcl_|_ga|_gid|_gat)/.test(name)) return;
      domains.forEach(function(d){
        document.cookie = name + '=; Max-Age=0; Path=/' + (d ? '; Domain=' + d : '');
      });
    });
  }

  function lesen(){
    try {
      var t = document.cookie.match(/(?:^|;\s*)consent=([^;]*)/);
      if(!t) return null;
      var c = JSON.parse(decodeURIComponent(t[1]));
      if(!c || c.v !== BANNER_VERSION) return null;
      return {stat: !!c.stat, mark: !!c.mark};
    } catch(e){ return null; }
  }

  function speichern(c){
    var wert = encodeURIComponent(JSON.stringify({
      stat: !!c.stat, mark: !!c.mark, v: BANNER_VERSION, ts: new Date().toISOString()
    }));
    document.cookie = 'consent=' + wert + '; Max-Age=' + DAUER + '; Path=/; SameSite=Lax'
      + (location.protocol === 'https:' ? '; Secure' : '');
  }

  /* Schnittstelle für den Banner auf der Startseite */
  window.einwilligungLesen = lesen;
  window.einwilligungSetzen = function(c){ speichern(c); anwenden(c); };

  anwenden(lesen());
})();
