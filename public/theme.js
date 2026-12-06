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

  function syncThemeColor() {
    var meta = document.getElementById('theme-color-meta');
    if (meta) meta.content = root.classList.contains('light-theme') ? '#ffffff' : '#050508';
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
