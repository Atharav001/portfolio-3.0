// Theme bootstrap shared by the home page and the static case-study pages.
// Loaded as a blocking <script src> in <head> so the right theme is applied
// before first paint. Kept external (not inline) so the Content-Security-Policy
// can allow scripts from 'self' only.
(function () {
  var root = document.documentElement;
  var theme = 'dark';
  try {
    var stored = localStorage.getItem('theme');
    var prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    theme = stored || (prefersLight ? 'light' : 'dark');
  } catch (e) {
    theme = 'dark';
  }
  root.classList.toggle('light-theme', theme === 'light');
  root.dataset.theme = theme;

  // Home page: decide before first paint whether the loading screen plays.
  // It plays on a fresh visit or a reload, not when coming back from one of
  // the site's own pages, and never with reduced motion.
  if (location.pathname === '/' || location.pathname === '/index.html') {
    var play = false;
    try {
      var nav = performance.getEntriesByType('navigation')[0];
      var type = nav ? nav.type : 'navigate';
      var fromSite = document.referrer && new URL(document.referrer).origin === location.origin;
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      play = !calm && (!location.hash || location.hash === '#home') && (type === 'reload' || (type === 'navigate' && !fromSite));
    } catch (e) { /* no loading screen */ }
    root.classList.add('js');
    if (play) root.classList.add('is-loading');
    // If the app never starts, uncover the plain HTML version of the page.
    setTimeout(function () {
      if (!root.dataset.app) root.classList.remove('is-loading', 'js');
    }, 3500);
  }

  function syncThemeColor() {
    var meta = document.getElementById('theme-color-meta');
    if (meta) meta.content = root.classList.contains('light-theme') ? '#efeae0' : '#0d0e12';
  }

  document.addEventListener('DOMContentLoaded', function () {
    syncThemeColor();
    // Case-study pages: wire the static theme toggle button (the React app
    // has its own toggle and doesn't render .case-theme).
    var toggle = document.querySelector('.case-theme');
    if (!toggle) return;
    toggle.addEventListener('click', function () {
      var next = !root.classList.contains('light-theme');
      root.classList.toggle('light-theme', next);
      root.dataset.theme = next ? 'light' : 'dark';
      try { localStorage.setItem('theme', next ? 'light' : 'dark'); } catch (e) { /* storage blocked */ }
      syncThemeColor();
    });
  });
})();
