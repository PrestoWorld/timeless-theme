(function () {
  'use strict';

  // Auto-submit catalog/home sort forms without inline event handlers (CSP-safe).
  document.querySelectorAll('select[data-bp-sort]').forEach(function (select) {
    select.addEventListener('change', function () {
      if (select.form) {
        select.form.submit();
      }
    });
  });

  var box = document.getElementById('bp-cart-actions');
  if (!box) {
    return;
  }

  var form = document.getElementById('bp-add-form');
  var qtyLabel = document.getElementById('bp-qty');
  var formQty = document.getElementById('bp-form-qty');
  var formPrice = document.getElementById('bp-form-price');
  var formType = document.getElementById('bp-form-type');
  var siteId = box.getAttribute('data-site-id') || '';
  var qty = 1;

  function setQty(next) {
    qty = Math.min(99, Math.max(1, next));
    if (qtyLabel) qtyLabel.textContent = String(qty);
    if (formQty) formQty.value = String(qty);
  }

  var inc = document.getElementById('bp-qty-inc');
  var dec = document.getElementById('bp-qty-dec');
  if (inc) {
    inc.addEventListener('click', function () {
      setQty(qty + 1);
    });
  }
  if (dec) {
    dec.addEventListener('click', function () {
      setQty(qty - 1);
    });
  }

  // Toggle active purchase/rent option card highlight.
  var optionCards = document.querySelectorAll('[data-bp-option]');
  function selectOption(mode) {
    optionCards.forEach(function (card) {
      var isSelected = card.getAttribute('data-bp-option') === mode;
      card.classList.toggle('border-[#E05A38]', isSelected);
      card.classList.toggle('bg-[#FAF0ED]/40', isSelected);
      card.classList.toggle('shadow-xs', isSelected);
      card.classList.toggle('border-[#E8E6DF]', !isSelected);
      card.classList.toggle('bg-white', !isSelected);
    });
  }
  optionCards.forEach(function (card) {
    card.addEventListener('click', function () {
      var mode = card.getAttribute('data-bp-option');
      if (mode) {
        selectOption(mode);
      }
    });
  });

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

    button.addEventListener('click', function () {
      if (!form || !formPrice || !formType) return;
      selectOption(type);
      formType.value = type;
      formPrice.value = box.getAttribute(priceAttr) || '0';
      if (formQty) formQty.value = String(qty);
      form.submit();
    });
  }

  bindAdd('bp-btn-rent', 'rent', 'data-deposit-price');
  bindAdd('bp-btn-buy', 'buy', 'data-buy-price');

  var calc = document.getElementById('bp-btn-calc');
  if (calc) {
    calc.addEventListener('click', function () {
      window.location.href = '/bookpress/' + encodeURIComponent(siteId) + '/calculator';
    });
  }

  var backBtn = document.getElementById('bp-btn-back');
  if (backBtn) {
    backBtn.addEventListener('click', function () {
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      window.location.href = '/bookpress/' + encodeURIComponent(siteId) + '/catalog';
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
            setTimeout(function () {
              label.textContent = prev;
            }, 2000);
          }
        }).catch(function () {});
      }
    });
  }
})();
