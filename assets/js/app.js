/* ==========================================
   صنعت‌تامین - Core App (storage/auth/shop/ui)
   ========================================== */
(function () {
  "use strict";

  const KEYS = {
    users: "st_users",
    session: "st_session",
    cart: "st_cart",
    wishlist: "st_wishlist",
    orders: "st_orders",
    addresses: "st_addresses",
    tickets: "st_tickets",
    profiles: "st_profiles",
    notifications: "st_notifications",
    contacts: "st_contacts"
  };

  /* ---------- Utils ---------- */
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
  const uid = (p = "id") => p + "_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const todayISO = () => new Date().toISOString();
  const faDigits = ["۰","۱","۲","۳","۴","۵","۶","۷","۸","۹"];
  const toFa = (val) => String(val ?? "").replace(/\d/g, (d) => faDigits[d]);
  const toEnDigits = (str) => String(str ?? "")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const normalizeEmail = (email) => toEnDigits(email).trim().toLowerCase();
  const formatPrice = (n) => toFa(Number(n || 0).toLocaleString("en-US"));
  const toman = (n) => formatPrice(n) + " تومان";
  const escapeHTML = (str) => String(str ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const getParam = (name) => new URLSearchParams(window.location.search).get(name);
  const setParams = (obj) => {
    const url = new URL(window.location.href);
    Object.entries(obj).forEach(([k,v]) => {
      if (v === null || v === undefined || v === "") url.searchParams.delete(k);
      else url.searchParams.set(k, v);
    });
    return url;
  };
  const debounce = (fn, ms=300) => { let t; return (...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a), ms); }; };

  const STORAGE = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
      catch { return fallback; }
    },
    set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
    remove(key) { localStorage.removeItem(key); }
  };

  /* ---------- Data ---------- */
  const DATA = window.STORE_DATA || { products: [], categories: [], brand: {} };
  const products = DATA.products || [];
  const categories = DATA.categories || [];
  const brand = DATA.brand || {};
  const getProduct = (id) => products.find(p => p.id === id);
  const getCategory = (id) => categories.find(c => c.id === id);
  const productUrl = (id) => `product.html?id=${encodeURIComponent(id)}`;
  const categoryUrl = (id) => `products.html?category=${encodeURIComponent(id)}`;

  function stockBadge(stock) {
    if (stock === "in-stock") return '<span class="status-pill status-success">موجود در انبار</span>';
    if (stock === "low-stock") return '<span class="status-pill status-warning">موجودی محدود</span>';
    return '<span class="status-pill status-danger">سفارش تامین</span>';
  }
  function stockLabel(stock) {
    if (stock === "in-stock") return "موجود در انبار";
    if (stock === "low-stock") return "موجودی محدود";
    return "سفارش تامین";
  }
  function categoryIcon(name) {
    const icons = {
      bearing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="3"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>',
      hydraulic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v6"></path><path d="M8 8h8l2 4-2 4H8L6 12l2-4Z"></path><path d="M6 12H2M22 12h-4M12 16v6"></path></svg>',
      gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8 1 1 0 0 0 .6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.5.1Z"></path></svg>',
      pneumatic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7h8l2 5-2 5H8L6 12l2-5Z"></path><path d="M12 7V3M12 21v-4M6 12H2M22 12h-4"></path></svg>',
      seal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="4"></circle><path d="M4 12h4M16 12h4"></path></svg>',
      sensor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v4"></path><path d="M8 6h8"></path><rect x="9" y="8" width="6" height="8" rx="2"></rect><path d="M9 16v4l3 2 3-2v-4"></path></svg>'
    };
    return icons[name] || icons.bearing;
  }

  /* ---------- Auth ---------- */
  const getUsers = () => STORAGE.get(KEYS.users, []);
  const saveUsers = (users) => STORAGE.set(KEYS.users, users);
  const getSession = () => STORAGE.get(KEYS.session, null);
  const setSession = (session) => STORAGE.set(KEYS.session, session);
  const clearSession = () => STORAGE.remove(KEYS.session);
  const currentUser = () => {
    const session = getSession();
    if (!session || !session.userId) return null;
    return getUsers().find(u => u.id === session.userId) || null;
  };
  const isLoggedIn = () => !!currentUser();

  function registerUser(email, password) {
    const normalized = normalizeEmail(email);
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return { ok: false, message: "لطفاً یک ایمیل معتبر وارد کنید." };
    }
    if (!password || String(password).length < 6) {
      return { ok: false, message: "رمز عبور باید حداقل ۶ کاراکتر باشد." };
    }
    const users = getUsers();
    if (users.some(u => u.email === normalized)) {
      return { ok: false, message: "حسابی با این ایمیل قبلاً ثبت شده است. وارد شوید." };
    }
    const user = { id: uid("usr"), email: normalized, password: String(password), createdAt: todayISO() };
    users.push(user);
    saveUsers(users);
    // init profile
    const profiles = STORAGE.get(KEYS.profiles, {});
    profiles[user.id] = { fullName: "", phone: "", company: "", nationalId: "", jobTitle: "", email: normalized };
    STORAGE.set(KEYS.profiles, profiles);
    // init notifications
    const notifs = STORAGE.get(KEYS.notifications, {});
    notifs[user.id] = { orderEmail: true, orderSms: false, promoEmail: false };
    STORAGE.set(KEYS.notifications, notifs);
    setSession({ userId: user.id, email: normalized });
    mergeGuestCartToUser(user.id);
    return { ok: true, user };
  }

  function loginUser(email, password) {
    const normalized = normalizeEmail(email);
    const users = getUsers();
    const user = users.find(u => u.email === normalized && u.password === String(password));
    if (!user) return { ok: false, message: "ایمیل یا رمز عبور نادرست است." };
    setSession({ userId: user.id, email: user.email });
    mergeGuestCartToUser(user.id);
    return { ok: true, user };
  }

  function logoutUser() { clearSession(); }

  function requireAuth(redirectTo) {
    if (isLoggedIn()) return true;
    const target = redirectTo || (window.location.pathname.split("/").pop() + window.location.search);
    window.location.href = `login.html?redirect=${encodeURIComponent(target)}`;
    return false;
  }

  function getProfile() {
    const user = currentUser();
    if (!user) return null;
    const profiles = STORAGE.get(KEYS.profiles, {});
    return { email: user.email, fullName: "", phone: "", company: "", nationalId: "", jobTitle: "", ...(profiles[user.id] || {}) };
  }
  function saveProfile(patch) {
    const user = currentUser();
    if (!user) return;
    const profiles = STORAGE.get(KEYS.profiles, {});
    profiles[user.id] = { ...(profiles[user.id] || {}), ...patch, email: user.email };
    STORAGE.set(KEYS.profiles, profiles);
  }
  function getNotifications() {
    const user = currentUser();
    const notifs = STORAGE.get(KEYS.notifications, {});
    if (!user) return { orderEmail: true, orderSms: false, promoEmail: false };
    return { orderEmail: true, orderSms: false, promoEmail: false, ...(notifs[user.id] || {}) };
  }
  function saveNotifications(patch) {
    const user = currentUser();
    if (!user) return;
    const notifs = STORAGE.get(KEYS.notifications, {});
    notifs[user.id] = { ...(notifs[user.id] || {}), ...patch };
    STORAGE.set(KEYS.notifications, notifs);
  }
  function changePassword(currentPassword, newPassword) {
    const user = currentUser();
    if (!user) return { ok: false, message: "ابتدا وارد حساب شوید." };
    if (user.password !== String(currentPassword)) return { ok: false, message: "رمز عبور فعلی نادرست است." };
    if (!newPassword || String(newPassword).length < 6) return { ok: false, message: "رمز عبور جدید باید حداقل ۶ کاراکتر باشد." };
    const users = getUsers();
    const idx = users.findIndex(u => u.id === user.id);
    if (idx === -1) return { ok: false, message: "کاربر یافت نشد." };
    users[idx].password = String(newPassword);
    saveUsers(users);
    return { ok: true };
  }
  /* ---------- Cart ---------- */
  function cartKey() {
    const user = currentUser();
    return user ? `${KEYS.cart}_${user.id}` : KEYS.cart;
  }
  function getCart() { return STORAGE.get(cartKey(), []); }
  function saveCart(items) { STORAGE.set(cartKey(), items); updateCartBadges(); }
  function cartCount() { return getCart().reduce((s, i) => s + Number(i.qty || 0), 0); }
  function cartTotal() { return getCart().reduce((s, i) => s + (Number(i.price || 0) * Number(i.qty || 0)), 0); }
  function addToCart(productId, qty = 1) {
    const p = getProduct(productId);
    if (!p) return { ok: false, message: "محصول یافت نشد." };
    if (p.stock === "preorder") return { ok: false, message: "این کالا در حال حاضر فقط قابل استعلام است." };
    const cart = getCart();
    const item = cart.find(i => i.productId === productId);
    const max = Math.max(1, Number(p.stockCount || 99));
    if (item) {
      item.qty = Math.min(max, Number(item.qty) + Number(qty));
    } else {
      cart.push({ productId, qty: Math.min(max, Math.max(1, Number(qty))), price: p.price, name: p.name, sku: p.sku, image: p.image, brand: p.brand, slug: p.slug });
    }
    saveCart(cart);
    return { ok: true, message: "محصول به سبد خرید اضافه شد." };
  }
  function updateCartQty(productId, qty) {
    let cart = getCart();
    const item = cart.find(i => i.productId === productId);
    if (!item) return;
    const p = getProduct(productId);
    const max = Math.max(1, Number(p?.stockCount || 99));
    const q = Math.max(1, Math.min(max, Number(qty) || 1));
    item.qty = q;
    saveCart(cart);
  }
  function removeFromCart(productId) {
    saveCart(getCart().filter(i => i.productId !== productId));
  }
  function clearCart() { saveCart([]); }
  function mergeGuestCartToUser(userId) {
    const guest = STORAGE.get(KEYS.cart, []);
    if (!guest.length) return;
    const userKey = `${KEYS.cart}_${userId}`;
    const userCart = STORAGE.get(userKey, []);
    guest.forEach(g => {
      const ex = userCart.find(i => i.productId === g.productId);
      if (ex) ex.qty = Number(ex.qty) + Number(g.qty);
      else userCart.push(g);
    });
    STORAGE.set(userKey, userCart);
    STORAGE.remove(KEYS.cart);
  }

  /* ---------- Wishlist ---------- */
  function wishKey() { const u = currentUser(); return u ? `${KEYS.wishlist}_${u.id}` : KEYS.wishlist; }
  function getWishlist() { return STORAGE.get(wishKey(), []); }
  function saveWishlist(ids) { STORAGE.set(wishKey(), ids); updateWishBadges(); }
  function toggleWishlist(productId) {
    const list = getWishlist();
    const idx = list.indexOf(productId);
    if (idx === -1) { list.push(productId); saveWishlist(list); return { ok: true, active: true, message: "به علاقه‌مندی‌ها اضافه شد." }; }
    list.splice(idx, 1); saveWishlist(list); return { ok: true, active: false, message: "از علاقه‌مندی‌ها حذف شد." };
  }
  function isWished(productId) { return getWishlist().includes(productId); }

  /* ---------- Orders ---------- */
  function ordersKey() { const u = currentUser(); return u ? `${KEYS.orders}_${u.id}` : null; }
  function getOrders() { const k = ordersKey(); return k ? STORAGE.get(k, []) : []; }
  function saveOrders(list) { const k = ordersKey(); if (k) STORAGE.set(k, list); }
  function placeOrder(payload) {
    const user = currentUser();
    if (!user) return { ok: false, message: "ابتدا وارد حساب شوید." };
    const cart = getCart();
    if (!cart.length) return { ok: false, message: "سبد خرید خالی است." };
    const orderNo = "ST-" + toEnDigits(new Date().toLocaleDateString("fa-IR")).replace(/[^\d]/g, "").slice(-6) + "-" + Math.floor(1000 + Math.random()*9000);
    const order = {
      id: uid("ord"),
      orderNo,
      userId: user.id,
      items: cart.map(i => ({...i})),
      subtotal: cartTotal(),
      discount: Number(payload.discount || 0),
      discountCode: payload.discountCode || "",
      shippingCost: Number(payload.shippingCost || 0),
      shippingMethod: payload.shippingMethod || "",
      paymentMethod: payload.paymentMethod || "",
      total: Math.max(0, cartTotal() - Number(payload.discount || 0) + Number(payload.shippingCost || 0)),
      customer: payload.customer,
      address: payload.address,
      note: payload.note || "",
      status: "processing",
      statusLabel: "در حال پردازش",
      createdAt: todayISO()
    };
    const orders = getOrders();
    orders.unshift(order);
    saveOrders(orders);
    clearCart();
    return { ok: true, order };
  }
  function getOrderById(id) { return getOrders().find(o => o.id === id || o.orderNo === id) || null; }
  function statusMeta(status) {
    const map = {
      processing: { label: "در حال پردازش", class: "status-warning" },
      confirmed: { label: "تایید شده", class: "status-info" },
      shipped: { label: "ارسال شده", class: "status-info" },
      delivered: { label: "تحویل شده", class: "status-success" },
      cancelled: { label: "لغو شده", class: "status-danger" }
    };
    return map[status] || map.processing;
  }

  /* ---------- Addresses ---------- */
  function addrKey() { const u = currentUser(); return u ? `${KEYS.addresses}_${u.id}` : null; }
  function getAddresses() { const k = addrKey(); return k ? STORAGE.get(k, []) : []; }
  function saveAddresses(list) { const k = addrKey(); if (k) STORAGE.set(k, list); }
  function upsertAddress(addr) {
    const list = getAddresses();
    if (addr.isDefault) list.forEach(a => a.isDefault = false);
    if (addr.id) {
      const idx = list.findIndex(a => a.id === addr.id);
      if (idx > -1) list[idx] = { ...list[idx], ...addr };
      else list.push(addr);
    } else {
      addr.id = uid("adr");
      if (!list.length) addr.isDefault = true;
      list.push(addr);
    }
    // ensure one default
    if (list.length && !list.some(a => a.isDefault)) list[0].isDefault = true;
    saveAddresses(list);
    return addr;
  }
  function deleteAddress(id) { saveAddresses(getAddresses().filter(a => a.id !== id)); }
  function setDefaultAddress(id) {
    const list = getAddresses();
    list.forEach(a => a.isDefault = a.id === id);
    saveAddresses(list);
  }
  function getDefaultAddress() { return getAddresses().find(a => a.isDefault) || getAddresses()[0] || null; }

  /* ---------- Tickets ---------- */
  function ticketKey() { const u = currentUser(); return u ? `${KEYS.tickets}_${u.id}` : null; }
  function getTickets() { const k = ticketKey(); return k ? STORAGE.get(k, []) : []; }
  function saveTickets(list) { const k = ticketKey(); if (k) STORAGE.set(k, list); }
  function createTicket(payload) {
    const user = currentUser();
    if (!user) return { ok: false, message: "ابتدا وارد حساب شوید." };
    const ticket = {
      id: uid("tkt"),
      code: "T-" + Math.floor(10000 + Math.random()*90000),
      userId: user.id,
      subject: payload.subject.trim(),
      department: payload.department,
      priority: payload.priority,
      orderNo: payload.orderNo || "",
      status: "open",
      statusLabel: "باز",
      createdAt: todayISO(),
      updatedAt: todayISO(),
      messages: [
        { from: "user", name: getProfile()?.fullName || "کاربر", text: payload.message.trim(), at: todayISO() }
      ]
    };
    if (payload.attachmentName) ticket.messages[0].attachment = payload.attachmentName;
    const list = getTickets();
    list.unshift(ticket);
    saveTickets(list);
    return { ok: true, ticket };
  }
  function replyTicket(ticketId, text) {
    const list = getTickets();
    const t = list.find(x => x.id === ticketId);
    if (!t) return { ok: false, message: "تیکت یافت نشد." };
    if (t.status === "closed") return { ok: false, message: "این تیکت بسته شده است." };
    t.messages.push({ from: "user", name: getProfile()?.fullName || "کاربر", text: String(text).trim(), at: todayISO() });
    t.updatedAt = todayISO();
    t.status = "waiting";
    t.statusLabel = "در انتظار بررسی";
    // auto support acknowledgement for demo-real behavior
    t.messages.push({
      from: "support",
      name: "کارشناس پشتیبانی صنعت‌تامین",
      text: "پیام شما دریافت شد. کارشناسان ما در ساعات کاری بررسی کرده و پاسخ نهایی را در همین گفتگو ثبت می‌کنند.",
      at: todayISO()
    });
    saveTickets(list);
    return { ok: true, ticket: t };
  }
  function closeTicket(ticketId) {
    const list = getTickets();
    const t = list.find(x => x.id === ticketId);
    if (!t) return { ok: false };
    t.status = "closed"; t.statusLabel = "بسته شده"; t.updatedAt = todayISO();
    saveTickets(list); return { ok: true };
  }
  function ticketStatusMeta(status) {
    const map = { open: {label:"باز", class:"status-info"}, waiting: {label:"در انتظار بررسی", class:"status-warning"}, answered: {label:"پاسخ داده شده", class:"status-success"}, closed: {label:"بسته شده", class:"status-muted"} };
    return map[status] || map.open;
  }

  /* ---------- Contacts ---------- */
  function saveContactMessage(payload) {
    const list = STORAGE.get(KEYS.contacts, []);
    list.unshift({ id: uid("msg"), ...payload, createdAt: todayISO() });
    STORAGE.set(KEYS.contacts, list);
  }
  /* ---------- UI Helpers ---------- */
  function showToast(message, type = "success") {
    let root = document.getElementById("toast-root");
    if (!root) { root = document.createElement("div"); root.id = "toast-root"; root.className = "toast-root"; root.setAttribute("aria-live","polite"); root.setAttribute("aria-atomic","true"); document.body.appendChild(root); }
    const t = document.createElement("div");
    t.className = `toast toast-${type}`;
    t.textContent = message;
    root.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 250); }, 2600);
  }

  function updateCartBadges() {
    const count = cartCount();
    $$(".js-cart-count").forEach(el => {
      el.textContent = toFa(count);
      el.classList.toggle("show", count > 0);
    });
  }
  function updateWishBadges() {
    const count = getWishlist().length;
    $$(".js-wish-count").forEach(el => {
      el.textContent = toFa(count);
      el.classList.toggle("show", count > 0);
    });
  }
  function updateAuthLinks() {
    const logged = isLoggedIn();
    $$(".js-auth-link").forEach(a => {
      a.setAttribute("href", logged ? "account.html" : "login.html");
      const label = a.querySelector(".js-auth-label");
      if (label) label.textContent = logged ? "حساب کاربری" : "ورود / ثبت‌نام";
      a.setAttribute("aria-label", logged ? "حساب کاربری" : "ورود یا ثبت نام");
      a.title = logged ? "حساب کاربری" : "ورود / ثبت‌نام";
    });
    $$(".js-account-name").forEach(el => {
      const p = getProfile();
      el.textContent = (p && p.fullName) ? p.fullName : (logged ? "کاربر صنعت‌تامین" : "مهمان");
    });
  }

  function initHeader() {
    // mobile toggle
    const toggle = $(".mobile-toggle");
    const mobileNav = $(".mobile-nav");
    if (toggle && mobileNav) {
      toggle.addEventListener("click", () => {
        const open = mobileNav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    // header search
    $$(".js-search-form").forEach(form => {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const input = form.querySelector("input[name='q']");
        const q = (input?.value || "").trim();
        window.location.href = q ? `products.html?q=${encodeURIComponent(q)}` : "products.html";
      });
    });
    // mark active nav
    const path = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    $$(".nav-link[data-page]").forEach(link => {
      const page = (link.getAttribute("data-page") || "").toLowerCase();
      link.classList.toggle("active", page === path);
    });
    // prefill search
    const q = getParam("q");
    if (q) $$(".js-search-form input[name='q']").forEach(inp => { if (!inp.value) inp.value = q; });

    updateCartBadges();
    updateWishBadges();
    updateAuthLinks();
  }

  function fmtDate(iso) {
    try {
      const d = new Date(iso);
      return toFa(d.toLocaleDateString("fa-IR", { year:"numeric", month:"long", day:"numeric" }));
    } catch { return toFa(String(iso||"")); }
  }
  function fmtDateTime(iso) {
    try {
      const d = new Date(iso);
      return toFa(d.toLocaleDateString("fa-IR", { year:"numeric", month:"2-digit", day:"2-digit" })) + " ساعت " + toFa(d.toLocaleTimeString("fa-IR", { hour:"2-digit", minute:"2-digit" }));
    } catch { return toFa(String(iso||"")); }
  }

  /* ---------- Product Card ---------- */
  function productCard(p) {
    const wished = isWished(p.id);
    const stock = p.stock;
    const disabled = stock === "preorder";
    const btnLabel = disabled ? "استعلام موجودی" : "افزودن به سبد";
    const btnClass = disabled ? "btn btn-outline btn-sm js-inquiry-btn" : "btn btn-primary btn-sm js-add-cart";
    const btnAttrs = disabled ? `data-id="${p.id}"` : `data-id="${p.id}"`;
    return `
      <article class="product-card" data-product-id="${p.id}">
        <div class="product-card-media">
          <a href="${productUrl(p.id)}" class="product-card-image-link" aria-label="مشاهده ${escapeHTML(p.name)}">
            <img src="${p.image}" alt="${escapeHTML(p.name)}" loading="lazy">
          </a>
          <button type="button" class="wish-toggle ${wished ? "active":""}" data-wish-id="${p.id}" aria-label="${wished ? "حذف از علاقه‌مندی" : "افزودن به علاقه‌مندی"}" aria-pressed="${wished ? "true":"false"}">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="${wished ? "currentColor":"none"}" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20.8 8.6a4.5 4.5 0 0 0-7.8-3L12 6.6l-1-1a4.5 4.5 0 0 0-7.8 3c0 1.5.6 2.9 1.7 3.9L12 19.7l7.1-7.2c1.1-1 1.7-2.4 1.7-3.9Z"/></svg>
          </button>
          ${p.oldPrice ? '<span class="product-badge badge-sale">پیشنهاد ویژه</span>' : ''}
        </div>
        <div class="product-card-body">
          <div class="product-card-top">
            <span class="product-sku mono">${escapeHTML(p.sku)}</span>
            ${stockBadge(stock)}
          </div>
          <h3 class="product-card-title"><a href="${productUrl(p.id)}">${escapeHTML(p.name)}</a></h3>
          <p class="product-card-meta">${escapeHTML(p.brand)} | ${escapeHTML(p.categoryName)}</p>
        </div>
        <div class="product-card-footer">
          <div class="product-price">
            ${p.oldPrice ? `<span class="price-old">${toman(p.oldPrice)}</span>` : `<span class="price-label">قیمت واحد</span>`}
            <span class="price-current">${p.price ? toman(p.price) : "استعلام بگیرید"}</span>
          </div>
          <button type="button" class="${btnClass}" ${btnAttrs}>${btnLabel}</button>
        </div>
      </article>`;
  }

  function bindProductCardActions(root=document) {
    root.querySelectorAll(".js-add-cart").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const qty = Number(btn.getAttribute("data-qty") || 1);
        const res = addToCart(id, qty);
        showToast(res.message, res.ok ? "success" : "error");
      });
    });
    root.querySelectorAll(".js-inquiry-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        window.location.href = `contact.html?subject=${encodeURIComponent("استعلام موجودی محصول")}&product=${encodeURIComponent(id)}`;
      });
    });
    root.querySelectorAll(".wish-toggle").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-wish-id");
        const res = toggleWishlist(id);
        btn.classList.toggle("active", res.active);
        btn.setAttribute("aria-pressed", res.active ? "true":"false");
        btn.setAttribute("aria-label", res.active ? "حذف از علاقه‌مندی" : "افزودن به علاقه‌مندی");
        const svg = btn.querySelector("svg");
        if (svg) svg.setAttribute("fill", res.active ? "currentColor" : "none");
        // if on wishlist page, re-render marker
        document.dispatchEvent(new CustomEvent("wishlist:changed", { detail: { id, active: res.active } }));
        showToast(res.message, "success");
      });
    });
  }
  /* ---------- Shared page boot ---------- */
  function initCommon() {
    initHeader();
    initReveal();
    document.addEventListener("click", (e) => {
      const logout = e.target.closest("[data-action='logout']");
      if (logout) {
        e.preventDefault();
        logoutUser();
        showToast("از حساب کاربری خارج شدید.");
        setTimeout(() => { window.location.href = "index.html"; }, 500);
      }
    });
  }

  function initReveal() {
    // simple appearance (no heavy animation)
  }

  function setPageTitle() {}

  function getInitials(nameOrEmail) {
    const s = (nameOrEmail || "").trim();
    if (!s) return "کا";
    if (s.includes("@")) return s.split("@")[0].slice(0,1).toUpperCase();
    const parts = s.split(/\s+/).filter(Boolean);
    return parts.slice(0,2).map(p => p[0]).join(" ");
  }

  function protectPage() {
    const path = (window.location.pathname.split("/").pop() || "").toLowerCase();
    const protectedPages = ["account.html","checkout.html","tickets.html","order-success.html"];
    if (protectedPages.includes(path)) {
      return requireAuth(path + window.location.search);
    }
    return true;
  }

  function formatOrderStatus(order) {
    const m = statusMeta(order.status);
    return `<span class="status-pill ${m.class}">${m.label}</span>`;
  }

  // Expose global
  window.ST = {
    $, $$, uid, todayISO, toFa, toEnDigits, normalizeEmail, formatPrice, toman, escapeHTML,
    getParam, setParams, debounce, STORAGE, KEYS,
    DATA, products, categories, brand, getProduct, getCategory, productUrl, categoryUrl,
    stockBadge, stockLabel, categoryIcon,
    getUsers, saveUsers, getSession, setSession, clearSession, currentUser, isLoggedIn,
    registerUser, loginUser, logoutUser, requireAuth, getProfile, saveProfile,
    getNotifications, saveNotifications, changePassword,
    getCart, saveCart, cartCount, cartTotal, addToCart, updateCartQty, removeFromCart, clearCart,
    getWishlist, saveWishlist, toggleWishlist, isWished,
    getOrders, saveOrders, placeOrder, getOrderById, statusMeta, formatOrderStatus,
    getAddresses, saveAddresses, upsertAddress, deleteAddress, setDefaultAddress, getDefaultAddress,
    getTickets, saveTickets, createTicket, replyTicket, closeTicket, ticketStatusMeta,
    saveContactMessage,
    showToast, updateCartBadges, updateWishBadges, updateAuthLinks,
    initHeader, initCommon, protectPage, fmtDate, fmtDateTime, getInitials,
    productCard, bindProductCardActions
  };

  document.addEventListener("DOMContentLoaded", () => {
    // protect before rendering page-specific scripts rely on it
    window.ST._pageAllowed = protectPage();
    initCommon();
    document.dispatchEvent(new CustomEvent("st:ready", { detail: { allowed: window.ST._pageAllowed } }));
  });
})();


