/* LOFT tracking: the ONE place the Meta Pixel and Google Analytics are installed.
   This file is generated into public/tracking.js by scripts/prebuild.mjs. The IDs come from the environment variables
   META_PIXEL_ID and GA_MEASUREMENT_ID (set them in Vercel). Do not paste pixel or gtag snippets anywhere else.
   Every page calls window.loftTrack(name, data); this file turns that into the right Meta and Google events. */
(function (w, d) {
  if (w.__loftTracking) return;               // never install twice
  w.__loftTracking = true;
  var C = /*__CONFIG__*/{};
  var PID = 'loft-joggers', NAME = 'LOFT Joggers', CUR = 'NGN';
  var onOrder = /^\/order\//.test(location.pathname);

  var track = function () {};                 // safe no-op when tracking is off (tests, previews, localhost, ad blockers)
  track.ids = function () { return {}; };
  w.loftTrack = track;

  // Only the real site reports. Tests and previews must not pollute ad data.
  if (!C.hosts || C.hosts.indexOf(location.hostname) === -1) return;
  var metaOn = !!C.meta, gaOn = !!C.ga;
  if (!metaOn && !gaOn) return;

  /* ── Facebook click id, so a Facebook/Instagram ad click can be matched to the sale ── */
  function cookie(n) { var m = d.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  function clickId() {
    try {
      var ad = new URLSearchParams(location.search).get('ad_id');
      if (ad && /^\d{6,25}$/.test(ad)) localStorage.setItem('loft_adid', JSON.stringify({ id: ad, t: Date.now() }));
      var q = new URLSearchParams(location.search).get('fbclid');
      if (q && /^[\w-]{10,300}$/.test(q)) localStorage.setItem('loft_fbclid', JSON.stringify({ id: q, t: Date.now() }));
      var s = JSON.parse(localStorage.getItem('loft_fbclid') || 'null');
      return s && Date.now() - s.t < 7 * 864e5 ? s : null;
    } catch (e) { return null; }
  }
  clickId();
  track.ids = function () {
    var fbp = cookie('_fbp'), fbc = cookie('_fbc'), c = clickId();
    if (!fbc && c) fbc = 'fb.1.' + c.t + '.' + c.id;
    var out = { fbp: fbp, fbc: fbc };
    try { var a = JSON.parse(localStorage.getItem('loft_adid') || 'null'); if (a && Date.now() - a.t < 7 * 864e5) { out.ad = a.id; out.at = Math.floor(a.t / 1000); } } catch (e) {}
    return out;
  };

  /* ── Meta Pixel (installed once) ── */
  var metaReady = !metaOn, waiters = [];
  function metaLoaded() { metaReady = true; var f; while ((f = waiters.shift())) f(); }
  function whenMeta(fn) { metaReady ? fn() : waiters.push(fn); }
  if (metaOn) {
    // Meta's own base code, exactly as Facebook gives it (the ID is the only thing we fill in, from META_PIXEL_ID).
    !function(f,b,e,v,n,t,s)
    {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
    n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
    n.queue=[];t=b.createElement(e);t.async=!0;
    t.src=v;s=b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t,s)}(w, d,'script',
    'https://connect.facebook.net/en_US/fbevents.js');
    // Our own addition: learn when Meta's script has loaded (used to hide the payment reference while it reads the page address).
    var fbs = d.querySelector('script[src^="https://connect.facebook.net/en_US/fbevents.js"]');
    if (fbs) { fbs.addEventListener('load', metaLoaded); fbs.addEventListener('error', metaLoaded); } else metaLoaded();
    w.fbq('init', C.meta);
    if (!onOrder) w.fbq('track', 'PageView');   // order pages carry the payment reference in the address, so no automatic page view there
  }

  /* ── Google Analytics 4 (installed once) ── */
  if (gaOn) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date());
    w.gtag('config', C.ga, onOrder ? { send_page_view: false } : {});
    var g = d.createElement('script');
    g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(C.ga);
    d.head.appendChild(g);
  }

  function meta(ev, p, id) { if (!metaOn) return; try { id ? w.fbq('track', ev, p || {}, { eventID: id }) : w.fbq('track', ev, p || {}); } catch (e) {} }
  function ga(ev, p) { if (!gaOn) return; try { w.gtag('event', ev, p || {}); } catch (e) {} }
  var item = function (q, total) { q = q || 1; return { item_id: PID, item_name: NAME, price: Math.round((total || 0) / q), quantity: q }; };
  var cart = function (o) { return { content_ids: [PID], content_type: 'product', contents: [{ id: PID, quantity: o.qty || 1 }], num_items: o.qty || 1, value: o.value || 0, currency: CUR }; };

  var E = {
    // Someone looked at the joggers
    view_content: function (o) {
      meta('ViewContent', { content_name: NAME, content_ids: [PID], content_type: 'product', value: o.value, currency: CUR });
      ga('view_item', { currency: CUR, value: o.value, items: [item(1, o.value)] });
    },
    add_to_cart: function (o) {
      meta('AddToCart', Object.assign({ content_name: NAME }, cart(o)));
      ga('add_to_cart', { currency: CUR, value: o.value, items: [item(o.qty, o.value)] });
    },
    begin_checkout: function (o) {
      meta('InitiateCheckout', cart(o));
      ga('begin_checkout', { currency: CUR, value: o.value, items: [item(o.qty, o.value)] });
    },
    // They tapped "Pay securely by card"
    add_payment_info: function (o) {
      meta('AddPaymentInfo', cart(o));
      ga('add_payment_info', { currency: CUR, value: o.value, payment_type: 'card', items: [item(o.qty, o.value)] });
    },
    // They placed an order through WhatsApp (counted as a lead, with its value)
    whatsapp_order: function (o) {
      meta('Lead', { content_name: NAME, value: o.value, currency: CUR });
      ga('generate_lead', { currency: CUR, value: o.value });
    },
    // They opened a WhatsApp chat to ask a question
    whatsapp_chat: function () {
      meta('Contact');
      ga('contact', { method: 'whatsapp' });
    },
    // Payment confirmed by Paystack. Sent once per order. The order number is the event id, which is what lets Meta
    // match this browser event with the server-side one (so a sale is never counted twice) and lets Google skip duplicates.
    purchase: function (o) {
      var orig = location.pathname + location.search + location.hash, done = false;
      function restore() { if (done) return; done = true; try { history.replaceState(null, '', orig); } catch (e) {} }
      // The address contains the payment reference: hide it while Meta reads the page address, then put it back.
      try { history.replaceState(null, '', location.pathname); } catch (e) {}
      meta('Purchase', Object.assign({ content_name: NAME }, cart(o)), o.orderId);
      ga('purchase', { transaction_id: o.orderId, currency: CUR, value: o.value, items: [item(o.qty, o.value)], page_location: location.origin + location.pathname });
      whenMeta(function () { setTimeout(restore, 1500); });
      setTimeout(restore, 8000);
    },
  };

  w.loftTrack = Object.assign(function (name, o) { try { if (E[name]) E[name](o || {}); } catch (e) {} }, { ids: track.ids });
})(window, document);
