// Wallencia storefront interactions
const data = WStore.load();
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => /^(https?:|data:image\/)/i.test(u) ? u : "";
const waLink = () => `https://wa.me/${String(data.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(data.whatsappMessage || "")}`;

// ---- Render content managed from the admin panel ----
WStore.announce(data.announcement);
document.querySelector("#wa-float").href = waLink();
document.querySelector("#wa-contact").href = waLink();
const fEmail = document.querySelector("#f-email");
fEmail.href = `mailto:${data.email}`; fEmail.textContent = data.email;
const fPhone = document.querySelector("#f-phone");
fPhone.href = `tel:${String(data.phone).replace(/[^\d+]/g, "")}`; fPhone.textContent = data.phone;
document.querySelector("#f-hours").textContent = data.hours;

const pad = n => String(n).padStart(2, "0");
if (data.heroes.length) {
  document.querySelector(".hero-slides").innerHTML = data.heroes.map((h, i) => `
    <article class="hero-slide${i === 0 ? " active" : ""}" style="--hero-image:url('${esc(safeUrl(h.image))}')">
      <div class="hero-shade"></div>
      <div class="hero-copy">
        <p class="eyebrow">${esc(h.eyebrow)}</p>
        <h1>${esc(h.line1)}<br><em>${esc(h.line2)}</em></h1>
        <p>${esc(h.text)}</p>
        <a class="light-button" href="${esc(h.link || "#bestsellers")}">${esc(h.button)} <span>↗</span></a>
      </div>
      <span class="slide-number">${pad(i + 1)} / ${pad(data.heroes.length)}</span>
    </article>`).join("");
  document.querySelector(".slider-dots").innerHTML = data.heroes.map((_, i) =>
    `<button class="dot${i === 0 ? " active" : ""}" aria-label="Slide ${i + 1}"></button>`).join("");
  if (data.heroes.length < 2) document.querySelectorAll(".slider-arrow, .slider-dots").forEach(el => el.hidden = true);
}

// Offer banner managed from the admin panel
(() => {
  const o = data.offer || {};
  const set = (id, v) => { const el = document.querySelector(id); if (el && v) el.textContent = v; };
  set("#offer-eyebrow", o.eyebrow); set("#offer-line1", o.line1); set("#offer-line2", o.line2); set("#offer-text", o.text);
  const btn = document.querySelector("#offer-button");
  if (btn) { if (o.button) btn.textContent = `${o.button} ↗`; if (o.link) btn.href = o.link; }
  if (safeUrl(o.image)) document.querySelector("#offer-image").style.backgroundImage = `url('${safeUrl(o.image).replace(/'/g, "%27")}')`;
})();

// Customer feedback managed from the admin panel
{
  const h = data.reviewsHeading || {};
  if (h.eyebrow) document.querySelector("#reviews-eyebrow").textContent = h.eyebrow;
  if (h.title) document.querySelector("#reviews-title").textContent = h.title;
}
const reviewGrid = document.querySelector("#review-grid");
const safeMediaUrl = u => /^(https?:|data:(image|audio)\/)/i.test(u || "") ? u : "";
function renderReviews() {
  const allReviews = Array.isArray(data.reviews) ? data.reviews : [];
  const reviews = allReviews.slice(0, 3);
  document.querySelector("#reviews-more").hidden = allReviews.length <= 3;
  reviewGrid.innerHTML = reviews.length ? reviews.map(r => `
    <blockquote class="review-card">
      ${safeMediaUrl(r.image) ? `<img class="review-photo" src="${esc(safeMediaUrl(r.image))}" alt="Photo of ${esc(r.name)}">` : ""}
      <div class="stars" aria-label="${Number(r.rating) || 5} out of 5 stars">${"★".repeat(Math.max(1, Math.min(5, Number(r.rating) || 5)))}${"☆".repeat(5 - Math.max(1, Math.min(5, Number(r.rating) || 5)))}</div>
      <p>“${esc(r.text)}”</p>
      <cite>— ${esc(r.name)}${r.city ? `, ${esc(r.city)}` : ""}</cite>
      ${safeMediaUrl(r.audio) ? `<audio class="review-audio" controls preload="none" aria-label="Voice feedback from ${esc(r.name)}" src="${esc(safeMediaUrl(r.audio))}"></audio>` : ""}
    </blockquote>`).join("") : `<p class="no-results">Customer feedback will appear here soon.</p>`;
}
renderReviews();

