// Full-screen photo viewer for links marked data-lb="group". Works without JS (links open the image).
(function () {
  'use strict';
  var he = document.documentElement.lang === 'he';
  var L = he ? { close: 'סגירה', prev: 'הקודמת', next: 'הבאה', of: 'מתוך', dlg: 'צפייה בתמונות' }
             : { close: 'Close', prev: 'Previous', next: 'Next', of: 'of', dlg: 'Photo viewer' };
  // Supplier-media pages (hotels, lodges) whose gallery images are plain <img>: wrap each in a data-lb link so one viewer serves all of them.
  Array.prototype.forEach.call(document.querySelectorAll('figure.plate img[src*="/assets/media/"]'), function (im) {
    if (im.closest('a')) return;
    var fig = im.closest('figure'), a = document.createElement('a');
    a.href = im.getAttribute('src'); var rc = im.closest('.room-card'); a.setAttribute('data-lb', rc && rc.id ? rc.id : 'gallery'); // one viewer set per room type a.dataset.cap = (fig.querySelector('figcaption') || {}).textContent || '';
    a.style.display = 'block'; a.style.height = '100%'; a.style.cursor = 'zoom-in';
    im.parentNode.insertBefore(a, im); a.appendChild(im);
  });
  var links = Array.prototype.slice.call(document.querySelectorAll('a[data-lb]'));
  // Background videos: load and play only while on screen; never for reduced motion
  var vids = document.querySelectorAll('video[data-inview]');
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  vids.forEach(function (v) {
    if (still || !('IntersectionObserver' in window)) { v.setAttribute('controls', ''); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
    }, { rootMargin: '200px 0px' }).observe(v);
  });
  // Official videos: embedded from the hotel's own YouTube channel, loaded only on click (no autoload)
  Array.prototype.forEach.call(document.querySelectorAll('button[data-yt]'), function (b) {
    b.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + b.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = b.getAttribute('aria-label') || '';
      f.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0';
      var box = b.parentNode; box.innerHTML = ''; box.appendChild(f);
    });
  });
  if (!links.length || typeof HTMLDialogElement === 'undefined') return;
  var dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', L.dlg);
  dlg.innerHTML = '<figure><img alt=""><figcaption><span class="lb-cap"></span><span class="lb-count"></span></figcaption></figure>' +
    '<button type="button" class="lb-btn lb-close" aria-label="' + L.close + '">×</button>' +
    '<button type="button" class="lb-btn lb-prev" aria-label="' + L.prev + '">‹</button>' +
    '<button type="button" class="lb-btn lb-next" aria-label="' + L.next + '">›</button>';
  document.body.appendChild(dlg);
  var img = dlg.querySelector('img'), cap = dlg.querySelector('.lb-cap'), cnt = dlg.querySelector('.lb-count');
  var set = [], idx = 0, opener = null;
  function show(i) {
    idx = (i + set.length) % set.length;
    var a = set[idx], thumb = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    cap.textContent = a.dataset.cap || '';
    cnt.textContent = (idx + 1) + ' ' + L.of + ' ' + set.length;
    var nxt = set[(idx + 1) % set.length]; if (nxt) { var pre = new Image(); pre.src = nxt.getAttribute('href'); }
  }
  function open(a) {
    var g = a.dataset.lb;
    set = links.filter(function (x) { return x.dataset.lb === g; });
    opener = a; show(set.indexOf(a));
    dlg.showModal(); document.documentElement.classList.add('lb-open');
  }
  function close() { dlg.close(); }
  dlg.addEventListener('close', function () { document.documentElement.classList.remove('lb-open'); img.removeAttribute('src'); if (opener) opener.focus(); });
  links.forEach(function (a) { a.addEventListener('click', function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); open(a); }); });
  var fwd = he ? -1 : 1;
  dlg.querySelector('.lb-close').addEventListener('click', close);
  dlg.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
  dlg.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + fwd); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - fwd); }
  });
  var x0 = null;
  dlg.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  dlg.addEventListener('touchend', function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? fwd : -fwd));
  });
})();

// Hero slideshow: crossfade between approved photos. Only the first photo loads with the page;
// the others load after the page has finished loading. Pause button; no autoplay with reduced motion.
(function () {
  var box = document.querySelector('[data-slides]');
  if (!box) return;
  var slides = [].slice.call(box.querySelectorAll('.slide'));
  var ctl = box.parentNode.querySelector('.slide-ctl');
  if (slides.length < 2 || !ctl) return;
  var cap = ctl.querySelector('.slide-cap'), btn = ctl.querySelector('.slide-pause');
  var dots = [].slice.call(ctl.querySelectorAll('.dot'));
  var i = 0, timer = null, paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hydrate(s) {
    [].forEach.call(s.querySelectorAll('[data-srcset]'), function (e) { e.srcset = e.getAttribute('data-srcset'); e.removeAttribute('data-srcset'); });
    [].forEach.call(s.querySelectorAll('img[data-src]'), function (e) { e.src = e.getAttribute('data-src'); e.removeAttribute('data-src'); });
  }
  function show(n) {
    var k = (n + slides.length) % slides.length, s = slides[k], img = s.querySelector('img');
    hydrate(s);
    var go = function () {
      i = k;
      slides.forEach(function (x, j) { x.classList.toggle('is-on', j === k); });
      dots.forEach(function (d, j) { if (j === k) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      cap.textContent = s.getAttribute('data-cap');
      hydrate(slides[(k + 1) % slides.length]);
    };
    if (img.complete && img.naturalWidth) go(); else { img.addEventListener('load', go, { once: true }); img.addEventListener('error', go, { once: true }); }
  }
  function play() { clearInterval(timer); timer = setInterval(function () { if (!document.hidden) show(i + 1); }, 7000); }
  function setPaused(p) {
    paused = p; btn.setAttribute('aria-pressed', p ? 'true' : 'false');
    btn.setAttribute('aria-label', btn.getAttribute(p ? 'data-l-play' : 'data-l-pause'));
    btn.classList.toggle('is-paused', p);
    if (p) clearInterval(timer); else play();
  }
  btn.addEventListener('click', function () { setPaused(!paused); });
  dots.forEach(function (d, j) { d.addEventListener('click', function () { show(j); if (!paused) play(); }); });
  setPaused(paused);
  var start = function () { hydrate(slides[1]); };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
