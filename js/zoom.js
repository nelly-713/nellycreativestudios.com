/* cg-zoom: hover over a product photo (cards 3x, the main photo of a piece 2x) to look closer; the zoom follows the cursor (mouse and trackpad only) */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var css = document.createElement('style');
  css.textContent = '.product-img,.pdp-related-imgwrap,.pdp-main-wrap{cursor:zoom-in}' +
    '.cg-zooming img{transition:transform .25s ease-out !important}';
  document.head.appendChild(css);
  var SCALE = 3, PAGE_SCALE = 2;
  function wrapOf(t) { return t && t.closest ? t.closest('.product-img, .pdp-related-imgwrap, .pdp-main-wrap') : null; }
  document.addEventListener('mousemove', function (e) {
    var w = wrapOf(e.target); if (!w) return;
    var img = w.classList.contains('pdp-main-wrap') ? (document.getElementById('pdp-main') || w.querySelector('img')) : w.querySelector('img'); if (!img) return;
    var r = w.getBoundingClientRect();
    var x = Math.max(0, Math.min(100, (e.clientX - r.left) / r.width * 100));
    var y = Math.max(0, Math.min(100, (e.clientY - r.top) / r.height * 100));
    w.classList.add('cg-zooming');
    img.style.transformOrigin = x + '% ' + y + '%';
    img.style.transform = 'scale(' + (w.classList.contains('pdp-main-wrap') ? PAGE_SCALE : SCALE) + ')';
    img.style.filter = 'grayscale(0%)';
  }, { passive: true });
  document.addEventListener('mouseout', function (e) {
    var w = wrapOf(e.target); if (!w) return;
    if (e.relatedTarget && w.contains(e.relatedTarget)) return;
    var img = w.classList.contains('pdp-main-wrap') ? (document.getElementById('pdp-main') || w.querySelector('img')) : w.querySelector('img'); if (!img) return;
    img.style.transform = ''; img.style.transformOrigin = ''; img.style.filter = '';
    setTimeout(function () { w.classList.remove('cg-zooming'); }, 260);
  }, { passive: true });
})();
