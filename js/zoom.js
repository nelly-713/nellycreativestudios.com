/* cg-zoom: on a piece's own page the main photo zooms 2x right away; on shop cards a photo zooms 3x after the pointer rests on the same spot for 1.5 seconds, so scrolling past never zooms to look closer; the zoom follows the cursor (mouse and trackpad only) */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var css = document.createElement('style');
  css.textContent = '.product-img,.pdp-related-imgwrap,.pdp-main-wrap{cursor:zoom-in}' +
    '.cg-zooming img{transition:transform .25s ease-out !important}';
  document.head.appendChild(css);
  var SCALE = 3, PAGE_SCALE = 2, CARD_WAIT = 1500, AREA = 40;
  var cur = null, timer = null, zoomed = false, lastScroll = 0, lx = 0, ly = 0, ax = 0, ay = 0;
  function wrapOf(t) { return t && t.closest ? t.closest('.product-img, .pdp-related-imgwrap, .pdp-main-wrap') : null; }
  function isMain(w) { return w.classList.contains('pdp-main-wrap'); }
  function imgOf(w) { return isMain(w) ? (document.getElementById('pdp-main') || w.querySelector('img')) : w.querySelector('img'); }
  function aim(w, img) {
    var r = w.getBoundingClientRect();
    var x = Math.max(0, Math.min(100, (lx - r.left) / r.width * 100));
    var y = Math.max(0, Math.min(100, (ly - r.top) / r.height * 100));
    img.style.transformOrigin = x + '% ' + y + '%';
  }
  function zoomIn(w, img) {
    var full = img.getAttribute('data-full');   // grid photos are light copies: fetch the full photo for a sharp zoom
    if (full && !img.getAttribute('data-cg-full')) { img.setAttribute('data-cg-full', '1'); var pre = new Image(); pre.onload = function () { img.src = full; }; pre.src = full; }
    w.classList.add('cg-zooming'); aim(w, img);
    img.style.transform = 'scale(' + (isMain(w) ? PAGE_SCALE : SCALE) + ')';
    img.style.filter = 'grayscale(0%)'; zoomed = true;
  }
  function off() {
    clearTimeout(timer); timer = null;
    if (cur && zoomed) {
      var w = cur, img = imgOf(w);
      if (img) { img.style.transform = ''; img.style.transformOrigin = ''; img.style.filter = ''; }
      setTimeout(function () { w.classList.remove('cg-zooming'); }, 260);
    }
    zoomed = false; cur = null;
  }
  document.addEventListener('mousemove', function (e) {
    lx = e.clientX; ly = e.clientY;
    var w = wrapOf(e.target);
    if (w !== cur) off();
    if (!w) return;
    var img = imgOf(w); if (!img) return;
    if (isMain(w)) { cur = w; if (zoomed) aim(w, img); else zoomIn(w, img); return; }   // the piece's own page: zoom right away
    if (Date.now() - lastScroll < 250) return;
    if (zoomed) { aim(w, img); return; }
    // shop cards: zoom only after resting on the same spot for 1.5 seconds
    if (cur !== w || Math.abs(lx - ax) > AREA || Math.abs(ly - ay) > AREA || !timer) {
      cur = w; ax = lx; ay = ly; clearTimeout(timer);
      timer = setTimeout(function () { timer = null; if (cur === w) zoomIn(w, img); }, CARD_WAIT);
    }
  }, { passive: true });
  function scrolled() { lastScroll = Date.now(); if (cur && !isMain(cur)) off(); }
  window.addEventListener('scroll', scrolled, { passive: true });
  window.addEventListener('wheel', scrolled, { passive: true });
  document.addEventListener('mouseout', function (e) {
    var w = wrapOf(e.target); if (!w || w !== cur) return;
    if (e.relatedTarget && w.contains(e.relatedTarget)) return;
    off();
  }, { passive: true });
})();
/* cg-zoom-touch: on phones and tablets, press and hold the main photo of a piece to zoom 2x, drag to look around, let go to zoom out; a quick tap still opens the full screen view */
(function () {
  if (!('ontouchstart' in window)) return;
  var wrap = document.querySelector('.pdp-main-wrap'); if (!wrap) return;
  var css = document.createElement('style');
  css.textContent = '.pdp-main-wrap img{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}' +
    '.pdp-main-wrap.cg-tzoom img{transition:transform .2s ease-out !important}';
  document.head.appendChild(css);
  var timer = null, zoomed = false, sx = 0, sy = 0, eatClick = false;
  function img() { return document.getElementById('pdp-main') || wrap.querySelector('img'); }
  function aim(t) {
    var r = wrap.getBoundingClientRect(), i = img(); if (!i) return;
    var x = Math.max(0, Math.min(100, (t.clientX - r.left) / r.width * 100));
    var y = Math.max(0, Math.min(100, (t.clientY - r.top) / r.height * 100));
    i.style.transformOrigin = x + '% ' + y + '%';
  }
  function reset() {
    clearTimeout(timer); timer = null;
    var i = img();
    if (zoomed && i) { i.style.transform = ''; i.style.transformOrigin = ''; setTimeout(function () { wrap.classList.remove('cg-tzoom'); }, 220); }
    zoomed = false;
  }
  wrap.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) { reset(); return; }
    var t = e.touches[0]; sx = t.clientX; sy = t.clientY; eatClick = false;
    clearTimeout(timer);
    timer = setTimeout(function () {
      var i = img(); if (!i) return;
      zoomed = true; eatClick = true; wrap.classList.add('cg-tzoom');
      aim({ clientX: sx, clientY: sy }); i.style.transform = 'scale(2)';
    }, 300);
  }, { passive: true });
  wrap.addEventListener('touchmove', function (e) {
    var t = e.touches[0]; if (!t) return;
    if (zoomed) { e.preventDefault(); aim(t); return; }
    if (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10) { clearTimeout(timer); timer = null; }
  }, { passive: false });
  wrap.addEventListener('touchend', reset, { passive: true });
  wrap.addEventListener('touchcancel', reset, { passive: true });
  wrap.addEventListener('contextmenu', function (e) { if (zoomed || eatClick) e.preventDefault(); });
  wrap.addEventListener('click', function (e) {
    if (eatClick) { e.preventDefault(); e.stopImmediatePropagation(); eatClick = false; }
  }, true);
})();
