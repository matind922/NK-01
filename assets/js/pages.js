/* Page-specific logic */
(function () {
  "use strict";
  const ST = window.ST;
  if (!ST) return;
  const { $, $$, products, categories, brand, getProduct, getCategory, productUrl, categoryUrl,
    formatPrice, toman, escapeHTML, getParam, setParams, debounce, stockBadge, stockLabel,
    addToCart, updateCartQty, removeFromCart, getCart, cartTotal, cartCount,
    getWishlist, toggleWishlist, isWished, bindProductCardActions, productCard,
    registerUser, loginUser, isLoggedIn, currentUser, getProfile, saveProfile,
    getOrders, placeOrder, getOrderById, statusMeta, formatOrderStatus,
    getAddresses, upsertAddress, deleteAddress, setDefaultAddress, getDefaultAddress,
    getTickets, createTicket, replyTicket, closeTicket, ticketStatusMeta,
    saveContactMessage, showToast, fmtDate, fmtDateTime, getInitials,
    getNotifications, saveNotifications, changePassword, STORAGE, KEYS, normalizeEmail, toEnDigits, toFa
  } = ST;

  function money(n){ return toman(n); }

  function initHome() {
    const grid = $("#home-products-grid");
    if (grid) {
      const items = products.filter(p => ["p1","p2","p3","p4"].includes(p.id));
      grid.innerHTML = items.map(productCard).join("");
      bindProductCardActions(grid);
    }
    const latest = $("#home-latest-grid");
    if (latest) {
      const items = products.filter(p => ["p5","p6","p10","p12"].includes(p.id));
      latest.innerHTML = items.map(productCard).join("");
      bindProductCardActions(latest);
    }
    const catGrid = $("#home-categories");
    if (catGrid) {
      catGrid.innerHTML = categories.map(c => `
        <a class="category-card" href="${categoryUrl(c.id)}">
          <div class="category-icon">${ST.categoryIcon(c.icon)}</div>
          <h3>${escapeHTML(c.name)}</h3>
          <p>${escapeHTML(c.desc)}</p>
          <div class="card-meta">
            <span>${toFa(c.count)} کالا</span>
            <span class="arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="m15 18-6-6 6-6"/></svg></span>
          </div>
        </a>`).join("");
    }
  }
  /* ---------- Products listing ---------- */
  function initProducts() {
    const grid = $("#products-grid");
    if (!grid) return;
    const searchInput = $("#filter-search");
    const sortSelect = $("#sort-select");
    const countEl = $("#results-count");
    const emptyEl = $("#products-empty");
    const minPrice = $("#min-price");
    const maxPrice = $("#max-price");
    const applyPrice = $("#apply-price");
    const clearBtn = $("#clear-filters");
    const chipsWrap = $("#active-filters");

    const params = new URLSearchParams(window.location.search);
    let state = {
      q: params.get("q") || "",
      category: params.getAll("category"),
      brand: params.getAll("brand"),
      stock: params.getAll("stock"),
      min: params.get("min") || "",
      max: params.get("max") || "",
      sort: params.get("sort") || "featured"
    };

    if (searchInput) searchInput.value = state.q;
    if (sortSelect) sortSelect.value = state.sort;
    if (minPrice) minPrice.value = state.min;
    if (maxPrice) maxPrice.value = state.max;

    function syncChecks() {
      $$("#filter-category input[type=checkbox]").forEach(i => i.checked = state.category.includes(i.value));
      $$("#filter-brand input[type=checkbox]").forEach(i => i.checked = state.brand.includes(i.value));
      $$("#filter-stock input[type=checkbox]").forEach(i => i.checked = state.stock.includes(i.value));
    }
    syncChecks();

    function readChecks() {
      state.category = $$("#filter-category input:checked").map(i=>i.value);
      state.brand = $$("#filter-brand input:checked").map(i=>i.value);
      state.stock = $$("#filter-stock input:checked").map(i=>i.value);
    }

    function updateURL() {
      const url = new URL(window.location.href);
      url.search = "";
      if (state.q) url.searchParams.set("q", state.q);
      state.category.forEach(v => url.searchParams.append("category", v));
      state.brand.forEach(v => url.searchParams.append("brand", v));
      state.stock.forEach(v => url.searchParams.append("stock", v));
      if (state.min) url.searchParams.set("min", state.min);
      if (state.max) url.searchParams.set("max", state.max);
      if (state.sort && state.sort !== "featured") url.searchParams.set("sort", state.sort);
      window.history.replaceState({}, "", url);
    }

    function apply() {
      readChecks();
      let list = [...products];
      const q = toEnDigits(state.q).trim().toLowerCase();
      if (q) {
        list = list.filter(p => {
          const hay = [p.name, p.brand, p.sku, p.categoryName, p.shortDesc, p.id].join(" ").toLowerCase();
          return hay.includes(q) || toEnDigits(p.sku).toLowerCase().includes(q);
        });
      }
      if (state.category.length) list = list.filter(p => state.category.includes(p.category));
      if (state.brand.length) list = list.filter(p => state.brand.includes(p.brand));
      if (state.stock.length) list = list.filter(p => state.stock.includes(p.stock));
      const min = Number(toEnDigits(state.min)) || 0;
      const max = Number(toEnDigits(state.max)) || 0;
      if (min > 0) list = list.filter(p => p.price >= min);
      if (max > 0) list = list.filter(p => p.price <= max);

      switch (state.sort) {
        case "price-asc": list.sort((a,b)=>a.price-b.price); break;
        case "price-desc": list.sort((a,b)=>b.price-a.price); break;
        case "name": list.sort((a,b)=>a.name.localeCompare(b.name, 'fa')); break;
        case "newest": list.sort((a,b)=> (b.tags?.includes('جدید')?1:0) - (a.tags?.includes('جدید')?1:0)); break;
        default: list.sort((a,b)=> (b.tags?.includes('پرفروش')?1:0) - (a.tags?.includes('پرفروش')?1:0));
      }

      grid.innerHTML = list.map(productCard).join("");
      bindProductCardActions(grid);
      if (countEl) countEl.textContent = `نمایش ${toFa(list.length)} کالا از ${toFa(products.length)} کالا`;
      if (emptyEl) emptyEl.style.display = list.length ? "none" : "block";
      renderChips();
      updateURL();
    }

    function renderChips() {
      if (!chipsWrap) return;
      const chips = [];
      if (state.q) chips.push({type:'q', label:`جستجو: ${state.q}`});
      state.category.forEach(id => { const c=getCategory(id); if(c) chips.push({type:'category', value:id, label:c.name}); });
      state.brand.forEach(b => chips.push({type:'brand', value:b, label:b}));
      state.stock.forEach(s => chips.push({type:'stock', value:s, label: stockLabel(s)}));
      if (state.min) chips.push({type:'min', label:`از ${toFa(Number(state.min).toLocaleString('en-US'))} تومان`});
      if (state.max) chips.push({type:'max', label:`تا ${toFa(Number(state.max).toLocaleString('en-US'))} تومان`});
      if (!chips.length) { chipsWrap.innerHTML = ""; chipsWrap.style.display="none"; return; }
      chipsWrap.style.display = "flex";
      chipsWrap.innerHTML = chips.map((c,i)=>`<button type="button" class="filter-chip" data-chip='${escapeHTML(JSON.stringify(c))}'>${escapeHTML(c.label)} <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" style="vertical-align:middle"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`).join("");
      chipsWrap.querySelectorAll('.filter-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          const c = JSON.parse(btn.getAttribute('data-chip'));
          if (c.type==='q') state.q = '';
          if (c.type==='category') state.category = state.category.filter(x=>x!==c.value);
          if (c.type==='brand') state.brand = state.brand.filter(x=>x!==c.value);
          if (c.type==='stock') state.stock = state.stock.filter(x=>x!==c.value);
          if (c.type==='min') state.min = '';
          if (c.type==='max') state.max = '';
          if (searchInput) searchInput.value = state.q;
          if (minPrice) minPrice.value = state.min;
          if (maxPrice) maxPrice.value = state.max;
          syncChecks();
          apply();
        });
      });
    }

    $$("#filter-category input, #filter-brand input, #filter-stock input").forEach(i => i.addEventListener('change', apply));
    if (sortSelect) sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; apply(); });
    if (searchInput) searchInput.addEventListener('input', debounce(() => { state.q = searchInput.value.trim(); apply(); }, 300));
    if (applyPrice) applyPrice.addEventListener('click', () => { state.min = minPrice.value.trim(); state.max = maxPrice.value.trim(); apply(); });
    if (clearBtn) clearBtn.addEventListener('click', () => {
      state = { q:"", category:[], brand:[], stock:[], min:"", max:"", sort:"featured" };
      if (searchInput) searchInput.value = "";
      if (minPrice) minPrice.value = "";
      if (maxPrice) maxPrice.value = "";
      if (sortSelect) sortSelect.value = "featured";
      syncChecks();
      apply();
    });

    apply();
  }
  /* ---------- Product detail ---------- */
  function initProduct() {
    const wrap = $("#product-detail");
    if (!wrap) return;
    const id = getParam("id");
    const p = getProduct(id) || products[0];
    if (!p) { wrap.innerHTML = '<div class="empty-state"><h3>محصول یافت نشد</h3><p>محصول مورد نظر در دسترس نیست.</p><a class="btn btn-primary" href="products.html">بازگشت به فروشگاه</a></div>'; return; }

    document.title = p.name + " | صنعت‌تامین";
    const bc = $("#breadcrumb-product");
    if (bc) bc.textContent = p.name;
    const bcCat = $("#breadcrumb-category");
    if (bcCat) { bcCat.textContent = p.categoryName; bcCat.href = categoryUrl(p.category); }

    const stock = p.stock;
    const disabled = stock === "preorder";
    const images = (p.images && p.images.length ? p.images : [p.image]).slice(0,4);
    const specs = (p.specs || []).slice(0,4);

    wrap.innerHTML = `
      <div class="product-layout">
        <div class="product-gallery">
          <div class="gallery-main">
            <img id="main-product-image" src="${p.image}" alt="${escapeHTML(p.name)}">
          </div>
          <div class="gallery-thumbs" id="gallery-thumbs">
            ${images.map((img, idx) => `
              <button type="button" class="gallery-thumb ${idx===0?'active':''}" data-img="${escapeHTML(img)}" aria-label="نمای تصویر ${toFa(idx+1)}">
                <img src="${img}" alt="${escapeHTML(p.name)} - تصویر ${toFa(idx+1)}" loading="lazy">
              </button>`).join("")}
          </div>
        </div>
        <div class="product-info">
          <div class="product-info-top">
            <div class="product-brand">برند: <strong>${escapeHTML(p.brand)}</strong></div>
            ${stockBadge(stock)}
          </div>
          <h1 class="product-title">${escapeHTML(p.name)}</h1>
          <div class="product-sku-row">
            <span class="muted" style="font-size:14px;">کد فنی:</span>
            <span class="sku-pill mono">${escapeHTML(p.sku)}</span>
          </div>
          <p class="product-short-desc">${escapeHTML(p.description || p.shortDesc)}</p>

          <div class="spec-highlights">
            ${specs.map(s => `<div class="spec-highlight"><span class="k">${escapeHTML(s[0])}</span><span class="v">${escapeHTML(s[1])}</span></div>`).join("")}
          </div>

          <div class="purchase-box">
            <div class="purchase-price-row">
              <div>
                <span class="label">قیمت واحد</span>
                <div class="stock-note">${disabled ? 'برای تامین این کالا با کارشناسان فروش هماهنگ کنید.' : `موجودی انبار: ${toFa(p.stockCount)} عدد`}</div>
              </div>
              <div class="price">${p.price ? formatPrice(p.price) : 'استعلام'} <small>${p.price ? 'تومان' : ''}</small></div>
            </div>
            <div class="purchase-actions">
              ${!disabled ? `
              <div class="qty-control" aria-label="انتخاب تعداد">
                <button type="button" class="qty-btn" id="qty-plus" aria-label="افزایش تعداد">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
                </button>
                <span class="qty-value" id="qty-value">۱</span>
                <button type="button" class="qty-btn" id="qty-minus" aria-label="کاهش تعداد">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14"/></svg>
                </button>
              </div>
              <button type="button" class="btn btn-primary" id="add-to-cart-btn" data-id="${p.id}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 5h2l2.1 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L20 8H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/></svg>
                افزودن به سبد خرید
              </button>
              ` : `
              <a class="btn btn-primary" href="contact.html?subject=${encodeURIComponent('استعلام موجودی و تامین')}&product=${encodeURIComponent(p.id)}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                ثبت استعلام تامین
              </a>
              `}
              <button type="button" class="btn btn-outline" id="wish-btn-detail" data-id="${p.id}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="${isWished(p.id)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 8.6a4.5 4.5 0 0 0-7.8-3L12 6.6l-1-1a4.5 4.5 0 0 0-7.8 3c0 1.5.6 2.9 1.7 3.9L12 19.7l7.1-7.2c1.1-1 1.7-2.4 1.7-3.9Z"/></svg>
                <span>${isWished(p.id) ? 'ذخیره شده' : 'افزودن به علاقه‌مندی'}</span>
              </button>
            </div>
            <div class="product-perks">
              <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3 20 7v6c0 5-3.5 7.5-8 8-4.5-.5-8-3-8-8V7l8-4Z"/></svg><span>اصالت و تطابق فنی کالا</span></div>
              <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h11v8H3zM14 10h4l3 3v2h-7v-5Z"/><circle cx="8" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg><span>ارسال سریع به سراسر کشور</span></div>
              <div class="perk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><span>مشاوره فنی قبل از خرید</span></div>
            </div>
          </div>
        </div>
      </div>

      <div class="product-tabs">
        <div class="tabs-nav" role="tablist">
          <button type="button" class="tab-btn active" data-tab="specs" role="tab" aria-selected="true">مشخصات فنی</button>
          <button type="button" class="tab-btn" data-tab="desc" role="tab" aria-selected="false">توضیحات تکمیلی</button>
        </div>
        <div class="tab-panel active" id="tab-specs" role="tabpanel">
          <div class="table-wrap" style="border:0; border-radius:0;">
            <table class="specs-table">
              <tbody>
                ${(p.specs||[]).map(row => `<tr><th>${escapeHTML(row[0])}</th><td>${escapeHTML(row[1])}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
        <div class="tab-panel" id="tab-desc" role="tabpanel">
          <div class="desc-content">
            <p>${escapeHTML(p.description || p.shortDesc)}</p>
            <p>برای اطمینان از تطابق قطعه با تجهیز خود، پیش از ثبت سفارش می‌توانید کد فنی و شرایط کاری (بار، دما، دور، فشار یا محیط کار) را با کارشناسان فنی صنعت‌تامین بررسی کنید. در صورت نیاز، معادل فنی تاییدشده از برندهای معتبر پیشنهاد می‌شود.</p>
          </div>
        </div>
      </div>
    `;

    // gallery
    $$("#gallery-thumbs .gallery-thumb").forEach(btn => {
      btn.addEventListener("click", () => {
        $$("#gallery-thumbs .gallery-thumb").forEach(b=>b.classList.remove("active"));
        btn.classList.add("active");
        const img = $("#main-product-image");
        if (img) img.src = btn.getAttribute("data-img");
      });
    });

    // tabs
    $$(".tab-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        $$(".tab-btn").forEach(b=>{ b.classList.remove("active"); b.setAttribute("aria-selected","false"); });
        $$(".tab-panel").forEach(p=>p.classList.remove("active"));
        btn.classList.add("active");
        btn.setAttribute("aria-selected","true");
        const panel = $("#tab-" + btn.dataset.tab);
        if (panel) panel.classList.add("active");
      });
    });

    // qty
    let qty = 1;
    const qtyVal = $("#qty-value");
    const syncQty = () => { if(qtyVal) qtyVal.textContent = toFa(qty); };
    const plus = $("#qty-plus");
    const minus = $("#qty-minus");
    if (plus) plus.addEventListener("click", () => { qty = Math.min(Number(p.stockCount || 99), qty+1); syncQty(); });
    if (minus) minus.addEventListener("click", () => { qty = Math.max(1, qty-1); syncQty(); });

    const addBtn = $("#add-to-cart-btn");
    if (addBtn) addBtn.addEventListener("click", () => {
      const res = addToCart(p.id, qty);
      showToast(res.message, res.ok ? "success" : "error");
    });

    const wishBtn = $("#wish-btn-detail");
    if (wishBtn) wishBtn.addEventListener("click", () => {
      const res = toggleWishlist(p.id);
      wishBtn.querySelector("svg").setAttribute("fill", res.active ? "currentColor":"none");
      wishBtn.querySelector("span").textContent = res.active ? "ذخیره شده" : "افزودن به علاقه‌مندی";
      showToast(res.message, "success");
    });

    // related
    const rel = $("#related-products");
    if (rel) {
      const list = products.filter(x => x.category === p.category && x.id !== p.id).slice(0,4);
      const finalList = list.length >= 4 ? list : [...list, ...products.filter(x=>x.id!==p.id && !list.includes(x)).slice(0,4-list.length)];
      rel.innerHTML = finalList.map(productCard).join("");
      bindProductCardActions(rel);
    }
  }
  /* ---------- Cart page ---------- */
  function initCart() {
    const root = $("#cart-root");
    if (!root) return;

    function render() {
      const cart = getCart();
      if (!cart.length) {
        root.innerHTML = `
          <div class="empty-state" style="grid-column:1/-1;">
            <div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5h2l2.1 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L20 8H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/></svg></div>
            <h3>سبد خرید شما خالی است</h3>
            <p>هنوز محصولی به سبد خرید اضافه نکرده‌اید. از فروشگاه می‌توانید قطعه مورد نظر را انتخاب کنید.</p>
            <a class="btn btn-primary" href="products.html">مشاهده محصولات</a>
          </div>`;
        return;
      }

      let discount = getAppliedDiscount();
      const subtotal = cartTotal();
      const discountAmount = calcDiscountAmount(subtotal, discount);
      const payable = Math.max(0, subtotal - discountAmount);

      const itemsHtml = cart.map(item => {
        const p = getProduct(item.productId);
        const name = p ? p.name : item.name;
        const img = p ? p.image : item.image;
        const sku = p ? p.sku : item.sku;
        const price = p ? p.price : item.price;
        const max = Math.max(1, Number(p?.stockCount || 99));
        return `
          <article class="cart-item" data-id="${escapeHTML(item.productId)}">
            <a class="cart-item-img" href="${productUrl(item.productId)}">
              <img src="${img}" alt="${escapeHTML(name)}" loading="lazy">
            </a>
            <div class="cart-item-info">
              <span class="product-sku mono">${escapeHTML(sku || "")}</span>
              <h3 class="cart-item-name"><a href="${productUrl(item.productId)}">${escapeHTML(name)}</a></h3>
              <div class="cart-item-meta">${escapeHTML(p?.brand || item.brand || "")}</div>
              <div class="cart-item-price">قیمت واحد: <span class="tabular">${money(price)}</span></div>
              <button type="button" class="remove-btn js-remove-item" data-id="${escapeHTML(item.productId)}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M7 6l1 13h8l1-13"/><path d="M10 11v5M14 11v5"/></svg>
                حذف از سبد
              </button>
            </div>
            <div class="cart-item-controls">
              <div class="qty-control" aria-label="تعداد">
                <button type="button" class="qty-btn js-qty-inc" data-id="${escapeHTML(item.productId)}" aria-label="افزایش"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg></button>
                <span class="qty-value">${toFa(item.qty)}</span>
                <button type="button" class="qty-btn js-qty-dec" data-id="${escapeHTML(item.productId)}" aria-label="کاهش"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14"/></svg></button>
              </div>
              <div class="cart-line-total">${money(price * item.qty)}</div>
            </div>
          </article>`;
      }).join("");

      root.innerHTML = `
        <div class="cart-list">${itemsHtml}</div>
        <aside class="summary-card">
          <h2>خلاصه سفارش</h2>
          <div class="summary-rows">
            <div class="summary-row"><span>جمع جزء (${toFa(cartCount())} کالا)</span><strong>${money(subtotal)}</strong></div>
            <div class="summary-row"><span>تخفیف</span><strong style="color:${discountAmount>0?'#1E7A55':'inherit'}">${discountAmount>0 ? '− ' + money(discountAmount) : toFa(0) + ' تومان'}</strong></div>
            <div class="summary-row"><span>هزینه ارسال</span><strong style="font-size:13px;color:#6A747C;">در مرحله بعد محاسبه می‌شود</strong></div>
          </div>
          <div class="coupon-row">
            <input type="text" id="coupon-input" placeholder="کد تخفیف" value="${escapeHTML(discount?.code || '')}" aria-label="کد تخفیف">
            <button type="button" class="btn btn-outline btn-sm" id="apply-coupon">اعمال</button>
          </div>
          <div class="coupon-msg ${discount ? 'success' : ''}" id="coupon-msg">${discount ? `کد تخفیف ${escapeHTML(discount.label)} اعمال شد.` : ''}</div>
          <div class="summary-divider"></div>
          <div class="summary-total"><span>مبلغ قابل پرداخت</span><span class="amount">${money(payable)}</span></div>
          <a class="btn btn-primary btn-block" href="checkout.html" id="go-checkout">ادامه فرآیند خرید</a>
          <a class="btn btn-outline btn-block" href="products.html" style="margin-top:10px;">ادامه خرید</a>
          <p class="summary-note">ارسال سفارش‌ها برای تهران همان روز کاری و برای سایر شهرها از طریق باربری انجام می‌شود.</p>
        </aside>`;

      root.querySelectorAll(".js-remove-item").forEach(btn => btn.addEventListener("click", () => {
        removeFromCart(btn.dataset.id); render(); showToast("کالا از سبد خرید حذف شد.", "success");
      }));
      root.querySelectorAll(".js-qty-inc").forEach(btn => btn.addEventListener("click", () => {
        const item = getCart().find(i=>i.productId===btn.dataset.id); if(!item) return;
        updateCartQty(btn.dataset.id, Number(item.qty)+1); render();
      }));
      root.querySelectorAll(".js-qty-dec").forEach(btn => btn.addEventListener("click", () => {
        const item = getCart().find(i=>i.productId===btn.dataset.id); if(!item) return;
        if (Number(item.qty) <= 1) { removeFromCart(btn.dataset.id); render(); showToast("کالا از سبد خرید حذف شد.", "success"); return; }
        updateCartQty(btn.dataset.id, Number(item.qty)-1); render();
      }));

      const applyCoupon = $("#apply-coupon");
      if (applyCoupon) applyCoupon.addEventListener("click", () => {
        const code = (toEnDigits($("#coupon-input").value || "").trim().toUpperCase());
        const msg = $("#coupon-msg");
        if (!code) { clearDiscount(); msg.className="coupon-msg"; msg.textContent=""; render(); return; }
        const promo = (window.STORE_DATA.promoCodes || {})[code];
        if (!promo) { msg.className="coupon-msg error"; msg.textContent="کد تخفیف معتبر نیست."; return; }
        setAppliedDiscount({ code, ...promo });
        render();
      });
    }

    render();
  }

  function getAppliedDiscount() { return STORAGE.get("st_discount", null); }
  function setAppliedDiscount(d) { STORAGE.set("st_discount", d); }
  function clearDiscount() { STORAGE.remove("st_discount"); }
  function calcDiscountAmount(subtotal, discount) {
    if (!discount) return 0;
    if (discount.type === "percent") return Math.min(subtotal, Math.round(subtotal * (Number(discount.value)/100)));
    if (discount.type === "fixed") return Math.min(subtotal, Number(discount.value || 0));
    return 0;
  }
  /* ---------- Checkout ---------- */
  function initCheckout() {
    const root = $("#checkout-root");
    if (!root) return;
    if (!isLoggedIn()) { window.location.href = "login.html?redirect=checkout.html"; return; }
    const cart = getCart();
    if (!cart.length) {
      root.innerHTML = '<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 5h2l2.1 10.2a2 2 0 0 0 2 1.6h7.9a2 2 0 0 0 2-1.6L20 8H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="16" cy="19" r="1.5"/></svg></div><h3>سبد خرید شما خالی است</h3><p>برای ثبت سفارش ابتدا محصولات را به سبد خرید اضافه کنید.</p><a class="btn btn-primary" href="products.html">رفتن به فروشگاه</a></div>';
      return;
    }

    const profile = getProfile() || {};
    const addresses = getAddresses();
    const defaultAddr = getDefaultAddress();
    const discount = getAppliedDiscount();
    const subtotal = cartTotal();
    const discountAmount = calcDiscountAmount(subtotal, discount);

    const addressOptions = addresses.length ? `
      <div class="field saved-address-select full">
        <label for="saved-address">انتخاب از نشانی‌های ذخیره‌شده</label>
        <select id="saved-address" class="field-input">
          <option value="">ثبت نشانی جدید</option>
          ${addresses.map(a => `<option value="${a.id}" ${defaultAddr && defaultAddr.id===a.id ? 'selected' : ''}>${escapeHTML(a.title || 'نشانی')} — ${escapeHTML((a.city||'') + '، ' + (a.address||''))}</option>`).join('')}
        </select>
      </div>` : '';

    root.innerHTML = `
      <div>
        <div class="checkout-steps">
          <span class="step-pill"><span class="num">۱</span>سبد خرید</span>
          <span class="step-pill active"><span class="num">۲</span>اطلاعات ارسال</span>
          <span class="step-pill"><span class="num">۳</span>تایید نهایی</span>
        </div>

        <form id="checkout-form" novalidate>
          <div class="checkout-card">
            <h2><span class="num">۱</span>اطلاعات خریدار</h2>
            <div class="form-grid">
              <div class="field">
                <label for="ck-name">نام و نام خانوادگی *</label>
                <input id="ck-name" class="field-input" type="text" required value="${escapeHTML(profile.fullName || '')}" placeholder="نام کامل گیرنده">
                <div class="field-error" id="err-ck-name"></div>
              </div>
              <div class="field">
                <label for="ck-phone">شماره تماس *</label>
                <input id="ck-phone" class="field-input" type="tel" required value="${escapeHTML(profile.phone || '')}" placeholder="مثال: ۰۹۱۲۳۴۵۶۷۸۹" inputmode="tel">
                <div class="field-error" id="err-ck-phone"></div>
              </div>
              <div class="field full">
                <label for="ck-company">نام شرکت / سازمان (اختیاری)</label>
                <input id="ck-company" class="field-input" type="text" value="${escapeHTML(profile.company || '')}" placeholder="در صورت خرید سازمانی">
              </div>
            </div>
          </div>

          <div class="checkout-card">
            <h2><span class="num">۲</span>نشانی تحویل</h2>
            <div class="form-grid">
              ${addressOptions}
              <div class="field">
                <label for="ck-province">استان *</label>
                <input id="ck-province" class="field-input" type="text" required value="${escapeHTML(defaultAddr?.province || '')}" placeholder="مثال: تهران">
                <div class="field-error" id="err-ck-province"></div>
              </div>
              <div class="field">
                <label for="ck-city">شهر *</label>
                <input id="ck-city" class="field-input" type="text" required value="${escapeHTML(defaultAddr?.city || '')}" placeholder="مثال: تهران">
                <div class="field-error" id="err-ck-city"></div>
              </div>
              <div class="field full">
                <label for="ck-address">نشانی کامل *</label>
                <textarea id="ck-address" class="field-input" required placeholder="خیابان، کوچه، پلاک، واحد">${escapeHTML(defaultAddr?.address || '')}</textarea>
                <div class="field-error" id="err-ck-address"></div>
              </div>
              <div class="field">
                <label for="ck-postal">کد پستی</label>
                <input id="ck-postal" class="field-input" type="text" value="${escapeHTML(defaultAddr?.postal || '')}" placeholder="۱۰ رقم" inputmode="numeric">
                <div class="field-error" id="err-ck-postal"></div>
              </div>
              <div class="field">
                <label for="ck-note">توضیحات سفارش (اختیاری)</label>
                <input id="ck-note" class="field-input" type="text" placeholder="مثال: تماس قبل از ارسال">
              </div>
              <div class="field full">
                <label class="filter-check" style="margin-top:4px;">
                  <input type="checkbox" id="ck-save-address" checked>
                  <span>ذخیره این نشانی در حساب کاربری</span>
                </label>
              </div>
            </div>
          </div>

          <div class="checkout-card">
            <h2><span class="num">۳</span>روش ارسال</h2>
            <div class="option-list" id="shipping-options">
              <label class="radio-card selected">
                <input type="radio" name="shipping" value="express" data-cost="250000" checked>
                <div class="radio-card-body">
                  <div class="radio-card-title"><span>پیک ویژه (تهران)</span><span class="tabular">${money(250000)}</span></div>
                  <p class="radio-card-desc">تحویل ۱ تا ۲ روز کاری برای تهران و شهرک‌های صنعتی اطراف.</p>
                </div>
              </label>
              <label class="radio-card">
                <input type="radio" name="shipping" value="freight" data-cost="350000">
                <div class="radio-card-body">
                  <div class="radio-card-title"><span>باربری (سراسر کشور)</span><span class="tabular">${money(350000)}</span></div>
                  <p class="radio-card-desc">ارسال به شهرستان‌ها از طریق باربری معتبر، ۲ تا ۴ روز کاری.</p>
                </div>
              </label>
              <label class="radio-card">
                <input type="radio" name="shipping" value="pickup" data-cost="0">
                <div class="radio-card-body">
                  <div class="radio-card-title"><span>تحویل حضوری از انبار</span><span style="color:#1E7A55;font-weight:700;">رایگان</span></div>
                  <p class="radio-card-desc">پس از هماهنگی تلفنی، تحویل در انبار مرکزی تهران.</p>
                </div>
              </label>
            </div>
          </div>

          <div class="checkout-card">
            <h2><span class="num">۴</span>روش پرداخت</h2>
            <div class="option-list" id="payment-options">
              <label class="radio-card selected">
                <input type="radio" name="payment" value="online" checked>
                <div class="radio-card-body">
                  <div class="radio-card-title"><span>پرداخت آنلاین (درگاه بانکی)</span></div>
                  <p class="radio-card-desc">پرداخت امن از طریق درگاه بانکی. پس از ثبت سفارش، وضعیت پرداخت به صورت موفق ثبت می‌شود.</p>
                </div>
              </label>
              <label class="radio-card">
                <input type="radio" name="payment" value="transfer">
                <div class="radio-card-body">
                  <div class="radio-card-title"><span>کارت‌به‌کارت / واریز بانکی</span></div>
                  <p class="radio-card-desc">اطلاعات واریز پس از ثبت سفارش نمایش داده می‌شود و سفارش پس از تایید رسید نهایی می‌گردد.</p>
                </div>
              </label>
              <label class="radio-card">
                <input type="radio" name="payment" value="cod">
                <div class="radio-card-body">
                  <div class="radio-card-title"><span>پرداخت در محل (ویژه تهران)</span></div>
                  <p class="radio-card-desc">برای سفارش‌های ارسال با پیک ویژه در محدوده تهران.</p>
                </div>
              </label>
            </div>
            <div class="field-error" id="err-ck-payment" style="margin-top:10px;"></div>
          </div>

          <div class="form-message" id="checkout-msg"></div>
        </form>
      </div>

      <aside class="summary-card">
        <h2>خلاصه سفارش</h2>
        <div class="order-items-list" style="margin-bottom:16px;">
          ${cart.map(item => {
            const p = getProduct(item.productId);
            const name = p ? p.name : item.name;
            const img = p ? p.image : item.image;
            const price = p ? p.price : item.price;
            return `
              <div class="order-line">
                <img src="${img}" alt="${escapeHTML(name)}">
                <div style="min-width:0;">
                  <div class="order-line-name">${escapeHTML(name)}</div>
                  <div class="order-line-meta">${toFa(item.qty)} عدد</div>
                </div>
                <div class="order-line-price">${money(price * item.qty)}</div>
              </div>`;
          }).join('')}
        </div>
        <div class="summary-divider"></div>
        <div class="summary-rows">
          <div class="summary-row"><span>جمع جزء</span><strong id="sum-subtotal">${money(subtotal)}</strong></div>
          <div class="summary-row"><span>تخفیف</span><strong id="sum-discount" style="color:${discountAmount>0?'#1E7A55':'inherit'}">${discountAmount>0 ? '− ' + money(discountAmount) : toFa(0) + ' تومان'}</strong></div>
          <div class="summary-row"><span>هزینه ارسال</span><strong id="sum-shipping">${money(250000)}</strong></div>
        </div>
        <div class="summary-divider"></div>
        <div class="summary-total"><span>مبلغ قابل پرداخت</span><span class="amount" id="sum-total">${money(subtotal - discountAmount + 250000)}</span></div>
        <button type="submit" form="checkout-form" class="btn btn-primary btn-block" id="place-order-btn">ثبت نهایی سفارش</button>
        <p class="summary-note">با ثبت سفارش، <a href="terms.html" class="link-accent">قوانین و شرایط</a> فروشگاه پذیرفته می‌شود.</p>
      </aside>
    `;

    const shippingRadios = $$("input[name='shipping']", root);
    const paymentRadios = $$("input[name='payment']", root);
    function getShippingCost() {
      const checked = shippingRadios.find(r=>r.checked);
      return checked ? Number(checked.dataset.cost || 0) : 0;
    }
    function updateTotals() {
      const ship = getShippingCost();
      $("#sum-shipping").textContent = money(ship);
      $("#sum-total").textContent = money(Math.max(0, subtotal - discountAmount + ship));
    }
    function syncRadioCards(name) {
      $$(`input[name='${name}']`, root).forEach(r => {
        r.closest('.radio-card').classList.toggle('selected', r.checked);
      });
    }
    shippingRadios.forEach(r => r.addEventListener('change', () => { syncRadioCards('shipping'); updateTotals(); }));
    paymentRadios.forEach(r => r.addEventListener('change', () => syncRadioCards('payment')));
    syncRadioCards('shipping'); syncRadioCards('payment'); updateTotals();

    // saved address fill
    const savedSelect = $("#saved-address");
    if (savedSelect) savedSelect.addEventListener('change', () => {
      const a = getAddresses().find(x=>x.id===savedSelect.value);
      if (a) {
        $("#ck-province").value = a.province || '';
        $("#ck-city").value = a.city || '';
        $("#ck-address").value = a.address || '';
        $("#ck-postal").value = a.postal || '';
      } else {
        $("#ck-province").value = ''; $("#ck-city").value=''; $("#ck-address").value=''; $("#ck-postal").value='';
      }
    });

    $("#checkout-form").addEventListener("submit", (e) => {
      e.preventDefault();
      clearCheckoutErrors();
      const name = $("#ck-name").value.trim();
      const phone = toEnDigits($("#ck-phone").value).trim();
      const company = $("#ck-company").value.trim();
      const province = $("#ck-province").value.trim();
      const city = $("#ck-city").value.trim();
      const address = $("#ck-address").value.trim();
      const postal = toEnDigits($("#ck-postal").value).trim();
      const note = $("#ck-note").value.trim();
      const shipping = shippingRadios.find(r=>r.checked);
      const payment = paymentRadios.find(r=>r.checked);
      let ok = true;

      if (name.length < 3) { showErr('ck-name', 'نام و نام خانوادگی را وارد کنید.'); ok=false; }
      if (!/^0?9\d{9}$/.test(phone.replace(/\s+/g,'')) && !/^0\d{10}$/.test(phone.replace(/\s+/g,''))) { showErr('ck-phone', 'شماره تماس معتبر وارد کنید.'); ok=false; }
      if (province.length < 2) { showErr('ck-province', 'استان را وارد کنید.'); ok=false; }
      if (city.length < 2) { showErr('ck-city', 'شهر را وارد کنید.'); ok=false; }
      if (address.length < 10) { showErr('ck-address', 'نشانی کامل را وارد کنید.'); ok=false; }
      if (postal && !/^\d{10}$/.test(postal.replace(/\D/g,''))) { showErr('ck-postal', 'کد پستی باید ۱۰ رقم باشد.'); ok=false; }
      if (!shipping) { ok=false; }
      if (!payment) { $("#err-ck-payment").textContent = 'روش پرداخت را انتخاب کنید.'; $("#err-ck-payment").classList.add('show'); ok=false; }

      if (!ok) {
        const msg = $("#checkout-msg");
        msg.className = "form-message show error";
        msg.textContent = "لطفاً موارد مشخص‌شده را بررسی کنید.";
        return;
      }

      const shippingCost = Number(shipping.dataset.cost || 0);
      const shippingLabel = shipping.closest('.radio-card').querySelector('.radio-card-title span').textContent.trim();
      const paymentLabel = payment.closest('.radio-card').querySelector('.radio-card-title span').textContent.trim();

      // save profile basics
      saveProfile({ fullName: name, phone, company });

      // save address
      if ($("#ck-save-address").checked) {
        const addresses = getAddresses();
        const existing = addresses.find(a => a.address === address && a.city === city);
        if (!existing) {
          upsertAddress({ title: "نشانی " + toFa(addresses.length + 1), province, city, address, postal, receiver: name, phone, isDefault: addresses.length === 0 });
        }
      }

      const res = placeOrder({
        discount: discountAmount,
        discountCode: discount?.code || '',
        shippingCost,
        shippingMethod: shippingLabel,
        paymentMethod: paymentLabel,
        note,
        customer: { name, phone, company, email: currentUser()?.email || '' },
        address: { province, city, address, postal }
      });

      if (!res.ok) {
        const msg = $("#checkout-msg");
        msg.className = "form-message show error";
        msg.textContent = res.message;
        return;
      }

      clearDiscount();
      window.location.href = `order-success.html?order=${encodeURIComponent(res.order.id)}`;
    });
  }

  function showErr(id, msg) {
    const el = document.getElementById('err-' + id);
    const input = document.getElementById(id);
    if (el) { el.textContent = msg; el.classList.add('show'); }
    if (input) input.classList.add('has-error');
  }
  function clearCheckoutErrors() {
    $$(".field-error", $("#checkout-root")).forEach(e=>{e.textContent=''; e.classList.remove('show');});
    $$(".field-input", $("#checkout-root")).forEach(e=>e.classList.remove('has-error'));
  }
  /* ---------- Auth pages ---------- */
  function initLogin() {
    const form = $("#login-form");
    if (!form) return;
    if (isLoggedIn()) { window.location.href = "account.html"; return; }
    const redirect = getParam("redirect") || "account.html";

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearForm(form);
      const email = $("#login-email").value;
      const password = $("#login-password").value;
      let ok = true;
      const em = normalizeEmail(email);
      if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setErr("login-email","ایمیل معتبر وارد کنید."); ok=false; }
      if (!password || String(password).length < 6) { setErr("login-password","رمز عبور باید حداقل ۶ کاراکتر باشد."); ok=false; }
      if (!ok) return;
      const res = loginUser(em, password);
      if (!res.ok) { showFormMsg(form, res.message, "error"); return; }
      showFormMsg(form, "ورود با موفقیت انجام شد. در حال انتقال...", "success");
      setTimeout(() => { window.location.href = redirect; }, 600);
    });
  }

  function initRegister() {
    const form = $("#register-form");
    if (!form) return;
    if (isLoggedIn()) { window.location.href = "account.html"; return; }
    const redirect = getParam("redirect") || "account.html";

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearForm(form);
      const email = $("#reg-email").value;
      const password = $("#reg-password").value;
      let ok = true;
      const em = normalizeEmail(email);
      if (!em || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { setErr("reg-email","ایمیل معتبر وارد کنید."); ok=false; }
      if (!password || String(password).length < 6) { setErr("reg-password","رمز عبور باید حداقل ۶ کاراکتر باشد."); ok=false; }
      if (!ok) return;
      const res = registerUser(em, password);
      if (!res.ok) { showFormMsg(form, res.message, "error"); return; }
      showFormMsg(form, "حساب کاربری با موفقیت ایجاد شد. در حال انتقال...", "success");
      setTimeout(() => { window.location.href = redirect; }, 700);
    });
  }

  function setErr(id, msg) {
    const el = document.getElementById('err-' + id);
    const input = document.getElementById(id);
    if (el) { el.textContent = msg; el.classList.add('show'); }
    if (input) input.classList.add('has-error');
  }
  function clearForm(form) {
    form.querySelectorAll('.field-error').forEach(e=>{ e.textContent=''; e.classList.remove('show'); });
    form.querySelectorAll('.field-input').forEach(i=>i.classList.remove('has-error'));
    const msg = form.querySelector('.form-message');
    if (msg) { msg.className = 'form-message'; msg.textContent = ''; }
  }
  function showFormMsg(form, text, type) {
    const msg = form.querySelector('.form-message');
    if (!msg) { showToast(text, type === 'error' ? 'error' : 'success'); return; }
    msg.className = `form-message show ${type}`;
    msg.textContent = text;
  }
  /* ---------- Account ---------- */
  function initAccount() {
    const root = $("#account-root");
    if (!root) return;
    if (!isLoggedIn()) { window.location.href = "login.html?redirect=account.html"; return; }

    const profile = getProfile() || {};
    const user = currentUser();

    // header info
    const nameEl = $("#account-name");
    const emailEl = $("#account-email");
    const avatarEl = $("#account-avatar");
    const displayName = profile.fullName || "کاربر صنعت‌تامین";
    if (nameEl) nameEl.textContent = displayName;
    if (emailEl) emailEl.textContent = user?.email || "";
    if (avatarEl) avatarEl.textContent = getInitials(profile.fullName || user?.email || "کاربر");

    // mobile select
    const mobileSelect = $("#account-tab-select");
    const tabs = $$(".account-tab", root);
    const navItems = $$(".account-nav-item[data-tab]", root);

    function showTab(tabName) {
      tabs.forEach(t => t.classList.toggle("active", t.id === "tab-" + tabName));
      navItems.forEach(n => n.classList.toggle("active", n.dataset.tab === tabName));
      if (mobileSelect) mobileSelect.value = tabName;
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tabName);
      window.history.replaceState({}, "", url);
      // refresh tab content
      if (tabName === "dashboard") renderDashboard();
      if (tabName === "orders") renderOrders();
      if (tabName === "tracking") renderTracking();
      if (tabName === "addresses") renderAddresses();
      if (tabName === "wishlist") renderWishlistTab();
      if (tabName === "tickets") renderTicketsSummary();
    }

    navItems.forEach(btn => btn.addEventListener("click", () => showTab(btn.dataset.tab)));
    if (mobileSelect) mobileSelect.addEventListener("change", () => showTab(mobileSelect.value));

    // initial tab
    const initial = getParam("tab") || "dashboard";
    showTab(initial);

    // profile form
    fillProfileForm();
    const profileForm = $("#profile-form");
    if (profileForm) profileForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearForm(profileForm);
      const fullName = $("#pf-name").value.trim();
      const phone = toEnDigits($("#pf-phone").value).trim();
      const company = $("#pf-company").value.trim();
      const nationalId = toEnDigits($("#pf-national").value).trim();
      const jobTitle = $("#pf-job").value.trim();
      let ok = true;
      if (fullName.length < 3) { setErr("pf-name","نام و نام خانوادگی را وارد کنید."); ok=false; }
      if (phone && !/^0?9\d{9}$/.test(phone.replace(/\s+/g,'')) && !/^0\d{10}$/.test(phone.replace(/\s+/g,''))) { setErr("pf-phone","شماره تماس معتبر نیست."); ok=false; }
      if (nationalId && !/^\d{10}$/.test(nationalId)) { setErr("pf-national","کد ملی باید ۱۰ رقم باشد."); ok=false; }
      if (!ok) return;
      saveProfile({ fullName, phone, company, nationalId, jobTitle });
      showFormMsg(profileForm, "اطلاعات پروفایل ذخیره شد.", "success");
      // update sidebar
      $("#account-name").textContent = fullName || "کاربر صنعت‌تامین";
      $("#account-avatar").textContent = getInitials(fullName || user?.email || "کاربر");
      ST.updateAuthLinks();
    });

    // settings: password
    const passForm = $("#password-form");
    if (passForm) passForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearForm(passForm);
      const cur = $("#cur-password").value;
      const next = $("#new-password").value;
      const conf = $("#confirm-password").value;
      let ok = true;
      if (!cur) { setErr("cur-password","رمز عبور فعلی را وارد کنید."); ok=false; }
      if (!next || next.length < 6) { setErr("new-password","رمز عبور جدید باید حداقل ۶ کاراکتر باشد."); ok=false; }
      if (next !== conf) { setErr("confirm-password","تکرار رمز عبور مطابقت ندارد."); ok=false; }
      if (!ok) return;
      const res = changePassword(cur, next);
      if (!res.ok) { showFormMsg(passForm, res.message, "error"); return; }
      passForm.reset();
      showFormMsg(passForm, "رمز عبور با موفقیت تغییر کرد.", "success");
    });

    // settings: notifications
    const notifForm = $("#notif-form");
    if (notifForm) {
      const n = getNotifications();
      $("#notif-order-email").checked = !!n.orderEmail;
      $("#notif-order-sms").checked = !!n.orderSms;
      $("#notif-promo-email").checked = !!n.promoEmail;
      notifForm.addEventListener("submit", (e) => {
        e.preventDefault();
        saveNotifications({
          orderEmail: $("#notif-order-email").checked,
          orderSms: $("#notif-order-sms").checked,
          promoEmail: $("#notif-promo-email").checked
        });
        showFormMsg(notifForm, "تنظیمات اعلان‌ها ذخیره شد.", "success");
      });
    }

    // addresses
    $("#add-address-btn")?.addEventListener("click", () => openAddressModal());
    $("#address-form")?.addEventListener("submit", saveAddressFromModal);

    // order details modal
    document.addEventListener("click", (e) => {
      const view = e.target.closest("[data-view-order]");
      if (view) openOrderModal(view.getAttribute("data-view-order"));
      const track = e.target.closest("[data-track-order]");
      if (track) { showTab("tracking"); $("#tracking-code").value = track.getAttribute("data-track-order"); renderTracking(track.getAttribute("data-track-order")); }
      const editAddr = e.target.closest("[data-edit-address]");
      if (editAddr) openAddressModal(editAddr.getAttribute("data-edit-address"));
      const delAddr = e.target.closest("[data-delete-address]");
      if (delAddr) {
        if (confirm("این نشانی حذف شود؟")) { deleteAddress(delAddr.getAttribute("data-delete-address")); renderAddresses(); showToast("نشانی حذف شد."); }
      }
      const defAddr = e.target.closest("[data-default-address]");
      if (defAddr) { setDefaultAddress(defAddr.getAttribute("data-default-address")); renderAddresses(); showToast("نشانی پیش‌فرض تغییر کرد."); }
    });

    // wishlist tab rerender
    document.addEventListener("wishlist:changed", () => { if ($("#tab-wishlist")?.classList.contains("active")) renderWishlistTab(); renderDashboard(); });

    // generic tab jump buttons
    document.addEventListener("click", (e) => {
      const jump = e.target.closest("[data-tab-jump]");
      if (jump) {
        const tab = jump.getAttribute("data-tab-jump");
        const btn = document.querySelector(`.account-nav-item[data-tab="${tab}"]`);
        if (btn) btn.click();
      }
    });

    // initial renders
    renderDashboard();
  }

  function fillProfileForm() {
    const p = getProfile() || {};
    const user = currentUser();
    if ($("#pf-name")) $("#pf-name").value = p.fullName || "";
    if ($("#pf-phone")) $("#pf-phone").value = p.phone || "";
    if ($("#pf-company")) $("#pf-company").value = p.company || "";
    if ($("#pf-national")) $("#pf-national").value = p.nationalId || "";
    if ($("#pf-job")) $("#pf-job").value = p.jobTitle || "";
    if ($("#pf-email")) $("#pf-email").value = user?.email || "";
  }
  function renderDashboard() {
    const orders = getOrders();
    const wishlist = getWishlist();
    const tickets = getTickets();
    const addresses = getAddresses();
    const openTickets = tickets.filter(t => t.status !== 'closed').length;

    const statOrders = $("#stat-orders");
    const statWishlist = $("#stat-wishlist");
    const statTickets = $("#stat-tickets");
    const statAddresses = $("#stat-addresses");
    if (statOrders) statOrders.textContent = toFa(orders.length);
    if (statWishlist) statWishlist.textContent = toFa(wishlist.length);
    if (statTickets) statTickets.textContent = toFa(openTickets);
    if (statAddresses) statAddresses.textContent = toFa(addresses.length);

    // recent orders
    const wrap = $("#recent-orders");
    if (!wrap) return;
    if (!orders.length) {
      wrap.innerHTML = `<div class="empty-inline"><p>هنوز سفارشی ثبت نشده است.</p><a class="btn btn-primary btn-sm" href="products.html">شروع خرید</a></div>`;
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>شماره سفارش</th><th>تاریخ</th><th>مبلغ</th><th>وضعیت</th><th></th></tr></thead>
          <tbody>
            ${orders.slice(0,4).map(o => `
              <tr>
                <td class="tabular fw-600">${escapeHTML(o.orderNo)}</td>
                <td>${fmtDate(o.createdAt)}</td>
                <td class="tabular">${money(o.total)}</td>
                <td>${formatOrderStatus(o)}</td>
                <td><button type="button" class="small-btn" data-view-order="${o.id}">جزئیات</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderOrders() {
    const wrap = $("#orders-list");
    if (!wrap) return;
    const orders = getOrders();
    if (!orders.length) {
      wrap.innerHTML = `<div class="empty-inline"><p>هنوز سفارشی ثبت نکرده‌اید.</p><a class="btn btn-primary btn-sm" href="products.html">مشاهده محصولات</a></div>`;
      return;
    }
    wrap.innerHTML = orders.map(o => `
      <article class="order-card">
        <div class="order-card-head">
          <div>
            <div class="order-no">سفارش ${escapeHTML(o.orderNo)}</div>
            <div class="order-date">${fmtDateTime(o.createdAt)}</div>
          </div>
          ${formatOrderStatus(o)}
        </div>
        <div class="order-meta">
          <span>تعداد اقلام: ${toFa(o.items.reduce((s,i)=>s+Number(i.qty||0),0))}</span>
          <span>مبلغ: ${money(o.total)}</span>
          <span>ارسال: ${escapeHTML(o.shippingMethod || '-')}</span>
        </div>
        <div class="order-items-preview">
          ${o.items.slice(0,5).map(i => `<a class="order-item-thumb" href="${productUrl(i.productId)}" title="${escapeHTML(i.name)}"><img src="${i.image}" alt="${escapeHTML(i.name)}" loading="lazy"></a>`).join('')}
        </div>
        <div class="order-card-actions">
          <button type="button" class="btn btn-outline btn-sm" data-view-order="${o.id}">مشاهده جزئیات</button>
          <button type="button" class="btn btn-ghost btn-sm" data-track-order="${o.orderNo}">پیگیری سفارش</button>
        </div>
      </article>`).join('');
  }

  function openOrderModal(orderId) {
    const o = getOrderById(orderId);
    if (!o) return;
    const modal = $("#order-modal");
    const body = $("#order-modal-body");
    const title = $("#order-modal-title");
    if (title) title.textContent = "جزئیات سفارش " + o.orderNo;
    if (body) body.innerHTML = `
      <div class="info-list" style="margin-bottom:18px;">
        <div class="info-list-row"><span class="k">شماره سفارش</span><span class="v tabular">${escapeHTML(o.orderNo)}</span></div>
        <div class="info-list-row"><span class="k">تاریخ ثبت</span><span class="v">${fmtDateTime(o.createdAt)}</span></div>
        <div class="info-list-row"><span class="k">وضعیت</span><span class="v">${formatOrderStatus(o).replace('<span','<span style="display:inline-flex"')}</span></div>
        <div class="info-list-row"><span class="k">روش ارسال</span><span class="v">${escapeHTML(o.shippingMethod || '-')}</span></div>
        <div class="info-list-row"><span class="k">روش پرداخت</span><span class="v">${escapeHTML(o.paymentMethod || '-')}</span></div>
        <div class="info-list-row"><span class="k">تحویل گیرنده</span><span class="v">${escapeHTML(o.customer?.name || '-')}</span></div>
        <div class="info-list-row"><span class="k">نشانی</span><span class="v">${escapeHTML([o.address?.province, o.address?.city, o.address?.address].filter(Boolean).join('، '))}</span></div>
      </div>
      <h4 style="font-size:15px;font-weight:800;margin:0 0 10px;">اقلام سفارش</h4>
      <div class="order-items-list">
        ${o.items.map(i => `
          <div class="order-line">
            <img src="${i.image}" alt="${escapeHTML(i.name)}">
            <div style="min-width:0;">
              <div class="order-line-name">${escapeHTML(i.name)}</div>
              <div class="order-line-meta">${toFa(i.qty)} عدد × ${money(i.price)}</div>
            </div>
            <div class="order-line-price">${money(Number(i.price)*Number(i.qty))}</div>
          </div>`).join('')}
      </div>
      <div class="summary-divider"></div>
      <div class="summary-rows">
        <div class="summary-row"><span>جمع جزء</span><strong>${money(o.subtotal)}</strong></div>
        <div class="summary-row"><span>تخفیف</span><strong>${o.discount ? '− ' + money(o.discount) : toFa(0) + ' تومان'}</strong></div>
        <div class="summary-row"><span>هزینه ارسال</span><strong>${money(o.shippingCost || 0)}</strong></div>
        <div class="summary-row" style="font-weight:800;color:var(--on-surface);"><span>مبلغ پرداختی</span><strong style="font-size:18px;">${money(o.total)}</strong></div>
      </div>`;
    openModal('order-modal');
  }

  function renderTracking(prefillCode) {
    const wrap = $("#tracking-result");
    if (!wrap) return;
    const code = toEnDigits(prefillCode || $("#tracking-code")?.value || '').trim();
    if (!code) {
      wrap.innerHTML = `<div class="notice-bar">شماره سفارش را وارد کنید تا وضعیت آن نمایش داده شود. شماره سفارش در صفحه تایید سفارش و بخش تاریخچه سفارش‌ها موجود است.</div>`;
      return;
    }
    const orders = getOrders();
    const order = orders.find(o => o.orderNo.toLowerCase() === code.toLowerCase() || o.id === code);
    if (!order) {
      wrap.innerHTML = `<div class="form-message show error">سفارشی با این شماره یافت نشد. شماره را بررسی کنید.</div>`;
      return;
    }

    const steps = [
      { key: 'placed', label: 'ثبت سفارش', desc: `سفارش در ${fmtDateTime(order.createdAt)} ثبت شد.` },
      { key: 'confirmed', label: 'تایید و پردازش', desc: 'سفارش بررسی و تایید شده است.' },
      { key: 'packed', label: 'آماده‌سازی و بسته‌بندی', desc: 'کالاها در انبار کنترل و بسته‌بندی می‌شوند.' },
      { key: 'shipped', label: 'ارسال', desc: 'مرسوله تحویل حامل شده است.' },
      { key: 'delivered', label: 'تحویل', desc: 'مرسوله به گیرنده تحویل داده می‌شود.' }
    ];
    const statusIndex = { processing: 1, confirmed: 2, shipped: 3, delivered: 4, cancelled: 1 };
    const current = statusIndex[order.status] ?? 1;

    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:20px;">
        <div>
          <div style="font-size:18px;font-weight:800;margin-bottom:4px;">سفارش ${escapeHTML(order.orderNo)}</div>
          <div class="muted" style="font-size:14px;">${fmtDateTime(order.createdAt)} | ${money(order.total)}</div>
        </div>
        ${formatOrderStatus(order)}
      </div>
      ${order.status === 'cancelled' ? '<div class="form-message show error" style="margin-bottom:16px;">این سفارش لغو شده است. برای اطلاعات بیشتر با پشتیبانی تماس بگیرید.</div>' : ''}
      <div class="tracking-timeline">
        ${steps.map((s, i) => {
          const idx = i;
          const cls = idx < current ? 'done' : (idx === current ? 'current' : '');
          return `
            <div class="timeline-item ${cls}">
              <div class="timeline-marker"><span class="timeline-dot"></span><span class="timeline-line"></span></div>
              <div class="timeline-content">
                <h4>${s.label}</h4>
                <p>${idx <= current ? s.desc : 'در انتظار انجام'}</p>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  }
  function renderAddresses() {
    const wrap = $("#addresses-list");
    if (!wrap) return;
    const list = getAddresses();
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-inline"><p>هنوز نشانی ثبت نشده است.</p><button type="button" class="btn btn-primary btn-sm" id="add-address-btn-empty">افزودن نشانی</button></div>`;
      $("#add-address-btn-empty")?.addEventListener("click", () => openAddressModal());
      return;
    }
    wrap.innerHTML = `<div class="address-grid">${list.map(a => `
      <article class="address-card ${a.isDefault ? 'default' : ''}">
        <div class="address-card-head">
          <h3>${escapeHTML(a.title || 'نشانی')}</h3>
          ${a.isDefault ? '<span class="status-pill status-success">پیش‌فرض</span>' : ''}
        </div>
        <p>${escapeHTML([a.province, a.city, a.address].filter(Boolean).join('، '))}</p>
        <div class="addr-meta">گیرنده: ${escapeHTML(a.receiver || '-')} | ${escapeHTML(a.phone || '-')}</div>
        ${a.postal ? `<div class="addr-meta" style="margin-top:6px;">کد پستی: ${escapeHTML(a.postal)}</div>` : ''}
        <div class="address-card-actions">
          <button type="button" class="link-btn" data-edit-address="${a.id}">ویرایش</button>
          ${!a.isDefault ? `<button type="button" class="link-btn" data-default-address="${a.id}">تنظیم به‌عنوان پیش‌فرض</button>` : ''}
          <button type="button" class="link-btn danger" data-delete-address="${a.id}">حذف</button>
        </div>
      </article>`).join('')}</div>`;
  }

  function openAddressModal(id) {
    const a = id ? getAddresses().find(x=>x.id===id) : null;
    $("#address-modal-title").textContent = a ? "ویرایش نشانی" : "افزودن نشانی جدید";
    $("#addr-id").value = a?.id || "";
    $("#addr-title").value = a?.title || "";
    $("#addr-receiver").value = a?.receiver || (getProfile()?.fullName || "");
    $("#addr-phone").value = a?.phone || (getProfile()?.phone || "");
    $("#addr-province").value = a?.province || "";
    $("#addr-city").value = a?.city || "";
    $("#addr-address").value = a?.address || "";
    $("#addr-postal").value = a?.postal || "";
    $("#addr-default").checked = !!a?.isDefault || (!getAddresses().length);
    clearForm($("#address-form"));
    openModal('address-modal');
  }

  function saveAddressFromModal(e) {
    e.preventDefault();
    const form = $("#address-form");
    clearForm(form);
    const data = {
      id: $("#addr-id").value || undefined,
      title: $("#addr-title").value.trim(),
      receiver: $("#addr-receiver").value.trim(),
      phone: toEnDigits($("#addr-phone").value).trim(),
      province: $("#addr-province").value.trim(),
      city: $("#addr-city").value.trim(),
      address: $("#addr-address").value.trim(),
      postal: toEnDigits($("#addr-postal").value).trim(),
      isDefault: $("#addr-default").checked
    };
    let ok = true;
    if (!data.title) { setErr('addr-title','عنوان نشانی را وارد کنید.'); ok=false; }
    if (!data.receiver) { setErr('addr-receiver','نام گیرنده را وارد کنید.'); ok=false; }
    if (!/^0?9\d{9}$/.test(data.phone.replace(/\s+/g,'')) && !/^0\d{10}$/.test(data.phone.replace(/\s+/g,''))) { setErr('addr-phone','شماره تماس معتبر وارد کنید.'); ok=false; }
    if (!data.province) { setErr('addr-province','استان را وارد کنید.'); ok=false; }
    if (!data.city) { setErr('addr-city','شهر را وارد کنید.'); ok=false; }
    if (data.address.length < 10) { setErr('addr-address','نشانی کامل را وارد کنید.'); ok=false; }
    if (data.postal && !/^\d{10}$/.test(data.postal.replace(/\D/g,''))) { setErr('addr-postal','کد پستی باید ۱۰ رقم باشد.'); ok=false; }
    if (!ok) return;
    upsertAddress(data);
    closeModal('address-modal');
    renderAddresses();
    renderDashboard();
    showToast('نشانی ذخیره شد.');
  }

  function renderWishlistTab() {
    const wrap = $("#wishlist-list");
    if (!wrap) return;
    const ids = getWishlist();
    const items = ids.map(id => getProduct(id)).filter(Boolean);
    if (!items.length) {
      wrap.innerHTML = `<div class="empty-inline"><p>لیست علاقه‌مندی‌های شما خالی است.</p><a class="btn btn-primary btn-sm" href="products.html">مشاهده محصولات</a></div>`;
      return;
    }
    wrap.innerHTML = `<div class="wish-grid">${items.map(productCard).join('')}</div>`;
    bindProductCardActions(wrap);
  }

  function renderTicketsSummary() {
    const wrap = $("#account-tickets-list");
    if (!wrap) return;
    const list = getTickets();
    if (!list.length) {
      wrap.innerHTML = `<div class="empty-inline"><p>هنوز تیکتی ثبت نکرده‌اید.</p><a class="btn btn-primary btn-sm" href="tickets.html">ثبت تیکت جدید</a></div>`;
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>شماره</th><th>موضوع</th><th>وضعیت</th><th>آخرین بروزرسانی</th><th></th></tr></thead>
          <tbody>
            ${list.slice(0,5).map(t => {
              const m = ticketStatusMeta(t.status);
              return `<tr>
                <td class="tabular fw-600">${escapeHTML(t.code)}</td>
                <td>${escapeHTML(t.subject)}</td>
                <td><span class="status-pill ${m.class}">${m.label}</span></td>
                <td>${fmtDate(t.updatedAt || t.createdAt)}</td>
                <td><a class="small-btn" href="tickets.html?id=${encodeURIComponent(t.id)}">مشاهده</a></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }
  /* ---------- Modal helpers ---------- */
  function openModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.add('open');
    m.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    const m = document.getElementById(id);
    if (!m) return;
    m.classList.remove('open');
    m.setAttribute('aria-hidden', 'true');
    if (!$('.modal.open')) document.body.style.overflow = '';
  }
  function initModals() {
    $$(".modal").forEach(modal => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal || e.target.closest("[data-close-modal]")) {
          closeModal(modal.id);
        }
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") $$(".modal.open").forEach(m => closeModal(m.id));
    });
  }

  /* ---------- Wishlist page ---------- */
  function initWishlistPage() {
    const wrap = $("#wishlist-page-list");
    if (!wrap) return;
    function render() {
      const ids = getWishlist();
      const items = ids.map(id => getProduct(id)).filter(Boolean);
      const count = $("#wishlist-count");
      if (count) count.textContent = toFa(items.length);
      if (!items.length) {
        wrap.innerHTML = `<div class="empty-state"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20.8 8.6a4.5 4.5 0 0 0-7.8-3L12 6.6l-1-1a4.5 4.5 0 0 0-7.8 3c0 1.5.6 2.9 1.7 3.9L12 19.7l7.1-7.2c1.1-1 1.7-2.4 1.7-3.9Z"/></svg></div><h3>لیست علاقه‌مندی‌های شما خالی است</h3><p>محصولات مورد علاقه خود را ذخیره کنید تا بعداً سریع‌تر به آن‌ها دسترسی داشته باشید.</p><a class="btn btn-primary" href="products.html">مشاهده محصولات</a></div>`;
        return;
      }
      wrap.innerHTML = `<div class="products-grid">${items.map(productCard).join("")}</div>`;
      bindProductCardActions(wrap);
    }
    render();
    document.addEventListener("wishlist:changed", render);
  }

  /* ---------- Tracking page ---------- */
  function initTrackingPage() {
    const form = $("#tracking-form");
    if (!form) return;
    const input = $("#tracking-page-code");
    const result = $("#tracking-page-result");
    const prefill = getParam("order") || "";

    function render(code) {
      const clean = toEnDigits(code || "").trim();
      if (!clean) {
        result.innerHTML = `<div class="notice-bar">برای مشاهده وضعیت سفارش، شماره سفارش را وارد کنید. اگر وارد حساب کاربری خود شده باشید، سفارش‌های شما به صورت خودکار قابل انتخاب هستند.</div>`;
        return;
      }
      if (!isLoggedIn()) {
        result.innerHTML = `<div class="alert alert-info">برای پیگیری سفارش باید وارد حساب کاربری شوید. <a class="link-accent" href="login.html?redirect=${encodeURIComponent('tracking.html?order='+clean)}">ورود به حساب</a></div>`;
        return;
      }
      const orders = getOrders();
      const order = orders.find(o => o.orderNo.toLowerCase() === clean.toLowerCase() || o.id === clean);
      if (!order) {
        result.innerHTML = `<div class="form-message show error">سفارشی با این شماره در حساب شما یافت نشد.</div>`;
        return;
      }
      const statusIndex = { processing: 1, confirmed: 2, shipped: 3, delivered: 4, cancelled: 1 };
      const current = statusIndex[order.status] ?? 1;
      const steps = [
        { label: 'ثبت سفارش', desc: `سفارش در ${fmtDateTime(order.createdAt)} ثبت شد.` },
        { label: 'تایید و پردازش', desc: 'سفارش بررسی و تایید شده است.' },
        { label: 'آماده‌سازی و بسته‌بندی', desc: 'کالاها در انبار کنترل و بسته‌بندی می‌شوند.' },
        { label: 'ارسال', desc: 'مرسوله تحویل حامل شده است.' },
        { label: 'تحویل', desc: 'مرسوله به گیرنده تحویل داده می‌شود.' }
      ];
      result.innerHTML = `
        <div class="panel" style="margin-top:18px;">
          <div style="display:flex;justify-content:space-between;gap:16px;align-items:flex-start;flex-wrap:wrap;margin-bottom:20px;">
            <div>
              <div style="font-size:20px;font-weight:800;margin-bottom:4px;">سفارش ${escapeHTML(order.orderNo)}</div>
              <div class="muted" style="font-size:14px;">${fmtDateTime(order.createdAt)} | مبلغ ${money(order.total)}</div>
            </div>
            ${formatOrderStatus(order)}
          </div>
          <div class="tracking-timeline">
            ${steps.map((s, i) => {
              const cls = i < current ? 'done' : (i === current ? 'current' : '');
              return `<div class="timeline-item ${cls}"><div class="timeline-marker"><span class="timeline-dot"></span><span class="timeline-line"></span></div><div class="timeline-content"><h4>${s.label}</h4><p>${i <= current ? s.desc : 'در انتظار انجام'}</p></div></div>`;
            }).join('')}
          </div>
          <div style="margin-top:10px;"><a class="btn btn-outline btn-sm" href="account.html?tab=orders">مشاهده همه سفارش‌ها</a></div>
        </div>`;
    }

    // show user's orders quick pick
    const listWrap = $("#tracking-user-orders");
    if (listWrap) {
      if (isLoggedIn()) {
        const orders = getOrders();
        if (orders.length) {
          listWrap.innerHTML = `
            <div class="panel" style="margin-top:20px;">
              <div class="panel-header" style="margin-bottom:14px;"><div><h2 style="font-size:18px;">سفارش‌های شما</h2><p>برای مشاهده وضعیت، روی سفارش کلیک کنید.</p></div></div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>شماره سفارش</th><th>تاریخ</th><th>وضعیت</th><th></th></tr></thead>
                  <tbody>
                    ${orders.slice(0,6).map(o => `<tr><td class="tabular fw-600">${escapeHTML(o.orderNo)}</td><td>${fmtDate(o.createdAt)}</td><td>${formatOrderStatus(o)}</td><td><button type="button" class="small-btn js-track-pick" data-code="${escapeHTML(o.orderNo)}">پیگیری</button></td></tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>`;
          listWrap.querySelectorAll('.js-track-pick').forEach(btn => btn.addEventListener('click', () => {
            input.value = btn.dataset.code;
            render(btn.dataset.code);
            window.scrollTo({ top: form.getBoundingClientRect().top + window.scrollY - 120, behavior: 'smooth' });
          }));
        } else {
          listWrap.innerHTML = `<div class="panel" style="margin-top:20px;"><div class="empty-inline"><p>هنوز سفارشی ثبت نشده است.</p><a class="btn btn-primary btn-sm" href="products.html">مشاهده محصولات</a></div></div>`;
        }
      } else {
        listWrap.innerHTML = `<div class="panel" style="margin-top:20px;"><div class="empty-inline"><p>برای مشاهده سفارش‌های خود وارد حساب کاربری شوید.</p><a class="btn btn-primary btn-sm" href="login.html?redirect=tracking.html">ورود به حساب</a></div></div>`;
      }
    }

    if (prefill) { input.value = prefill; render(prefill); }
    else render('');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      render(input.value);
    });
  }
  /* ---------- Contact page ---------- */
  function initContact() {
    const form = $("#contact-form");
    if (!form) return;
    const subjectParam = getParam('subject');
    const productId = getParam('product');
    if (subjectParam) $("#c-subject").value = subjectParam;
    if (productId) {
      const p = getProduct(productId);
      if (p) {
        $("#c-message").value = `سلام،\nبرای محصول «${p.name}» با کد فنی ${p.sku} درخواست استعلام موجودی و قیمت دارم.\n\nلطفاً شرایط تامین را اعلام کنید.`;
        if (!subjectParam) $("#c-subject").value = "استعلام موجودی و قیمت";
      }
    }
    const profile = getProfile();
    if (profile) {
      if (profile.fullName && !$("#c-name").value) $("#c-name").value = profile.fullName;
      if (profile.phone && !$("#c-phone").value) $("#c-phone").value = profile.phone;
      const user = currentUser();
      if (user?.email && !$("#c-email").value) $("#c-email").value = user.email;
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearForm(form);
      const name = $("#c-name").value.trim();
      const phone = toEnDigits($("#c-phone").value).trim();
      const email = normalizeEmail($("#c-email").value);
      const subject = $("#c-subject").value.trim();
      const message = $("#c-message").value.trim();
      let ok = true;
      if (name.length < 3) { setErr('c-name','نام و نام خانوادگی را وارد کنید.'); ok=false; }
      if (!/^0?9\d{9}$/.test(phone.replace(/\s+/g,'')) && !/^0\d{10}$/.test(phone.replace(/\s+/g,''))) { setErr('c-phone','شماره تماس معتبر وارد کنید.'); ok=false; }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setErr('c-email','ایمیل معتبر وارد کنید.'); ok=false; }
      if (subject.length < 3) { setErr('c-subject','موضوع پیام را وارد کنید.'); ok=false; }
      if (message.length < 10) { setErr('c-message','متن پیام را کامل‌تر بنویسید.'); ok=false; }
      if (!ok) return;

      saveContactMessage({ name, phone, email, subject, message, productId: productId || null });
      form.reset();
      // keep identity
      if (profile?.fullName) $("#c-name").value = profile.fullName;
      if (profile?.phone) $("#c-phone").value = profile.phone;
      if (currentUser()?.email) $("#c-email").value = currentUser().email;
      showFormMsg(form, "پیام شما با موفقیت ثبت شد. کارشناسان ما در ساعات کاری با شما تماس می‌گیرند.", "success");
    });
  }

  /* ---------- Order success ---------- */
  function initOrderSuccess() {
    const root = $("#order-success-root");
    if (!root) return;
    if (!isLoggedIn()) { window.location.href = "login.html"; return; }
    const id = getParam("order");
    const order = getOrderById(id);
    if (!order) {
      root.innerHTML = `<div class="success-card"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg></div><h1>سفارشی یافت نشد</h1><p class="lead">اطلاعات این سفارش در دسترس نیست. می‌توانید سفارش‌های خود را در حساب کاربری مشاهده کنید.</p><div class="success-actions"><a class="btn btn-primary" href="account.html?tab=orders">مشاهده سفارش‌ها</a><a class="btn btn-outline" href="products.html">فروشگاه</a></div></div>`;
      return;
    }
    root.innerHTML = `
      <div class="success-card">
        <div class="success-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></div>
        <h1>سفارش شما با موفقیت ثبت شد</h1>
        <p class="lead">از اعتماد شما سپاسگزاریم. سفارش شما ثبت شده و کارشناسان صنعت‌تامین برای هماهنگی ارسال با شما تماس می‌گیرند.</p>
        <div class="order-code-box">
          <span>شماره سفارش</span>
          <strong>${escapeHTML(order.orderNo)}</strong>
        </div>
        <div class="success-details">
          <h2>جزئیات سفارش</h2>
          <div class="detail-row"><span class="k">تاریخ ثبت</span><span class="v">${fmtDateTime(order.createdAt)}</span></div>
          <div class="detail-row"><span class="k">نام گیرنده</span><span class="v">${escapeHTML(order.customer?.name || '-')}</span></div>
          <div class="detail-row"><span class="k">روش ارسال</span><span class="v">${escapeHTML(order.shippingMethod || '-')}</span></div>
          <div class="detail-row"><span class="k">روش پرداخت</span><span class="v">${escapeHTML(order.paymentMethod || '-')}</span></div>
          <div class="detail-row"><span class="k">مبلغ پرداختی</span><span class="v">${money(order.total)}</span></div>
        </div>
        <div class="success-actions">
          <a class="btn btn-primary" href="account.html?tab=orders">مشاهده سفارش‌ها</a>
          <a class="btn btn-outline" href="tracking.html?order=${encodeURIComponent(order.orderNo)}">پیگیری سفارش</a>
          <a class="btn btn-ghost" href="products.html">ادامه خرید</a>
        </div>
      </div>`;
  }
  /* ---------- Tickets page ---------- */
  function initTickets() {
    const root = $("#tickets-root");
    if (!root) return;
    if (!isLoggedIn()) { window.location.href = "login.html?redirect=tickets.html"; return; }

    const listWrap = $("#tickets-list");
    const threadWrap = $("#ticket-thread");
    const searchInput = $("#ticket-search");
    const filterSelect = $("#ticket-filter");
    let selectedId = getParam('id') || null;
    let query = '';
    let filter = 'all';

    function getFiltered() {
      let list = getTickets();
      if (filter !== 'all') list = list.filter(t => t.status === filter);
      if (query) {
        const q = query.toLowerCase();
        list = list.filter(t => (t.subject + ' ' + t.code + ' ' + t.department).toLowerCase().includes(q));
      }
      return list;
    }

    function renderList() {
      const list = getFiltered();
      const all = getTickets();
      $("#ticket-count").textContent = toFa(all.length);
      $("#ticket-open-count").textContent = toFa(all.filter(t=>t.status!=='closed').length);
      if (!list.length) {
        listWrap.innerHTML = `<div class="empty-inline" style="margin:16px;"><p>تیکتی یافت نشد.</p></div>`;
        return;
      }
      if (!selectedId || !list.find(t=>t.id===selectedId)) selectedId = list[0].id;
      listWrap.innerHTML = list.map(t => {
        const m = ticketStatusMeta(t.status);
        const last = t.messages[t.messages.length - 1];
        return `
          <button type="button" class="ticket-item ${t.id===selectedId?'active':''}" data-ticket-id="${t.id}">
            <div class="ticket-item-top">
              <span class="ticket-item-code">${escapeHTML(t.code)}</span>
              <span class="status-pill ${m.class}">${m.label}</span>
            </div>
            <h3>${escapeHTML(t.subject)}</h3>
            <p>${escapeHTML(last?.text || '')}</p>
          </button>`;
      }).join('');
      listWrap.querySelectorAll('[data-ticket-id]').forEach(btn => btn.addEventListener('click', () => {
        selectedId = btn.dataset.ticketId;
        renderList();
        renderThread();
      }));
    }

    function renderThread() {
      const list = getTickets();
      const t = list.find(x=>x.id===selectedId);
      if (!t) {
        threadWrap.innerHTML = `<div class="empty-state" style="margin:24px;border:0;"><div class="empty-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div><h3>تیکتی انتخاب نشده است</h3><p>یک تیکت را از فهرست انتخاب کنید یا تیکت جدید ثبت کنید.</p></div>`;
        return;
      }
      const m = ticketStatusMeta(t.status);
      threadWrap.innerHTML = `
        <div class="ticket-thread-head">
          <div>
            <h2>${escapeHTML(t.subject)}</h2>
            <div class="ticket-thread-meta">
              <span>شماره: <span class="tabular">${escapeHTML(t.code)}</span></span>
              <span>دپارتمان: ${escapeHTML(t.department)}</span>
              <span>اولویت: ${escapeHTML(priorityLabel(t.priority))}</span>
              ${t.orderNo ? `<span>سفارش: <span class="tabular">${escapeHTML(t.orderNo)}</span></span>` : ''}
            </div>
          </div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <span class="status-pill ${m.class}">${m.label}</span>
            ${t.status !== 'closed' ? `<button type="button" class="small-btn danger" id="close-ticket-btn">بستن تیکت</button>` : ''}
          </div>
        </div>
        <div class="ticket-messages" id="ticket-messages">
          ${t.messages.map(msg => `
            <div class="message ${msg.from === 'user' ? 'user' : 'support'}">
              <div class="message-head">
                <span class="message-author">${escapeHTML(msg.name || (msg.from==='user'?'شما':'پشتیبانی'))}</span>
                <span class="message-time">${fmtDateTime(msg.at)}</span>
              </div>
              <p class="message-body">${escapeHTML(msg.text)}</p>
              ${msg.attachment ? `<div style="margin-top:10px;font-size:12px;color:#6A747C;">پیوست: ${escapeHTML(msg.attachment)}</div>` : ''}
            </div>`).join('')}
        </div>
        ${t.status !== 'closed' ? `
        <div class="ticket-reply">
          <form id="reply-form">
            <label for="reply-text" class="sr-only">پاسخ</label>
            <textarea id="reply-text" class="field-input" placeholder="پاسخ خود را بنویسید..." required></textarea>
            <div class="ticket-reply-actions">
              <span class="mini-note">پاسخ شما در همین گفتگو ثبت می‌شود.</span>
              <button type="submit" class="btn btn-primary btn-sm">ارسال پاسخ</button>
            </div>
          </form>
        </div>` : `<div class="ticket-closed-note">این تیکت بسته شده است. برای موضوع جدید، یک تیکت جدید ثبت کنید.</div>`}
      `;

      $("#close-ticket-btn")?.addEventListener("click", () => {
        if (confirm("این تیکت بسته شود؟")) { closeTicket(t.id); renderList(); renderThread(); showToast("تیکت بسته شد."); }
      });
      $("#reply-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = $("#reply-text").value.trim();
        if (text.length < 3) { showToast("متن پاسخ را وارد کنید.", "error"); return; }
        const res = replyTicket(t.id, text);
        if (!res.ok) { showToast(res.message, "error"); return; }
        renderList(); renderThread();
        showToast("پاسخ شما ثبت شد.");
      });
    }

    if (searchInput) searchInput.addEventListener('input', debounce(() => { query = searchInput.value.trim(); renderList(); }, 250));
    if (filterSelect) filterSelect.addEventListener('change', () => { filter = filterSelect.value; renderList(); renderThread(); });

    // new ticket
    const newForm = $("#new-ticket-form");
    if (newForm) newForm.addEventListener("submit", (e) => {
      e.preventDefault();
      clearForm(newForm);
      const subject = $("#tk-subject").value.trim();
      const department = $("#tk-department").value;
      const priority = $("#tk-priority").value;
      const orderNo = $("#tk-order").value.trim();
      const message = $("#tk-message").value.trim();
      const file = $("#tk-file").files[0];
      let ok = true;
      if (subject.length < 5) { setErr('tk-subject','موضوع تیکت را کامل‌تر وارد کنید.'); ok=false; }
      if (message.length < 10) { setErr('tk-message','متن پیام را کامل‌تر بنویسید.'); ok=false; }
      if (!ok) return;
      const res = createTicket({ subject, department, priority, orderNo, message, attachmentName: file ? file.name : '' });
      if (!res.ok) { showFormMsg(newForm, res.message, 'error'); return; }
      newForm.reset();
      closeModal('new-ticket-modal');
      selectedId = res.ticket.id;
      renderList(); renderThread();
      showToast('تیکت جدید ثبت شد.');
    });

    $("#open-new-ticket")?.addEventListener('click', () => openModal('new-ticket-modal'));

    renderList();
    renderThread();
  }

  function priorityLabel(p) {
    return ({ low:'کم', normal:'عادی', high:'فوری' })[p] || 'عادی';
  }
  /* ---------- Bootstrap ---------- */
  function boot() {
    initModals();
    const page = document.body.dataset.page;
    switch (page) {
      case 'home': initHome(); break;
      case 'products': initProducts(); break;
      case 'product': initProduct(); break;
      case 'cart': initCart(); break;
      case 'checkout': initCheckout(); break;
      case 'login': initLogin(); break;
      case 'register': initRegister(); break;
      case 'account': initAccount(); break;
      case 'wishlist': initWishlistPage(); break;
      case 'tracking': initTrackingPage(); break;
      case 'contact': initContact(); break;
      case 'order-success': initOrderSuccess(); break;
      case 'tickets': initTickets(); break;
      default: break;
    }

    // account tracking button
    const trackBtn = document.getElementById('tracking-search-btn');
    if (trackBtn) {
      trackBtn.addEventListener('click', () => {
        const code = document.getElementById('tracking-code')?.value || '';
        renderTracking(code);
      });
      document.getElementById('tracking-code')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); renderTracking(document.getElementById('tracking-code').value); }
      });
      // prefill from param
      const orderParam = getParam('order');
      if (orderParam && document.getElementById('tracking-code')) {
        document.getElementById('tracking-code').value = orderParam;
      }
    }

    // generic reveal for inquiry links with product param on contact (handled)
  }

  let booted = false;
  function safeBoot() {
    if (booted) return;
    booted = true;
    boot();
  }

  // app.js dispatches st:ready after initCommon + protectPage
  document.addEventListener('st:ready', safeBoot);

  // Fallback if st:ready was missed (e.g. script order changed)
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (!booted && window.ST) safeBoot();
    });
  } else if (window.ST && window.ST._pageAllowed !== undefined) {
    safeBoot();
  } else {
    setTimeout(() => { if (!booted) safeBoot(); }, 0);
  }

  // expose for inline-safe handlers if needed
  window.ST.openModal = openModal;
  window.ST.closeModal = closeModal;
})();
