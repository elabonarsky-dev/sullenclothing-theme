/* Sullen — theme JS. Announcement rotator, hero slider, AJAX cart, predictive search. */
(function(){
  'use strict';

  // ─── Money ────────────────────────────────────────────
  function money(cents) {
    var n = (cents/100).toFixed(2);
    return '$' + n.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  // ─── Announcement rotator ─────────────────────────────
  var msgs = document.querySelectorAll('[data-announcement-msg]');
  if (msgs.length) {
    var ai = 0;
    msgs[0].classList.add('is-active');
    if (msgs.length > 1) setInterval(function(){
      msgs[ai].classList.remove('is-active');
      ai = (ai + 1) % msgs.length;
      msgs[ai].classList.add('is-active');
    }, 3500);
  }

  // ─── Cart drawer ──────────────────────────────────────
  var drawer = document.querySelector('[data-cart-drawer]');
  var overlay = document.querySelector('[data-cart-overlay]');
  var cartBody = document.querySelector('[data-cart-items]');
  var cartCounts = document.querySelectorAll('[data-cart-count]');

  function setCount(n){ cartCounts.forEach(function(el){ el.textContent = n > 0 ? '(' + n + ')' : ''; }); }
  function openCart(){ drawer && drawer.classList.add('is-open'); drawer && drawer.removeAttribute('aria-hidden'); overlay && overlay.classList.add('is-open'); document.body.style.overflow='hidden'; }
  function closeCart(){ drawer && drawer.classList.remove('is-open'); drawer && drawer.setAttribute('aria-hidden','true'); overlay && overlay.classList.remove('is-open'); document.body.style.overflow=''; }

  function renderCart(cart){
    if (!cartBody) return;
    if (cart.item_count === 0) {
      cartBody.innerHTML = '<div style="text-align:center;padding:80px 20px;color:var(--fg3);"><div style="font-family:var(--font-hudson);font-size:48px;color:rgba(232,168,0,0.25);margin-bottom:16px;letter-spacing:0.05em;">☠</div><div style="font-family:var(--font-display);font-size:12px;letter-spacing:0.3em;text-transform:uppercase;">Cart is empty</div><p style="font-size:13px;margin-top:12px;">Drop something in — new flash weekly.</p></div>';
    } else {
      var html = '';
      cart.items.forEach(function(item){
        html += '<div style="display:grid;grid-template-columns:64px 1fr auto;gap:14px;padding:16px 0;border-bottom:1px solid var(--border);align-items:center;">'
          + (item.image ? '<a href="'+item.url+'"><img src="'+item.image+'&width=128" width="64" height="84" style="object-fit:cover;border-radius:4px;border:1px solid var(--border);" alt=""></a>' : '<div></div>')
          + '<div>'
          +   '<div style="font-family:var(--font-condensed);font-size:10px;letter-spacing:0.3em;text-transform:uppercase;color:var(--fg3);">'+(item.vendor||'')+'</div>'
          +   '<div style="font-family:var(--font-display);font-size:13px;letter-spacing:0.15em;text-transform:uppercase;color:var(--fg1);margin-top:2px;">'+item.product_title+'</div>'
          +   '<div style="display:inline-flex;border:1px solid var(--border);border-radius:4px;margin-top:8px;">'
          +     '<button data-drawer-dec data-key="'+item.key+'" style="background:transparent;border:0;color:var(--fg1);width:28px;height:28px;cursor:pointer;">−</button>'
          +     '<span style="padding:0 10px;line-height:28px;font-size:12px;color:var(--fg2);">'+item.quantity+'</span>'
          +     '<button data-drawer-inc data-key="'+item.key+'" style="background:transparent;border:0;color:var(--fg1);width:28px;height:28px;cursor:pointer;">+</button>'
          +   '</div>'
          + '</div>'
          + '<div style="text-align:right;"><div style="font-family:var(--font-body);font-size:14px;color:var(--fg1);">'+money(item.final_line_price)+'</div><button data-drawer-remove data-key="'+item.key+'" style="background:transparent;border:0;color:var(--fg3);font-family:var(--font-condensed);font-size:10px;letter-spacing:0.2em;text-transform:uppercase;margin-top:6px;cursor:pointer;">Remove</button></div>'
          + '</div>';
      });
      html += '<div style="display:flex;justify-content:space-between;margin-top:16px;"><span style="font-family:var(--font-display);font-size:12px;letter-spacing:0.25em;text-transform:uppercase;color:var(--fg2);">Subtotal</span><span style="font-family:var(--font-body);font-size:18px;color:var(--fg1);">'+money(cart.total_price)+'</span></div>';
      html += '<div style="font-family:var(--font-condensed);font-size:10px;letter-spacing:0.25em;text-transform:uppercase;color:var(--gold);margin-top:14px;text-align:center;">+ earn '+Math.floor(cart.total_price/1000)+' skull points ☠</div>';
      cartBody.innerHTML = html;
    }
    setCount(cart.item_count);
  }

  function fetchCart(){
    return fetch('/cart.js', { credentials: 'same-origin' }).then(function(r){ return r.json(); }).then(function(c){ renderCart(c); return c; });
  }

  // AJAX add to cart
  document.addEventListener('submit', function(e){
    var form = e.target;
    if (form.getAttribute('action') !== '/cart/add' && !form.matches('form[action*="/cart/add"]')) return;
    e.preventDefault();
    var fd = new FormData(form);
    var btn = form.querySelector('[type="submit"]');
    var orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Adding…'; }
    fetch('/cart/add.js', { method:'POST', credentials:'same-origin', body: fd })
      .then(function(r){ return r.json(); })
      .then(function(res){
        if (res.status) { if (btn) { btn.textContent = res.description || 'Error'; setTimeout(function(){ btn.disabled=false; btn.textContent=orig; }, 2000); } return; }
        return fetchCart().then(function(){ openCart(); if (btn) { btn.textContent = 'Added ✓'; setTimeout(function(){ btn.disabled=false; btn.textContent=orig; }, 1400); } });
      });
  }, true);

  // AJAX change / remove inside drawer
  document.addEventListener('click', function(e){
    var inc = e.target.closest('[data-drawer-inc]');
    var dec = e.target.closest('[data-drawer-dec]');
    var rm  = e.target.closest('[data-drawer-remove]');
    if (inc || dec || rm) {
      e.preventDefault();
      var key = (inc||dec||rm).getAttribute('data-key');
      var current = parseInt((inc||dec||rm).parentNode.querySelector('span') ? (inc||dec||rm).parentNode.querySelector('span').textContent : '0', 10) || 0;
      var qty = rm ? 0 : (inc ? current + 1 : Math.max(0, current - 1));
      fetch('/cart/change.js', { method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ id: key, quantity: qty }) })
        .then(function(r){ return r.json(); })
        .then(renderCart);
    }
  });

  document.querySelectorAll('[data-cart-open]').forEach(function(b){ b.addEventListener('click', function(e){ e.preventDefault(); openCart(); }); });
  document.querySelectorAll('[data-cart-close]').forEach(function(b){ b.addEventListener('click', closeCart); });
  overlay && overlay.addEventListener('click', closeCart);
  // (ESC handled in menu section)

  // ─── Cart PAGE qty / remove (full-page cart) ──────────
  document.addEventListener('click', function(e){
    var inc = e.target.closest('[data-qty-inc]');
    var dec = e.target.closest('[data-qty-dec]');
    var rm  = e.target.closest('[data-cart-remove]');
    if (!inc && !dec && !rm) return;
    e.preventDefault();
    var key = (inc||dec||rm).getAttribute('data-key');
    var input = document.querySelector('input[data-qty-input][data-key="'+key+'"]');
    var cur = input ? parseInt(input.value, 10) || 0 : 0;
    var qty = rm ? 0 : (inc ? cur + 1 : Math.max(0, cur - 1));
    fetch('/cart/change.js', { method:'POST', credentials:'same-origin', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ id: key, quantity: qty }) })
      .then(function(r){ return r.json(); })
      .then(function(){ window.location.reload(); });
  });

  // ─── Hero slider ──────────────────────────────────────
  var slides = document.querySelectorAll('.hero__slide');
  var dots   = document.querySelectorAll('.hero__dot');
  if (slides.length > 1) {
    var si = 0;
    function go(n){ slides[si].classList.remove('is-active'); dots[si] && dots[si].classList.remove('is-active'); si = (n + slides.length) % slides.length; slides[si].classList.add('is-active'); dots[si] && dots[si].classList.add('is-active'); }
    dots.forEach(function(d,i){ d.addEventListener('click', function(){ go(i); }); });
    setInterval(function(){ go(si + 1); }, 6500);
  }

  // ─── Predictive search ────────────────────────────────
  var searchInput = document.querySelector('[data-predictive-search]');
  var searchResults = document.querySelector('[data-predictive-results]');
  if (searchInput && searchResults) {
    var t;
    searchInput.addEventListener('input', function(){
      clearTimeout(t);
      var q = this.value.trim();
      if (q.length < 2) { searchResults.innerHTML = ''; searchResults.style.display='none'; return; }
      t = setTimeout(function(){
        fetch('/search/suggest.json?q='+encodeURIComponent(q)+'&resources[type]=product&resources[limit]=6')
          .then(function(r){ return r.json(); })
          .then(function(data){
            var products = (data.resources && data.resources.results && data.resources.results.products) || [];
            if (!products.length) { searchResults.innerHTML = '<div style="padding:20px;color:var(--fg3);font-size:13px;">No results for "'+q+'"</div>'; searchResults.style.display='block'; return; }
            searchResults.innerHTML = products.map(function(p){
              return '<a href="'+p.url+'" style="display:flex;gap:12px;padding:10px 14px;border-bottom:1px solid var(--border);color:inherit;"><img src="'+(p.image||'')+'" width="44" height="58" style="object-fit:cover;border:1px solid var(--border);border-radius:2px;"><div><div style="font-family:var(--font-condensed);font-size:10px;letter-spacing:0.3em;text-transform:uppercase;color:var(--fg3);">'+(p.vendor||'')+'</div><div style="font-family:var(--font-display);font-size:12px;letter-spacing:0.15em;text-transform:uppercase;color:var(--fg1);">'+p.title+'</div><div style="font-family:var(--font-body);font-size:13px;color:var(--fg2);margin-top:2px;">'+p.price+'</div></div></a>';
            }).join('');
            searchResults.style.display='block';
          });
      }, 150);
    });
    document.addEventListener('click', function(e){ if (!searchResults.contains(e.target) && e.target !== searchInput) searchResults.style.display='none'; });
  }

  // Menu drawer (left slide-out)
  var menuDrawer = document.querySelector('[data-menu-drawer]');
  var menuOverlay = document.querySelector('[data-menu-overlay]');
  var burgerBtn   = document.querySelector('[data-drawer-open]');
  function openMenu(){
    if (!menuDrawer) return;
    menuDrawer.removeAttribute('hidden');
    menuDrawer.classList.add('is-open');
    menuOverlay && menuOverlay.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (burgerBtn) burgerBtn.setAttribute('aria-expanded', 'true');
    // Focus the close button for accessibility
    var closeBtn = menuDrawer.querySelector('[data-menu-close]');
    if (closeBtn) closeBtn.focus();
  }
  function closeMenu(){
    if (!menuDrawer) return;
    menuDrawer.classList.remove('is-open');
    menuOverlay && menuOverlay.classList.remove('is-open');
    document.body.style.overflow = '';
    if (burgerBtn) burgerBtn.setAttribute('aria-expanded', 'false');
    // Re-hide after transition
    setTimeout(function(){ if (!menuDrawer.classList.contains('is-open')) menuDrawer.setAttribute('hidden', ''); }, 350);
  }
  document.querySelectorAll('[data-menu-toggle]').forEach(function(b){ b.addEventListener('click', function(e){ e.preventDefault(); openMenu(); }); });
  document.querySelectorAll('[data-menu-close]').forEach(function(b){ b.addEventListener('click', closeMenu); });
  menuOverlay && menuOverlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') { closeMenu(); closeCart(); } });

  // Search toggle
  var searchToggle = document.querySelector('[data-search-toggle]');
  var searchPanel  = document.querySelector('[data-search-panel]');
  if (searchToggle && searchPanel) {
    searchToggle.addEventListener('click', function(){
      var open = !searchPanel.hasAttribute('hidden');
      if (open) { searchPanel.setAttribute('hidden',''); } else { searchPanel.removeAttribute('hidden'); var i = searchPanel.querySelector('input'); i && i.focus(); }
    });
  }

  // ─── NEW Hero slider (editorial) ──────────────────────
  document.querySelectorAll('[data-hero]').forEach(function(hero){
    var slidesEl = hero.querySelectorAll('.hero-slide');
    var dotsEl   = hero.querySelectorAll('.hero-dot');
    if (slidesEl.length <= 1) return;
    var i = 0, dur = parseInt(hero.getAttribute('data-autoplay'), 10) || 6500;
    hero.style.setProperty('--hero-dur', dur + 'ms');
    function go(n){
      slidesEl[i].classList.remove('is-active');
      dotsEl[i] && dotsEl[i].classList.remove('is-active');
      i = (n + slidesEl.length) % slidesEl.length;
      slidesEl[i].classList.add('is-active');
      dotsEl[i] && dotsEl[i].classList.add('is-active');
      // restart dot-fill animation
      dotsEl.forEach(function(d){ var f = d.querySelector('.hero-dot-fill'); if (f) { f.style.animation = 'none'; f.offsetHeight; f.style.animation = ''; } });
    }
    dotsEl.forEach(function(d,idx){ d.addEventListener('click', function(){ go(idx); resetTimer(); }); });
    var prev = hero.querySelector('[data-hero-prev]');
    var next = hero.querySelector('[data-hero-next]');
    prev && prev.addEventListener('click', function(){ go(i - 1); resetTimer(); });
    next && next.addEventListener('click', function(){ go(i + 1); resetTimer(); });
    var timer = setInterval(function(){ go(i + 1); }, dur);
    function resetTimer(){ clearInterval(timer); timer = setInterval(function(){ go(i + 1); }, dur); }
  });

  // ─── Tabbed Collections ───────────────────────────────
  document.querySelectorAll('.tabbed-collections').forEach(function(root){
    var tabs = root.querySelectorAll('.tab');
    var panels = root.querySelectorAll('.tabpanel');
    tabs.forEach(function(t, idx){
      t.addEventListener('click', function(){
        tabs.forEach(function(x){ x.classList.remove('is-active'); });
        panels.forEach(function(x){ x.classList.remove('is-active'); });
        t.classList.add('is-active');
        panels[idx] && panels[idx].classList.add('is-active');
      });
    });
  });

  // ─── Search panel toggle (header) ─────────────────────
  var sOpen = document.querySelectorAll('[data-search-open]');
  var sClose = document.querySelectorAll('[data-search-close]');
  var sPanel = document.querySelector('[data-search-panel]');
  sOpen.forEach(function(b){ b.addEventListener('click', function(){ sPanel && sPanel.removeAttribute('hidden'); var i = sPanel && sPanel.querySelector('input'); i && i.focus(); }); });
  sClose.forEach(function(b){ b.addEventListener('click', function(){ sPanel && sPanel.setAttribute('hidden', ''); }); });

  // ─── PDP thumbnail switcher ───────────────────────────
  var pdpMain = document.querySelector('[data-pdp-main]');
  if (pdpMain) {
    document.querySelectorAll('.pdp__thumb').forEach(function(t){
      t.addEventListener('click', function(){
        document.querySelectorAll('.pdp__thumb').forEach(function(x){ x.classList.remove('is-active'); });
        t.classList.add('is-active');
        pdpMain.src = t.getAttribute('data-thumb');
      });
    });
  }

  // ─── PDP variant swatch selection ─────────────────────
  document.querySelectorAll('[data-pdp-form]').forEach(function(form){
    form.querySelectorAll('.pdp__swatch').forEach(function(sw){
      sw.addEventListener('click', function(){
        var idx = sw.getAttribute('data-option-index');
        form.querySelectorAll('.pdp__swatch[data-option-index="'+idx+'"]').forEach(function(x){ x.classList.remove('is-active'); });
        sw.classList.add('is-active');
      });
    });
    // quantity steppers
    var qty = form.querySelector('.pdp__qty input');
    var qtyBtns = form.querySelectorAll('.pdp__qty button');
    qtyBtns.forEach(function(b, idx){
      b.addEventListener('click', function(){
        var v = parseInt(qty.value, 10) || 1;
        qty.value = Math.max(1, idx === 0 ? v - 1 : v + 1);
      });
    });
  });

  // ─── Row scroll nudge ─────────────────────────────────
  document.querySelectorAll('[data-row-nudge]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var scroller = btn.closest('.collections-row, .artist-rail').querySelector('[data-row-scroll]');
      scroller && scroller.scrollBy({ left: 320, behavior: 'smooth' });
    });
  });

  // ─── FAQ search ───────────────────────────────────────
  var faqSearch = document.querySelector('[data-faq-search]');
  if (faqSearch) {
    faqSearch.addEventListener('input', function(){
      var q = this.value.toLowerCase().trim();
      document.querySelectorAll('.faq-item').forEach(function(item){
        var txt = item.textContent.toLowerCase();
        item.style.display = !q || txt.indexOf(q) !== -1 ? '' : 'none';
      });
    });
  }

  // ─── Artists filter ───────────────────────────────────
  document.querySelectorAll('.artists-tools__filters .chip').forEach(function(chip){
    chip.addEventListener('click', function(){
      document.querySelectorAll('.artists-tools__filters .chip').forEach(function(x){ x.classList.remove('is-active'); });
      chip.classList.add('is-active');
      var style = chip.getAttribute('data-style');
      document.querySelectorAll('.artist-tile').forEach(function(tile){
        tile.style.display = (style === 'all' || tile.getAttribute('data-style') === style) ? '' : 'none';
      });
    });
  });
  var artistsSearch = document.querySelector('[data-artists-search]');
  if (artistsSearch) {
    artistsSearch.addEventListener('input', function(){
      var q = this.value.toLowerCase().trim();
      document.querySelectorAll('.artist-tile').forEach(function(tile){
        var txt = tile.textContent.toLowerCase();
        tile.style.display = !q || txt.indexOf(q) !== -1 ? '' : 'none';
      });
    });
  }

  // ─── Mobile drawer (burger) ───────────────────────────
  document.querySelectorAll('[data-drawer-open]').forEach(function(b){
    b.addEventListener('click', function(e){
      e.preventDefault();
      openMenu();
    });
  });

  // ─── Collection filters: open on desktop, collapsed on mobile ─────────
  var collectionFiltersWrap = document.querySelector('.collection-filters-mobile');
  if (collectionFiltersWrap) {
    function syncCollectionFiltersState() {
      if (window.innerWidth >= 900) {
        collectionFiltersWrap.open = true;
      } else {
        collectionFiltersWrap.open = false;
      }
    }

    syncCollectionFiltersState();
    window.addEventListener('resize', syncCollectionFiltersState);
  }

  window.SullenCart = { open: openCart, close: closeCart, refresh: fetchCart };
})();
