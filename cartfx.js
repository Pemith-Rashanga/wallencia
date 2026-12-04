// Add-to-cart animation: button morphs (+ -> tick), product image flies into the cart icon, cart count bumps.
window.WFx = (() => {
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function added(btn) {
    if (!btn) { bump(); return; }
    const label = btn.querySelector(".qa-label");
    if (!btn.dataset.orig) btn.dataset.orig = label ? label.textContent : btn.textContent;
    clearTimeout(btn._t);
    btn.classList.add("is-added");
    if (label) label.textContent = "Added to basket"; else btn.textContent = "ADDED ✓";
    btn._t = setTimeout(() => {
      btn.classList.remove("is-added");
      if (label) label.textContent = btn.dataset.orig; else btn.textContent = btn.dataset.orig;
    }, 1700);
    fly(btn);
  }
  function fly(btn) {
    const target = document.querySelector(".cart-button");
    if (!target || reduce) { bump(); return; }
    const card = btn.closest(".product-card, .deal-band, section") || btn;
    const img = (btn.closest(".product-image") || card).querySelector("img") || document.querySelector(".deal-image img, .deal img");
    const from = (img || btn).getBoundingClientRect(), to = target.getBoundingClientRect();
    const size = 64;
    const el = document.createElement("div");
    el.className = "fly-dot";
    if (img && img.src) el.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
    el.style.cssText += `;left:${from.left + from.width / 2 - size / 2}px;top:${from.top + from.height / 2 - size / 2}px;width:${size}px;height:${size}px`;
    document.body.append(el);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const anim = el.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1, offset: 0 },
      { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 70}px) scale(.75)`, opacity: 1, offset: .5 },
      { transform: `translate(${dx}px,${dy}px) scale(.12)`, opacity: .25, offset: 1 }
    ], { duration: 800, easing: "cubic-bezier(.5,0,.75,.4)" });
    anim.onfinish = () => { el.remove(); bump(); };
  }
  function bump() {
    document.querySelectorAll(".cart-button").forEach(b => {
      b.classList.remove("cart-bump"); void b.offsetWidth; b.classList.add("cart-bump");
    });
  }
  return { added, bump };
})();
