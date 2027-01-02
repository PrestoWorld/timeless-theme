(function () {
  'use strict';

  var DEFAULT_COVER = '/content/themes/timeless/assets/images/vintage_book_collection_1790916263231.jpg';

  function formatVnd(amount) {
    return Number(amount || 0).toLocaleString('vi-VN') + '₫';
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, tone) {
    var existing = document.getElementById('bp-toast');
    if (existing) existing.remove();

    var colours = {
      success: '#1C1C1E',
      error: '#dc2626',
      info: '#E05A38'
    };

    var toast = document.createElement('div');
    toast.id = 'bp-toast';
    toast.style.position = 'fixed';
    toast.style.bottom = '24px';
    toast.style.left = '50%';
    toast.style.transform = 'translateX(-50%)';
    toast.style.background = colours[tone] || colours.success;
    toast.style.color = '#fff';
    toast.style.padding = '12px 20px';
    toast.style.borderRadius = '12px';
    toast.style.fontSize = '13px';
    toast.style.fontWeight = '600';
    toast.style.zIndex = '99999';
    toast.style.boxShadow = '0 10px 30px rgba(0,0,0,0.22)';
    toast.style.transition = 'opacity 0.25s ease';
    toast.style.maxWidth = 'calc(100vw - 32px)';
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(function () {
      toast.style.opacity = '0';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 280);
    }, 3000);
  }

  function updateBadge(count) {
    var badge = document.getElementById('bp-cart-badge');
    if (!badge) return;
    var n = Number(count || 0);
    if (n > 0) {
      badge.textContent = n > 99 ? '99+' : String(n);
      badge.classList.remove('hidden');
    } else {
      badge.textContent = '0';
      badge.classList.add('hidden');
    }
  }

  function resolveSiteId() {
    var headerCart = document.getElementById('bp-header-cart');
    if (headerCart && headerCart.getAttribute('data-bp-site-id')) {
      return headerCart.getAttribute('data-bp-site-id') || '';
    }
    var box = document.getElementById('bp-cart-actions');
    if (box && box.getAttribute('data-site-id')) {
      return box.getAttribute('data-site-id') || '';
    }
    var cartPage = document.getElementById('bp-cart-page');
    if (cartPage && cartPage.getAttribute('data-site-id')) {
      return cartPage.getAttribute('data-site-id') || '';
    }
    var checkoutPage = document.getElementById('bp-checkout-page');
    if (checkoutPage && checkoutPage.getAttribute('data-site-id')) {
      return checkoutPage.getAttribute('data-site-id') || '';
    }
    var m = window.location.pathname.match(/^\/bookpress\/([^/]+)/);
    return m ? decodeURIComponent(m[1]) : '';
  }

  // Public URLs are always clean: root-relative on a tenant host, or the
  // canonical tenant origin when the page is reached via the main host.
  // window.__BOOKPRESS_STOREFRONT__ is injected by template-canvas.php.
  function storefrontConfig() {
    return (typeof window !== 'undefined' && window.__BOOKPRESS_STOREFRONT__) || {};
  }

  function storefrontOrigin() {
    var origin = storefrontConfig().origin || '';
    return String(origin).replace(/\/+$/, '');
  }

  function apiBase() {
    var base = storefrontConfig().apiUrl || '/api';
    return String(base).replace(/\/+$/, '');
  }

  function storefrontPath(siteId, path) {
    var tail = '/' + String(path || '').replace(/^\/+/, '');
    var origin = storefrontOrigin();
    return (origin + tail) || '/';
  }

  async function apiRequest(url, options) {
    var opts = Object.assign({ credentials: 'include' }, options || {});
    opts.headers = Object.assign({ Accept: 'application/json' }, opts.headers || {});
    var res = await fetch(url, opts);
    var json = {};
    try {
      json = await res.json();
    } catch (e) {
      json = {};
    }
    if (!res.ok || json.success === false) {
      throw new Error(json.error || ('Lỗi HTTP ' + res.status));
    }
    return json.data || {};
  }

  // Auto-submit catalog/home sort forms without inline event handlers.
  document.querySelectorAll('select[data-bp-sort]').forEach(function (select) {
    select.addEventListener('change', function () {
      if (select.form) {
        select.form.submit();
      }
    });
  });

  // Load cart badge on all BookPress storefront pages.
  var currentSiteId = resolveSiteId();
  if (currentSiteId && document.getElementById('bp-cart-badge')) {
    apiRequest(apiBase() + '/cart')
      .then(function (data) {
        updateBadge(data.item_count || 0);
      })
      .catch(function () {});
  }

  // ── 1. PRODUCT DETAIL PAGE ─────────────────────────────────────────────
  var box = document.getElementById('bp-cart-actions');
  if (box) {
    var qtyLabel = document.getElementById('bp-qty');
    var siteId = box.getAttribute('data-site-id') || currentSiteId;
    var cartUrl = box.getAttribute('data-cart-url') || storefrontPath(siteId, 'cart');
    var qty = 1;

    function setQty(next) {
      qty = Math.min(99, Math.max(1, next));
      if (qtyLabel) qtyLabel.textContent = String(qty);
    }

    var inc = document.getElementById('bp-qty-inc');
    var dec = document.getElementById('bp-qty-dec');
    if (inc) inc.addEventListener('click', function () { setQty(qty + 1); });
    if (dec) dec.addEventListener('click', function () { setQty(qty - 1); });

    var optionCards = document.querySelectorAll('[data-bp-option]');
    var priceBlocks = document.querySelectorAll('[data-bp-price]');
    var rentBtn = document.getElementById('bp-btn-rent');
    var buyBtn = document.getElementById('bp-btn-buy');

    function setButtonState(button, active, activeClasses, activeHoverClasses) {
      if (!button) return;
      button.classList.toggle('bg-white', !active);
      button.classList.toggle('hover:bg-[#FAF9F5]', !active);
      button.classList.toggle('text-[#1C1C1E]', !active);
      button.classList.toggle('border', !active);
      button.classList.toggle('border-[#DDD9CE]', !active);
      button.classList.toggle('shadow-sm', active);
      activeClasses.forEach(function (cls) { button.classList.toggle(cls, active); });
      activeHoverClasses.forEach(function (cls) { button.classList.toggle(cls, active); });
    }

    function selectOption(mode) {
      optionCards.forEach(function (card) {
        var isSelected = card.getAttribute('data-bp-option') === mode;
        card.classList.toggle('border-[#E05A38]', isSelected);
        card.classList.toggle('bg-[#FAF0ED]/40', isSelected);
        card.classList.toggle('shadow-xs', isSelected);
        card.classList.toggle('border-[#E8E6DF]', !isSelected);
        card.classList.toggle('bg-white', !isSelected);
      });

      priceBlocks.forEach(function (block) {
        var isSelected = block.getAttribute('data-bp-price') === mode;
        block.classList.toggle('hidden', !isSelected);
      });

      var rentActive = mode === 'rent';
      setButtonState(rentBtn, rentActive, ['bg-[#E05A38]', 'text-white'], ['hover:bg-[#c94d2d]']);
      setButtonState(buyBtn, !rentActive, ['bg-[#1C1C1E]', 'text-white'], ['hover:bg-[#333336]']);
    }
    optionCards.forEach(function (card) {
      card.addEventListener('click', function () {
        var mode = card.getAttribute('data-bp-option');
        if (mode) selectOption(mode);
      });
    });
    selectOption('buy');

    var stock = parseInt(box.getAttribute('data-stock') || '0', 10);
    var soldOut = !(stock > 0);

    function bindAdd(buttonId, type, priceAttr) {
      var button = document.getElementById(buttonId);
      if (!button) return;

      if (soldOut) {
        button.disabled = true;
        button.classList.add('opacity-50', 'cursor-not-allowed');
        var label = button.querySelector('span');
        if (label) label.textContent = 'Tạm hết';
        return;
      }

      button.addEventListener('click', async function () {
        var productId = box.getAttribute('data-product-id') || '';
        var sku = box.getAttribute('data-sku') || '';
        var name = box.getAttribute('data-product-name') || '';
        var image = box.getAttribute('data-product-image') || '';
        var url = box.getAttribute('data-product-url') || window.location.pathname;
        var price = parseInt(box.getAttribute(priceAttr) || '0', 10);

        if (!productId || !siteId) {
          showToast('Không xác định được sản phẩm.', 'error');
          return;
        }

        selectOption(type);
        var originalHtml = button.innerHTML;
        button.disabled = true;
        button.innerHTML = '<span>Đang thêm vào giỏ…</span>';

        try {
          var data = await apiRequest(apiBase() + '/cart/items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              product_id: productId,
              sku: sku,
              quantity: qty,
              type: type,
              price: price,
              name: name,
              image: image,
              url: url
            })
          });
          updateBadge(data.item_count || 0);
          window.location.href = cartUrl;
        } catch (err) {
          showToast(err.message || 'Không thể thêm vào giỏ hàng.', 'error');
          button.disabled = false;
          button.innerHTML = originalHtml;
        }
      });
    }

    bindAdd('bp-btn-rent', 'rent', 'data-deposit-price');
    bindAdd('bp-btn-buy', 'buy', 'data-buy-price');

    var calc = document.getElementById('bp-btn-calc');
    if (calc) {
      calc.addEventListener('click', function () {
        window.location.href = storefrontPath(siteId, 'calculator');
      });
    }

    var backBtn = document.getElementById('bp-btn-back');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        if (window.history.length > 1) {
          window.history.back();
          return;
        }
        window.location.href = storefrontPath(siteId, 'catalog');
      });
    }

    var shareBtn = document.getElementById('bp-btn-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var url = window.location.href;
        var label = shareBtn.querySelector('span');
        if (navigator.share) {
          navigator.share({ title: document.title, url: url }).catch(function () {});
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () {
            if (label) {
              var prev = label.textContent;
              label.textContent = 'Đã sao chép';
              setTimeout(function () { label.textContent = prev; }, 2000);
            }
          }).catch(function () {});
        }
      });
    }

    // Used-book photo gallery: click a thumbnail to swap the main image.
    var galleryMain = document.querySelector('[data-bp-gallery-main]');
    var galleryCounter = document.querySelector('[data-bp-gallery-counter]');
    var galleryThumbs = document.querySelectorAll('[data-bp-gallery-src]');
    if (galleryMain && galleryThumbs.length) {
      galleryThumbs.forEach(function (thumb) {
        thumb.addEventListener('click', function () {
          var src = thumb.getAttribute('data-bp-gallery-src');
          if (!src) return;
          galleryMain.setAttribute('src', src);
          if (galleryCounter) {
            galleryCounter.textContent = (thumb.getAttribute('data-bp-gallery-index') || '1') + ' / ' + galleryThumbs.length;
          }
          galleryThumbs.forEach(function (el) {
            el.classList.toggle('is-active', el === thumb);
          });
        });
      });
    }
  }

  // ── 2. BOOKPRESS CART PAGE (/cart) ───────────────────────────────────
  var cartPage = document.getElementById('bp-cart-page');
  if (cartPage) {
    var cartSiteId = cartPage.getAttribute('data-site-id') || currentSiteId;
    var catalogUrl = cartPage.getAttribute('data-catalog-url') || storefrontPath(cartSiteId, 'catalog');
    var checkoutUrl = cartPage.getAttribute('data-checkout-url') || storefrontPath(cartSiteId, 'checkout');
    var cartContainer = document.getElementById('bp-cart-content');

    function renderCartPage(data) {
      if (!cartContainer) return;
      var items = (data.cart && Array.isArray(data.cart.items)) ? data.cart.items : [];
      var count = Number(data.item_count || 0);
      var subtotal = Number(data.subtotal || 0);
      var rentCount = Number(data.rent_count || 0);
      var rentalFeeTotal = Number(data.rental_fee_total || 0);
      var refundTotal = Number(data.refund_total || 0);
      var total = Number(data.total || 0);
      updateBadge(count);

      if (items.length === 0) {
        cartContainer.innerHTML =
          '<div class="bg-white rounded-3xl border border-[#DDD9CE] shadow-sm p-8 sm:p-12 text-center space-y-4">' +
            '<div class="w-16 h-16 rounded-2xl bg-[#FAF0ED] text-[#E05A38] flex items-center justify-center mx-auto">' +
              '<svg class="w-8 h-8" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
            '</div>' +
            '<h2 class="font-serif text-2xl font-bold text-[#1C1C1E]">Giỏ hàng BookPress đang trống</h2>' +
            '<p class="text-xs sm:text-sm text-[#706D65] max-w-md mx-auto">Hãy khám phá tủ sách và chọn mua hoặc thuê sách 45 ngày với phí theo giá từng cuốn.</p>' +
            '<a href="' + escapeHtml(catalogUrl) + '" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E05A38] hover:bg-[#c94d2d] text-white text-sm font-semibold transition-colors shadow-sm">Khám phá tủ sách</a>' +
          '</div>';
        return;
      }

      var linesHtml = items.map(function (item) {
        var key = escapeHtml(item.item_key || '');
        var title = escapeHtml(item.name || 'Sách');
        var sku = escapeHtml(item.sku || item.product_id || '');
        var cover = escapeHtml(item.image || DEFAULT_COVER);
        var url = escapeHtml(item.url || catalogUrl);
        var itemQty = Math.max(1, Number(item.quantity || 1));
        var unitPrice = Number(item.price || 0);
        var isRent = item.type === 'rent';
        var badge = isRent
          ? '<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FAF0ED] text-[#E05A38] border border-[#F2DACF] text-[10px] font-bold">Thuê 45 ngày · cọc</span>'
          : '<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-[#F5F3EC] text-[#1C1C1E] border border-[#DDD9CE] text-[10px] font-bold">Mua sở hữu</span>';

        return '<div class="p-4 sm:p-5 flex gap-4 items-start border-b border-[#F0EFEA] last:border-b-0">' +
          '<a href="' + url + '" class="w-16 aspect-[3/4] rounded-xl overflow-hidden bg-[#F5F3EC] border border-[#DDD9CE] shrink-0 block">' +
            '<img src="' + cover + '" alt="' + title + '" class="w-full h-full object-cover" />' +
          '</a>' +
          '<div class="flex-1 min-w-0 space-y-2">' +
            '<div class="flex items-start justify-between gap-3">' +
              '<div class="min-w-0 space-y-1">' +
                '<a href="' + url + '" class="font-serif text-sm sm:text-base font-bold text-[#1C1C1E] hover:text-[#E05A38] line-clamp-2 transition-colors">' + title + '</a>' +
                '<div class="flex flex-wrap items-center gap-2">' + badge + '<span class="text-[11px] font-mono text-[#8C877D]">#' + sku + '</span></div>' +
              '</div>' +
              '<div class="text-right shrink-0">' +
                '<div class="font-mono text-sm sm:text-base font-bold text-[#1C1C1E]">' + formatVnd(unitPrice * itemQty) + '</div>' +
                '<div class="font-mono text-[11px] text-[#8C877D]">' + formatVnd(unitPrice) + (isRent ? ' tiền cọc' : ' / cuốn') + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="flex items-center justify-between pt-1">' +
              '<div class="inline-flex items-center border border-[#DDD9CE] rounded-xl bg-[#FAF9F5] p-0.5">' +
                '<button type="button" data-bp-cart-qty="-1" data-item-key="' + key + '" data-next-qty="' + (itemQty - 1) + '" class="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center font-mono font-bold text-sm text-[#1C1C1E] cursor-pointer">-</button>' +
                '<span class="w-8 text-center font-mono text-xs font-bold text-[#1C1C1E]">' + itemQty + '</span>' +
                '<button type="button" data-bp-cart-qty="1" data-item-key="' + key + '" data-next-qty="' + (itemQty + 1) + '" class="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center font-mono font-bold text-sm text-[#1C1C1E] cursor-pointer">+</button>' +
              '</div>' +
              '<button type="button" data-bp-cart-remove="' + key + '" class="text-xs font-semibold text-rose-800 hover:underline px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer">Xoá</button>' +
            '</div>' +
          '</div>' +
        '</div>';
      }).join('');

      var feeRow = rentCount > 0
        ? '<div class="flex justify-between text-xs text-[#706D65]"><span>Phí thuê 45 ngày (trừ vào cọc khi trả sách):</span><span class="font-mono font-semibold text-[#1C1C1E]">' + formatVnd(rentalFeeTotal) + '</span></div>' +
          '<div class="flex justify-between text-xs text-emerald-700"><span>Hoàn lại khi trả sách (dự kiến):</span><span class="font-mono font-semibold">' + formatVnd(refundTotal) + '</span></div>'
        : '';

      cartContainer.innerHTML =
        '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">' +
          '<div class="lg:col-span-8 bg-white rounded-2xl border border-[#DDD9CE] shadow-sm overflow-hidden">' +
            '<div class="px-5 py-4 border-b border-[#F0EFEA] flex items-center justify-between">' +
              '<h2 class="font-serif text-lg font-bold text-[#1C1C1E]">Sách trong giỏ (' + count + ' cuốn)</h2>' +
              '<a href="' + escapeHtml(catalogUrl) + '" class="text-xs font-semibold text-[#E05A38] hover:underline">+ Chọn thêm sách</a>' +
            '</div>' +
            '<div>' + linesHtml + '</div>' +
          '</div>' +
          '<div class="lg:col-span-4 bg-white rounded-2xl border border-[#DDD9CE] shadow-sm p-6 space-y-4 sticky top-24">' +
            '<h3 class="font-serif text-base font-bold text-[#1C1C1E]">Tóm tắt giỏ hàng</h3>' +
            '<div class="space-y-2.5 text-xs">' +
              '<div class="flex justify-between text-[#5A574F]"><span>Tạm tính (' + count + ' cuốn):</span><span class="font-mono font-semibold text-[#1C1C1E]">' + formatVnd(subtotal) + '</span></div>' +
              feeRow +
              '<div class="flex justify-between text-[#5A574F]"><span>Phí vận chuyển:</span><span class="font-semibold text-emerald-700">Miễn phí</span></div>' +
              '<div class="pt-3 border-t border-[#F0EFEA] flex justify-between items-center">' +
                '<span class="font-bold text-sm text-[#1C1C1E]">Tổng thanh toán:</span>' +
                '<span class="font-mono text-xl font-bold text-[#E05A38]">' + formatVnd(total) + '</span>' +
              '</div>' +
            '</div>' +
            '<a href="' + escapeHtml(checkoutUrl) + '" class="w-full py-3 px-5 rounded-xl bg-[#E05A38] hover:bg-[#c94d2d] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-sm">Tiến hành thanh toán</a>' +
            '<a href="' + escapeHtml(catalogUrl) + '" class="w-full py-2.5 px-4 rounded-xl border border-[#DDD9CE] hover:border-[#1C1C1E] text-[#1C1C1E] text-xs font-semibold flex items-center justify-center transition-colors">Tiếp tục xem sách</a>' +
          '</div>' +
        '</div>';
    }

    function refreshCartPage() {
      apiRequest(apiBase() + '/cart')
        .then(renderCartPage)
        .catch(function (err) {
          if (cartContainer) {
            cartContainer.innerHTML = '<div class="p-6 bg-white rounded-2xl border border-rose-200 text-rose-800 text-sm">' + escapeHtml(err.message) + '</div>';
          }
        });
    }

    cartPage.addEventListener('click', async function (e) {
      var target = e.target;
      var qtyBtn = target.closest('[data-bp-cart-qty]');
      if (qtyBtn) {
        var key = qtyBtn.getAttribute('data-item-key') || '';
        var nextQty = parseInt(qtyBtn.getAttribute('data-next-qty') || '0', 10);
        try {
          var data = await apiRequest(apiBase() + '/cart/items/' + encodeURIComponent(key), {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: nextQty })
          });
          renderCartPage(data);
        } catch (err) {
          showToast(err.message || 'Không thể cập nhật số lượng.', 'error');
        }
        return;
      }

      var rmBtn = target.closest('[data-bp-cart-remove]');
      if (rmBtn) {
        var rmKey = rmBtn.getAttribute('data-bp-cart-remove') || '';
        try {
          var rmData = await apiRequest(apiBase() + '/cart/items/' + encodeURIComponent(rmKey), {
            method: 'DELETE'
          });
          renderCartPage(rmData);
          showToast('Đã xoá sách khỏi giỏ hàng.', 'info');
        } catch (err) {
          showToast(err.message || 'Không thể xoá sản phẩm.', 'error');
        }
      }
    });

    refreshCartPage();
  }

  // ── 3. BOOKPRESS CHECKOUT PAGE (/checkout) ───────────────────────────
  var checkoutPage = document.getElementById('bp-checkout-page');
  if (checkoutPage) {
    var ckSiteId = checkoutPage.getAttribute('data-site-id') || currentSiteId;
    var ckCartUrl = checkoutPage.getAttribute('data-cart-url') || storefrontPath(ckSiteId, 'cart');
    var ckCatalogUrl = checkoutPage.getAttribute('data-catalog-url') || storefrontPath(ckSiteId, 'catalog');
    var ckBody = document.getElementById('bp-checkout-content');
    var selectedPayment = 'cod';

    function renderCheckoutEmpty() {
      if (!ckBody) return;
      ckBody.innerHTML =
        '<div class="bg-white rounded-3xl border border-[#DDD9CE] shadow-sm p-8 sm:p-12 text-center space-y-4">' +
          '<h2 class="font-serif text-2xl font-bold text-[#1C1C1E]">Giỏ hàng của bạn đang trống</h2>' +
          '<p class="text-xs sm:text-sm text-[#706D65]">Vui lòng chọn sách trước khi thanh toán.</p>' +
          '<a href="' + escapeHtml(ckCatalogUrl) + '" class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#E05A38] hover:bg-[#c94d2d] text-white text-sm font-semibold">Quay lại tủ sách</a>' +
        '</div>';
    }

    function renderCheckoutForm(data) {
      if (!ckBody) return;
      var items = (data.cart && Array.isArray(data.cart.items)) ? data.cart.items : [];
      var count = Number(data.item_count || 0);
      var subtotal = Number(data.subtotal || 0);
      var rentCount = Number(data.rent_count || 0);
      var rentalFeeTotal = Number(data.rental_fee_total || 0);
      var refundTotal = Number(data.refund_total || 0);
      var total = Number(data.total || 0);
      updateBadge(count);

      if (items.length === 0) {
        renderCheckoutEmpty();
        return;
      }

      var itemsHtml = items.map(function (item) {
        var title = escapeHtml(item.name || 'Sách');
        var cover = escapeHtml(item.image || DEFAULT_COVER);
        var itemQty = Math.max(1, Number(item.quantity || 1));
        var unitPrice = Number(item.price || 0);
        var modeText = item.type === 'rent' ? 'Thuê 45 ngày · cọc' : 'Mua sở hữu';

        return '<div class="flex items-center justify-between gap-4 py-3 border-b border-[#F0EFEA] last:border-b-0">' +
          '<div class="flex items-center gap-3 min-w-0">' +
            '<img class="w-10 h-14 object-cover rounded-lg bg-[#F5F3EC] border border-[#DDD9CE] shrink-0" src="' + cover + '" alt="' + title + '" />' +
            '<div class="min-w-0">' +
              '<div class="font-semibold text-sm text-[#1C1C1E] line-clamp-1">' + title + '</div>' +
              '<div class="text-[11px] text-[#706D65]">' + modeText + ' · SL: ' + itemQty + '</div>' +
            '</div>' +
          '</div>' +
          '<div class="font-mono font-semibold text-sm text-[#1C1C1E] shrink-0">' + formatVnd(unitPrice * itemQty) + '</div>' +
        '</div>';
      }).join('');

      var rentFeeRow = rentCount > 0
        ? '<div class="flex justify-between text-xs"><span class="text-[#706D65]">Phí thuê 45 ngày (trừ vào cọc khi trả sách):</span><span class="font-mono font-bold text-[#E05A38]">' + formatVnd(rentalFeeTotal) + '</span></div>' +
          '<div class="flex justify-between text-xs"><span class="text-emerald-700">Hoàn lại khi trả sách (dự kiến):</span><span class="font-mono font-bold text-emerald-700">' + formatVnd(refundTotal) + '</span></div>'
        : '';

      ckBody.innerHTML =
        '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">' +
          '<form id="bp-checkout-form" class="lg:col-span-7 bg-white rounded-2xl border border-[#DDD9CE] shadow-sm p-6 sm:p-8 space-y-6">' +
            '<div class="flex items-center justify-between pb-4 border-b border-[#F0EFEA]">' +
              '<h2 class="font-serif text-lg font-bold text-[#1C1C1E]">Sách trong đơn hàng</h2>' +
              '<span class="font-mono text-sm font-bold text-[#E05A38]">' + count + ' cuốn</span>' +
            '</div>' +
            '<div>' + itemsHtml + '</div>' +
            '<div class="space-y-4 pt-2 border-t border-[#F0EFEA]">' +
              '<h3 class="font-serif text-base font-bold text-[#1C1C1E]">Thông tin người nhận</h3>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<label class="block space-y-1">' +
                  '<span class="text-xs font-semibold text-[#4A4A4A]">Họ tên <span class="text-[#E05A38]">*</span></span>' +
                  '<input type="text" name="name" required maxlength="255" placeholder="Nguyễn Văn A" class="w-full px-3 py-2.5 rounded-xl border border-[#DDD9CE] text-sm focus:outline-none focus:border-[#E05A38]" />' +
                '</label>' +
                '<label class="block space-y-1">' +
                  '<span class="text-xs font-semibold text-[#4A4A4A]">Số điện thoại <span class="text-[#E05A38]">*</span></span>' +
                  '<input type="tel" name="phone" required maxlength="20" placeholder="0901 234 567" class="w-full px-3 py-2.5 rounded-xl border border-[#DDD9CE] text-sm focus:outline-none focus:border-[#E05A38]" />' +
                '</label>' +
              '</div>' +
              '<label class="block space-y-1">' +
                '<span class="text-xs font-semibold text-[#4A4A4A]">Địa chỉ nhận sách <span class="text-[#E05A38]">*</span></span>' +
                '<input type="text" name="address" required maxlength="500" placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" class="w-full px-3 py-2.5 rounded-xl border border-[#DDD9CE] text-sm focus:outline-none focus:border-[#E05A38]" />' +
              '</label>' +
              '<label class="block space-y-1">' +
                '<span class="text-xs font-semibold text-[#4A4A4A]">Ghi chú đơn hàng</span>' +
                '<textarea name="note" rows="2" maxlength="500" placeholder="Giờ giao hàng, lưu ý đóng gói..." class="w-full px-3 py-2.5 rounded-xl border border-[#DDD9CE] text-sm focus:outline-none focus:border-[#E05A38] resize-none"></textarea>' +
              '</label>' +
            '</div>' +
            '<div class="space-y-2 pt-2 border-t border-[#F0EFEA]">' +
              '<h3 class="font-serif text-base font-bold text-[#1C1C1E]">Phương thức thanh toán</h3>' +
              '<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">' +
                '<button type="button" data-bp-payment="cod" class="p-3 rounded-xl border-2 border-[#E05A38] bg-[#FAF0ED]/40 text-left cursor-pointer">' +
                  '<div class="text-xs font-bold text-[#1C1C1E]">Thanh toán khi nhận hàng (COD)</div>' +
                  '<div class="text-[11px] text-[#706D65] mt-0.5">Kiểm tra sách trước khi thanh toán</div>' +
                '</button>' +
                '<button type="button" data-bp-payment="bank_transfer" class="p-3 rounded-xl border-2 border-[#E8E6DF] bg-white text-left cursor-pointer">' +
                  '<div class="text-xs font-bold text-[#1C1C1E]">Chuyển khoản ngân hàng</div>' +
                  '<div class="text-[11px] text-[#706D65] mt-0.5">Xác nhận nhanh trong 2 giờ</div>' +
                '</button>' +
              '</div>' +
            '</div>' +
            '<div id="bp-checkout-error" class="hidden p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold"></div>' +
          '</form>' +
          '<div class="lg:col-span-5 bg-white rounded-2xl border border-[#DDD9CE] shadow-sm p-6 sm:p-8 sticky top-24 space-y-6">' +
            '<div>' +
              '<h3 class="font-serif text-base font-bold text-[#1C1C1E]">Tóm tắt đơn hàng</h3>' +
              '<div class="mt-3 space-y-2.5 text-xs">' +
                '<div class="flex justify-between"><span class="text-[#5A574F]">Tạm tính (' + count + ' cuốn):</span><span class="font-mono font-semibold text-[#1C1C1E]">' + formatVnd(subtotal) + '</span></div>' +
                rentFeeRow +
                '<div class="flex justify-between"><span class="text-[#5A574F]">Phí giao hàng:</span><span class="font-semibold text-emerald-700">Miễn phí</span></div>' +
                '<div class="flex justify-between pt-3 border-t border-[#F0EFEA]"><span class="font-bold text-sm text-[#1C1C1E]">Tổng cộng:</span><span class="font-mono text-lg font-bold text-[#E05A38]">' + formatVnd(total) + '</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs text-amber-900">' +
              '<div class="font-bold text-[11px] uppercase tracking-wider">Cam kết</div>' +
              '<p>Hoàn cọc thuê sách 100% trong vòng 24h sau khi kho nhận lại sách nguyên vẹn.</p>' +
            '</div>' +
            '<button type="submit" form="bp-checkout-form" id="bp-checkout-submit" class="w-full py-3.5 bg-[#E05A38] hover:bg-[#c94d2d] text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer">Xác nhận đặt hàng</button>' +
            '<a href="' + escapeHtml(ckCartUrl) + '" class="block text-center text-xs font-semibold text-[#706D65] hover:text-[#1C1C1E]">← Quay lại giỏ hàng</a>' +
          '</div>' +
        '</div>';

      var formEl = document.getElementById('bp-checkout-form');
      if (formEl) {
        formEl.addEventListener('submit', async function (e) {
          e.preventDefault();
          var errBox = document.getElementById('bp-checkout-error');
          var submitBtn = document.getElementById('bp-checkout-submit');
          if (errBox) errBox.classList.add('hidden');
          if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Đang tạo đơn hàng…';
          }

          var fd = new FormData(formEl);
          try {
            var resData = await apiRequest(apiBase() + '/checkout', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: fd.get('name') || '',
                phone: fd.get('phone') || '',
                address: fd.get('address') || '',
                note: fd.get('note') || '',
                payment_method: selectedPayment
              })
            });
            updateBadge(0);
            var order = resData.order || {};
            ckBody.innerHTML =
              '<div class="bg-white rounded-3xl border border-[#DDD9CE] shadow-sm p-8 sm:p-12 text-center space-y-5">' +
                '<div class="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">' +
                  '<svg class="w-8 h-8" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>' +
                '</div>' +
                '<div class="space-y-2">' +
                  '<span class="inline-block px-3 py-1 rounded-full bg-[#FAF0ED] text-[#E05A38] font-mono text-xs font-bold">Mã đơn: ' + escapeHtml(order.code || '') + '</span>' +
                  '<h2 class="font-serif text-2xl sm:text-3xl font-bold text-[#1C1C1E]">Đặt hàng thành công!</h2>' +
                  '<p class="text-xs sm:text-sm text-[#706D65] max-w-md mx-auto">Cảm ơn <strong>' + escapeHtml(order.customer_name || '') + '</strong>. Đơn hàng trị giá <strong class="text-[#1C1C1E] font-mono">' + formatVnd(order.total || 0) + '</strong> đang được xử lý.</p>' +
                '</div>' +
                '<div class="flex flex-wrap items-center justify-center gap-3 pt-2">' +
                  '<a href="' + escapeHtml(ckCatalogUrl) + '" class="px-6 py-3 rounded-xl bg-[#E05A38] hover:bg-[#c94d2d] text-white text-sm font-semibold">Tiếp tục mua sách</a>' +
                  '<a href="' + escapeHtml(storefrontPath(ckSiteId, '')) + '" class="px-6 py-3 rounded-xl border border-[#DDD9CE] hover:border-[#1C1C1E] text-[#1C1C1E] text-sm font-semibold">Về trang chủ cửa hàng</a>' +
                '</div>' +
              '</div>';
          } catch (err) {
            if (errBox) {
              errBox.textContent = err.message || 'Không thể đặt hàng, vui lòng thử lại.';
              errBox.classList.remove('hidden');
            }
            if (submitBtn) {
              submitBtn.disabled = false;
              submitBtn.textContent = 'Xác nhận đặt hàng';
            }
          }
        });
      }
    }

    checkoutPage.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-bp-payment]');
      if (!btn) return;
      selectedPayment = btn.getAttribute('data-bp-payment') || 'cod';
      checkoutPage.querySelectorAll('[data-bp-payment]').forEach(function (el) {
        var active = el.getAttribute('data-bp-payment') === selectedPayment;
        el.classList.toggle('border-[#E05A38]', active);
        el.classList.toggle('bg-[#FAF0ED]/40', active);
        el.classList.toggle('border-[#E8E6DF]', !active);
        el.classList.toggle('bg-white', !active);
      });
    });

    apiRequest(apiBase() + '/cart')
      .then(renderCheckoutForm)
      .catch(function (err) {
        if (ckBody) {
          ckBody.innerHTML = '<div class="p-6 bg-white rounded-2xl border border-rose-200 text-rose-800 text-sm">' + escapeHtml(err.message) + '</div>';
        }
      });
  }

  // ── CALCULATOR PAGE ─────────────────────────────────────────────────
  var calcPriceRange = document.getElementById('calc-price-range');
  if (calcPriceRange) {
    var RENTAL_DAYS = 45;
    var FEE_RATE = 0.20;
    var MIN_FEE = 5000;
    var MAX_FEE_RATE = 0.40;
    var MIN_RISK_FACTOR = 0.80;
    var MAX_RISK_FACTOR = 1.20;

    var calcPriceDisplay = document.getElementById('calc-price-display');
    var calcQtyDisplay = document.getElementById('calc-qty-display');
    var calcQtyButtons = document.querySelectorAll('[data-calc-qty]');
    var calcConditionButtons = document.querySelectorAll('[data-calc-condition]');
    var calcDepositTotal = document.getElementById('calc-deposit-total');
    var calcFeeTotal = document.getElementById('calc-fee-total');
    var calcRefundTotal = document.getElementById('calc-refund-total');
    var calcQtyLabel = document.getElementById('calc-qty-label');
    var calcFeeQty = document.getElementById('calc-fee-qty');
    var calcDailyCost = document.getElementById('calc-daily-cost');
    var calcSavingsNote = document.getElementById('calc-savings-note');
    var calcBack = document.getElementById('calc-back');

    var calcState = {
      price: parseInt(calcPriceRange.value || '90000', 10),
      qty: 2,
      condition: 'normal'
    };

    function calcRoundThousand(amount) {
      return Math.round(amount / 1000) * 1000;
    }

    // Mirrors RentalPricing::quote() with default options.
    function quoteRental(price, quantity, condition) {
      var p = Math.max(0, price);
      var qty = Math.max(1, quantity);

      if (p === 0) {
        return { price: 0, quantity: qty, fee: 0, feePerBook: 0, deposit: 0, refund: 0 };
      }

      var cap = p * MAX_FEE_RATE;
      var rawBase = Math.min(Math.max(p * FEE_RATE, MIN_FEE), cap);
      var baseFee = Math.min(calcRoundThousand(rawBase), cap);
      var feeByDays = Math.max(MIN_FEE, baseFee);

      var risk = 1.0;
      if (condition === 'like_new') {
        risk *= 1.10;
      } else if (condition === 'worn') {
        risk *= 0.90;
      }
      if (qty >= 2) {
        risk *= Math.max(0.80, 1.0 - 0.10 * qty);
      }
      risk = Math.min(Math.max(risk, MIN_RISK_FACTOR), MAX_RISK_FACTOR);

      var feePerBook = feeByDays * risk;
      feePerBook = Math.min(Math.max(feePerBook, MIN_FEE), cap);
      if (cap < MIN_FEE) feePerBook = cap;
      feePerBook = Math.min(calcRoundThousand(feePerBook), cap);
      feePerBook = Math.round(feePerBook);

      var feeTotal = feePerBook * qty;
      var deposit = Math.round(p) * qty;

      return {
        price: p,
        quantity: qty,
        fee: feeTotal,
        feePerBook: feePerBook,
        deposit: deposit,
        refund: Math.max(0, deposit - feeTotal)
      };
    }

    function updateCalculator() {
      var quote = quoteRental(calcState.price, calcState.qty, calcState.condition);

      if (calcPriceDisplay) calcPriceDisplay.textContent = formatVnd(calcState.price);
      if (calcQtyDisplay) calcQtyDisplay.textContent = calcState.qty + ' cuốn';
      if (calcDepositTotal) calcDepositTotal.textContent = formatVnd(quote.deposit);
      if (calcFeeTotal) calcFeeTotal.textContent = '- ' + formatVnd(quote.fee);
      if (calcRefundTotal) calcRefundTotal.textContent = formatVnd(quote.refund);
      if (calcQtyLabel) calcQtyLabel.textContent = calcState.qty + ' cuốn';
      if (calcFeeQty) calcFeeQty.textContent = String(calcState.qty);
      if (calcDailyCost) {
        calcDailyCost.textContent = '~ ' + Math.round(quote.feePerBook / RENTAL_DAYS).toLocaleString('vi-VN') + '₫ / ngày / cuốn';
      }
      if (calcSavingsNote && quote.price > 0) {
        var savedPercent = Math.max(0, Math.round((1 - quote.feePerBook / quote.price) * 100));
        calcSavingsNote.textContent = 'Rẻ hơn khoảng ' + savedPercent + '% so với mua sách mới.';
      }
    }

    function setActiveButton(button, active, activeClasses, inactiveClasses) {
      activeClasses.forEach(function (cls) { button.classList.toggle(cls, active); });
      inactiveClasses.forEach(function (cls) { button.classList.toggle(cls, !active); });
    }

    calcPriceRange.addEventListener('input', function () {
      calcState.price = parseInt(calcPriceRange.value || '0', 10);
      updateCalculator();
    });

    calcQtyButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        calcState.qty = parseInt(button.getAttribute('data-calc-qty') || '1', 10);
        calcQtyButtons.forEach(function (btn) {
          setActiveButton(
            btn,
            btn === button,
            ['bg-[#1C1C1E]', 'text-white', 'border-[#1C1C1E]', 'shadow-2xs'],
            ['bg-[#FAF9F5]', 'hover:bg-[#EFECE6]', 'border-[#DDD9CE]', 'text-[#4A4A4A]']
          );
        });
        updateCalculator();
      });
    });

    calcConditionButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        calcState.condition = button.getAttribute('data-calc-condition') || 'normal';
        calcConditionButtons.forEach(function (btn) {
          setActiveButton(
            btn,
            btn === button,
            ['border-emerald-600', 'bg-emerald-50/70', 'text-emerald-950', 'font-semibold'],
            ['border-[#E8E6DF]', 'bg-white', 'text-[#706D65]']
          );
        });
        updateCalculator();
      });
    });

    if (calcBack) {
      calcBack.addEventListener('click', function () {
        if (window.history.length > 1) {
          window.history.back();
          return;
        }
        window.location.href = '/catalog';
      });
    }

    updateCalculator();
  }
})();
