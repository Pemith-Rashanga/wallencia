// Customer feedback page: shows every review added in the admin panel
const data = WStore.load();
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeMediaUrl = u => /^(https?:|data:(image|audio)\/)/i.test(u || "") ? u : "";
WStore.announce(data.announcement || "");

const h = data.reviewsHeading || {};
if (h.eyebrow) document.querySelector("#reviews-eyebrow").textContent = h.eyebrow;
if (h.title) document.querySelector("#reviews-title").textContent = h.title;

const CART_KEY = "wallencia_cart_v1";
try {
  const n = JSON.parse(localStorage.getItem(CART_KEY) || "[]").reduce((t, x) => t + Number(x.qty || 1), 0);
  const c = document.querySelector(".cart-count"); if (c) c.textContent = n;
} catch (e) {}

const reviews = Array.isArray(data.reviews) ? data.reviews : [];
document.querySelector("#review-grid").innerHTML = reviews.length ? reviews.map(r => {
  const n = Math.max(1, Math.min(5, Number(r.rating) || 5));
  return `<blockquote class="review-card">
    ${safeMediaUrl(r.image) ? `<img class="review-photo" src="${esc(safeMediaUrl(r.image))}" alt="Photo of ${esc(r.name)}" loading="lazy">` : ""}
    <div class="stars" aria-label="${n} out of 5 stars">${"★".repeat(n)}${"☆".repeat(5 - n)}</div>
    <p>“${esc(r.text)}”</p>
    <cite>— ${esc(r.name)}${r.city ? `, ${esc(r.city)}` : ""}</cite>
    ${safeMediaUrl(r.audio) ? `<audio class="review-audio" controls preload="none" aria-label="Voice feedback from ${esc(r.name)}" src="${esc(safeMediaUrl(r.audio))}"></audio>` : ""}
  </blockquote>`;
}).join("") : `<p class="no-results">Customer feedback will appear here soon.</p>`;
