// Copyright 2026 Leon Xia. MIT License.

// Queue the resolved page titles while the hero loads. Only the production
// site should contribute traffic to this GA4 property.
(function () {
  if (window.location.origin !== 'https://dogitect.com') {
    return;
  }

  const measurementId = 'G-HKT16G8BH1';
  window.dataLayer = window.dataLayer || [];

  function gtag() {
    window.dataLayer.push(arguments);
  }

  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', measurementId, {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  function loadLibrary() {
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
  }

  if (document.readyState === 'complete') {
    loadLibrary();
  } else {
    window.addEventListener('load', loadLibrary, { once: true });
  }
})();
