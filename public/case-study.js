// Motion layer for the static case-study pages (no dependencies).
// Everything here is progressive: without JavaScript, or with
// prefers-reduced-motion, the page is fully visible and static.
(function () {
  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Reading progress bar -------------------------------------------------
  var bar = document.createElement('div');
  bar.className = 'case-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  var ticking = false;
  function updateProgress() {
    ticking = false;
    updateCurrent();
    var max = doc.scrollHeight - window.innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(updateProgress); }
  }, { passive: true });
  updateProgress();

  // ---- Current section in the page nav --------------------------------------
  // Reading line: the current section is the last one whose top has passed
  // 35% of the viewport (same rule as the home page navbar).
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav-sections a'));
  var sections = navLinks
    .map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); })
    .filter(Boolean);
  function updateCurrent() {
    if (!sections || !navLinks) return; // first progress update runs before these exist
    var line = window.innerHeight * 0.35;
    var current = null;
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= line) current = s.id; });
    navLinks.forEach(function (a) {
      var on = current !== null && a.getAttribute('href') === '#' + current;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    });
  }
  updateCurrent();

  // ---- Click-to-zoom figures --------------------------------------------------
  var zoom = null;
  var lastFocus = null;
  function closeZoom() {
    if (!zoom) return;
    zoom.remove();
    zoom = null;
    document.removeEventListener('keydown', onZoomKey);
    if (lastFocus) lastFocus.focus();
  }
  function onZoomKey(e) { if (e.key === 'Escape') closeZoom(); }
  function openZoom(img) {
    lastFocus = document.activeElement;
    zoom = document.createElement('div');
    zoom.className = 'case-zoom';
    zoom.setAttribute('role', 'dialog');
    zoom.setAttribute('aria-modal', 'true');
    zoom.setAttribute('aria-label', img.alt || 'Image');
    var big = document.createElement('img');
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'case-zoom-close';
    close.setAttribute('aria-label', 'Close image');
    close.textContent = '×';
    zoom.appendChild(big);
    zoom.appendChild(close);
    zoom.addEventListener('click', closeZoom);
    document.body.appendChild(zoom);
    document.addEventListener('keydown', onZoomKey);
    close.focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll('.case-visual img'), function (img) {
    img.classList.add('is-zoomable');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'Enlarge image: ' + (img.alt || 'project visual'));
    img.addEventListener('click', function () { openZoom(img); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openZoom(img); }
    });
  });

  if (reduce || !('IntersectionObserver' in window)) return;

  // ---- Title: words rise out of a mask ---------------------------------------
  var h1 = document.querySelector('.case-hero h1');
  if (h1) {
    var text = h1.textContent;
    h1.setAttribute('aria-label', text);
    h1.textContent = '';
    text.split(/(\s+)/).forEach(function (part, i) {
      if (/^\s+$/.test(part)) { h1.appendChild(document.createTextNode(' ')); return; }
      var mask = document.createElement('span');
      mask.className = 'cs-word';
      mask.setAttribute('aria-hidden', 'true');
      var inner = document.createElement('span');
      inner.className = 'cs-word-inner';
      inner.style.transitionDelay = (i * 0.04) + 's';
      inner.textContent = part;
      mask.appendChild(inner);
      h1.appendChild(mask);
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { h1.classList.add('is-in'); }); });
  }

  // ---- Reveal blocks as they enter --------------------------------------------
  doc.classList.add('cs-motion');
  var selectors = [
    '.case-kicker', '.hero-intro', '.hero-outcome', '.hero-facts', '.hero-actions',
    '.case-visual', '.chapter-head', '.problem-stage', '.problem-point',
    '.decision-grid > div', '.decision-note', '.step', '.build-detail',
    '.flow-item', '.metric', '.impact-note', '.next-work a'
  ];
  var targets = Array.prototype.slice.call(document.querySelectorAll(selectors.join(',')));
  var reveal = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      reveal.unobserve(entry.target);
      var metric = entry.target.matches('.metric') && entry.target.querySelector('strong');
      if (metric) countUp(metric);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

  // Safety net: blocks in the last strip of the page can't always cross the
  // observer's threshold, so reveal anything left once the bottom is reached.
  window.addEventListener('scroll', function () {
    if (window.innerHeight + window.scrollY < doc.scrollHeight - 4) return;
    Array.prototype.forEach.call(document.querySelectorAll('.cs-reveal:not(.is-in)'), function (el) {
      el.classList.add('is-in');
      var metric = el.matches('.metric') && el.querySelector('strong');
      if (metric) countUp(metric);
    });
  }, { passive: true });
  targets.forEach(function (el) {
    el.classList.add('cs-reveal');
    // stagger siblings in grids
    var parent = el.parentElement;
    var index = parent ? Array.prototype.indexOf.call(parent.children, el) : 0;
    el.style.setProperty('--cs-delay', Math.min(index, 5) * 0.07 + 's');
    reveal.observe(el);
  });

  // ---- Metric count-up ----------------------------------------------------------
  // Counts the leading number of a metric ("65%", "30/30", "2.204 mm") from 0.
  function countUp(el) {
    var original = el.textContent;
    var m = /^(\d[\d,]*(?:\.\d+)?)(.*)$/.exec(original.trim());
    if (!m) return;
    var grouped = m[1].indexOf(',') !== -1;
    m[1] = m[1].replace(/,/g, '');
    var target = parseFloat(m[1]);
    var decimals = (m[1].split('.')[1] || '').length;
    var suffix = m[2];
    var start = null;
    var duration = 1200;
    el.setAttribute('aria-label', original);
    function step(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var n = target * eased;
      el.textContent = (grouped ? Math.round(n).toLocaleString('en-US') : n.toFixed(decimals)) + suffix;
      if (p < 1) requestAnimationFrame(step); else el.textContent = original;
    }
    requestAnimationFrame(step);
  }
})();
