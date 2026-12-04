// Size pop-up shown when a customer taps ADD TO CART / ORDER NOW.
// Sizes are managed once for the whole store in Admin > Products > Sizes.
const WSizePicker = (() => {
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let dlg;
  // A size's "price" is the FULL price for that size (it is NOT added to the product price).
  // Old sizes saved with only "extra" are treated as the full price too.
  const priceOf = (product, s) => (Number(s.price) > 0) ? Number(s.price) : (Number(s.extra) > 0) ? Number(s.extra) : (Number(product.price) || 0);
  function open(product, sizes, done, actionLabel) {
    const list = (Array.isArray(sizes) ? sizes : []).filter(s => s && s.label);
    if (!list.length) { done({ label: "", extra: 0, price: Number(product.price) || 0 }); return; }   // no sizes set up: skip the step
    if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "size-dialog"; document.body.append(dlg); }
    dlg.innerHTML = `<form method="dialog" class="size-card">
      <h2>Choose a size</h2><p class="size-sub">${esc(product.name)}</p>
      <div class="size-options">${list.map((s, i) => `<label class="size-opt"><input type="radio" name="size" value="${i}"${i === 0 ? " checked" : ""}><span>${esc(s.label)}</span><b>Rs. ${priceOf(product, s).toLocaleString("en-US")}</b></label>`).join("")}</div>
      <div class="size-actions"><button type="button" class="size-cancel">CANCEL</button><button type="submit" class="size-ok">${esc(actionLabel || "ADD TO CART")}</button></div></form>`;
    const form = dlg.querySelector("form");
    dlg.querySelector(".size-cancel").onclick = () => dlg.close();
    form.onsubmit = e => {
      e.preventDefault();
      const s = list[Number(form.elements.size.value)] || list[0];
      dlg.close(); done({ label: s.label, extra: Number(s.extra) || 0, price: priceOf(product, s) });
    };
    dlg.showModal();
  }
  return { open, priceOf };
})();