const productGrid = document.querySelector(".product-grid");
const CART_KEY = "wallencia_cart_v1";
const getCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { return []; } };
const saveCart = cart => localStorage.setItem(CART_KEY, JSON.stringify(cart));
const cartCounter = document.querySelector(".cart-count");
function updateCartCount() { if (cartCounter) cartCounter.textContent = getCart().reduce((n, item) => n + Number(item.qty || 1), 0); }
function addToCart(product) {
  const cart = getCart(), found = cart.find(item => item.id === product.id);
  if (found) found.qty = Number(found.qty || 1) + 1;
  else cart.push({ id: product.id, name: product.name, price: Number(product.price || 0), image: product.image, qty: 1 });
  saveCart(cart); updateCartCount(); showToast(`${product.name} added to cart`);
}
function orderProduct(product) {
  const message = `Hi Wallencia! I want to order:\n${product.name}\nPrice: Rs. ${Number(product.price || 0).toLocaleString("en-US")}\nFree Delivery`;
  window.open(`https://wa.me/${String(data.whatsapp).replace(/\D/g, "")}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
}
function renderProducts(list) {
  productGrid.innerHTML = list.length ? list.map(p => `
    <article class="product-card">
      <div class="product-image">${p.tag ? `<span class="product-tag">${esc(p.tag)}</span>` : ""}<img src="${esc(safeUrl(p.image))}" alt="${esc(p.name)}"><button class="quick-add" data-add="${esc(p.id)}">ADD TO CART +</button></div>
      <h3>${esc(p.name)}</h3><p>Rs. ${Number(p.price).toLocaleString("en-US")}</p><p class="delivery-note">FREE DELIVERY</p>
      <button class="product-order" data-order="${esc(p.id)}">ORDER NOW</button>
    </article>`).join("") : `<p class="no-results">No products found. Try a different search.</p>`;
  productGrid.querySelectorAll("[data-add]").forEach(button => button.addEventListener("click", () => { const item = list.find(p => p.id === button.dataset.add); if (item) addToCart(item); }));
  productGrid.querySelectorAll("[data-order]").forEach(button => button.addEventListener("click", () => { const item = list.find(p => p.id === button.dataset.order); if (item) orderProduct(item); }));
}

const slides = [...document.querySelectorAll(".hero-slide")];
const dots = [...document.querySelectorAll(".dot")];
let currentSlide = 0;
let sliderTimer;

function showSlide(index) {
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => slide.classList.toggle("active", i === currentSlide));
  dots.forEach((dot, i) => dot.classList.toggle("active", i === currentSlide));
}
function startSlider() {
  clearInterval(sliderTimer);
  sliderTimer = setInterval(() => showSlide(currentSlide + 1), 5500);
}
document.querySelector(".next").addEventListener("click", () => { showSlide(currentSlide + 1); startSlider(); });
document.querySelector(".prev").addEventListener("click", () => { showSlide(currentSlide - 1); startSlider(); });
dots.forEach((dot, i) => dot.addEventListener("click", () => { showSlide(i); startSlider(); }));
startSlider();

// Mobile navigation
const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(open));
});
mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}));

// Customer search: searches artwork names, panel types and admin-managed themes.
const searchPanel = document.querySelector(".search-panel");
const searchInput = document.querySelector("#site-search");
const panelFilter = document.querySelector("#search-panel-filter");
const themeFilter = document.querySelector("#search-theme-filter");
const searchResults = document.querySelector("#search-results");
const searchResultLabel = document.querySelector("#search-result-label");
const panelNames = {"single-panel":"Single Panel Art","three-panel":"3 Panel Art","four-panel":"4 Panel Art","five-panel":"5 Panel Art"};

function refreshSearchThemes() {
  const selected = themeFilter.value || "all";
  const themes = [...new Set([
    ...Object.values(data.categoryThemes || {}).flat(),
    ...(data.products || []).map(p => p.theme).filter(Boolean)
  ])].sort((a,b) => a.localeCompare(b));
  themeFilter.innerHTML = '<option value="all">All categories</option>' + themes.map(t => `<option value="${esc(t)}">${esc(t)}</option>`).join("");
  if (themes.includes(selected)) themeFilter.value = selected;
}
function renderSearchResults() {
  const q = searchInput.value.trim().toLowerCase();
  const panel = panelFilter.value;
  const theme = themeFilter.value;
  const products = (data.products || []).filter(p => {
    const category = p.category || "single-panel";
    const panelName = panelNames[category] || "";
    const searchable = `${p.name || ""} ${p.theme || ""} ${panelName} ${p.tag || ""}`.toLowerCase();
    return (!q || searchable.includes(q)) && (panel === "all" || category === panel) && (theme === "all" || p.theme === theme);
  });
  searchResultLabel.textContent = products.length ? `${products.length} artwork${products.length === 1 ? "" : "s"} found` : "No matching artworks found";
  searchResults.innerHTML = products.length ? products.map(p => {
    const category = p.category || "single-panel";
    const href = `collection.html?category=${encodeURIComponent(category)}&theme=${encodeURIComponent(p.theme || "")}&q=${encodeURIComponent(searchInput.value.trim())}`;
    return `<a class="search-result-card" href="${href}">
      <img src="${esc(safeUrl(p.image))}" alt="${esc(p.name)}" loading="lazy">
      <span><strong>${esc(p.name)}</strong><small>${esc(panelNames[category] || "Wall Art")}${p.theme ? ` · ${esc(p.theme)}` : ""}</small><small>From Rs. ${Number(p.price || 0).toLocaleString("en-US")}</small></span>
      <b aria-hidden="true">↗</b>
    </a>`;
  }).join("") : `<p class="search-empty">Try another artwork name, category, or panel type.</p>`;
}
document.querySelector(".search-toggle").addEventListener("click", () => {
  searchPanel.hidden = !searchPanel.hidden;
  if (!searchPanel.hidden) { refreshSearchThemes(); renderSearchResults(); searchInput.focus(); }
});
document.querySelector("#close-search").addEventListener("click", () => { searchPanel.hidden = true; });
searchInput.addEventListener("input", renderSearchResults);
panelFilter.addEventListener("change", renderSearchResults);
themeFilter.addEventListener("change", renderSearchResults);
searchInput.addEventListener("keydown", event => {
  if (event.key === "Escape") searchPanel.hidden = true;
  if (event.key === "Enter") {
    const first = searchResults.querySelector(".search-result-card");
    if (first) location.href = first.href;
  }
});

// Cart is shared by the home, collection and cart pages.
renderProducts(data.products);
updateCartCount();

let toastTimeout;
function showToast(message) {
  const toast = document.querySelector(".toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

// Front-end newsletter demo; connect to an email service for real subscriptions.
document.querySelector("#newsletter-form").addEventListener("submit", event => {
  event.preventDefault();
  const email = document.querySelector("#email");
  document.querySelector(".newsletter-message").textContent = `Thank you! ${email.value} has been added to this demo.`;
  email.value = "";
});
