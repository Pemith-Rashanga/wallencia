// "My orders" page: shows this customer's orders, refreshes their status from the Google Sheet,
// shows the time left to cancel (24-hour policy, measured by the server) and lets them cancel.
const data = WStore.load();
WStore.announce(data.announcement || "");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const API = /^https:\/\/script\.google\.com\/.+\/exec$/.test(data.sheetUrl || "") ? data.sheetUrl : "";
const CANCELLABLE = ["NEW", "CONFIRMED"];
const readOrders = WCancel.readOrders, writeOrders = WCancel.writeOrders;
const stOf = o => String(o.status || "NEW").toUpperCase();
try { const n = JSON.parse(localStorage.getItem("wallencia_cart_v1") || "[]").reduce((t, x) => t + Number(x.qty || 1), 0); document.querySelectorAll(".cart-count").forEach(c => c.textContent = n); } catch (e) {}

const notes = {};   // per-order messages

function render() {
  const list = readOrders(), root = document.querySelector("#orders-list");
  if (!list.length) { root.innerHTML = '<div class="empty-cart"><h2>No orders on this device yet</h2><p>When you place an order it will appear here.</p><a class="dark-button" href="index.html#bestsellers">SHOP DESIGNS ↗</a></div>'; return; }
  root.innerHTML = list.map(o => {
    const st = stOf(o), cancelled = st === "CANCELLED";
    let info = "", button = "";
    if (cancelled) {
      info = '<p class="cancel-info cancelled-msg">This order has been cancelled.</p>';
    } else if (!o.token) {
      info = '<p class="cart-note">This order was placed before online cancellation was added. Please contact us on WhatsApp to cancel it.</p>';
    } else if (!CANCELLABLE.includes(st)) {
      info = '<p class="cart-note">This order is already on its way, so it can no longer be cancelled here. Please contact us on WhatsApp.</p>';
    } else {
      const r = WCancel.remainingLabel(o.expiresAt, o.expired);
      if (r.expired) {
        info = `<div class="cancel-window is-expired"><strong>${esc(WCancel.EXPIRED_TEXT)}</strong></div>`;
      } else {
        info = `<div class="cancel-window"><span class="cw-label">Time left to cancel</span><strong class="js-remaining" data-expires="${esc(o.expiresAt || "")}">${esc(r.text)}</strong></div>`;
        button = `<button class="cancel-order" data-cancel="${esc(o.orderId)}">CANCEL ORDER</button>`;
      }
    }
    return `<article class="order-item${cancelled ? " is-cancelled" : ""}">
      <div class="order-item-head"><strong>${esc(o.orderId)}</strong><span class="status-pill st-${esc(st.toLowerCase())}">${esc(st)}</span></div>
      <p class="order-date">${esc(o.date || "")}</p>
      <pre class="order-lines">${esc(o.items || "")}</pre>
      ${info}
      <div class="order-item-foot"><strong>Total: Rs. ${Number(o.total || 0).toLocaleString("en-US")}</strong>${button}</div>
      ${notes[o.orderId] ? `<p class="order-error">${esc(notes[o.orderId])}</p>` : ""}
    </article>`;
  }).join("");
  root.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () => cancelOrder(b.dataset.cancel, b));
}

async function cancelOrder(id, btn) {
  const list = readOrders(), o = list.find(x => x.orderId === id);
  if (!o) return;
  if (!API) { notes[id] = "Cancelling is not available right now. Please contact us on WhatsApp."; render(); return; }
  if (!confirm("Cancel order " + id + "? This cannot be undone.")) return;
  btn.disabled = true; btn.textContent = "CANCELLING...";
  delete notes[id];
  try {
    const j = await WCancel.cancel(API, o);
    if (j.ok) { o.status = "CANCELLED"; writeOrders(list); }
    else if (j.error === "expired") { o.expired = true; writeOrders(list); }
    else if (j.error === "locked") { o.status = j.status || o.status; writeOrders(list); notes[id] = "Sorry, this order is already " + String(j.status || "being processed").toLowerCase() + " and can't be cancelled here."; }
    else if (j.error === "notfound" || j.found === false) notes[id] = "We could not verify this order. Please contact us on WhatsApp.";
    else if (j.error === "network") notes[id] = "Could not reach the server. Check your internet and try again.";
    else notes[id] = "Could not cancel the order. Please try again or contact us on WhatsApp.";
  } catch (e) { notes[id] = "Could not reach the server. Check your internet and try again."; }
  render();
}

// Refresh statuses + deadlines from the sheet (the shop owner may have confirmed / shipped / cancelled in the sheet)
async function refresh() {
  if (!API) return;
  const list = readOrders();
  await Promise.all(list.filter(o => o.token && stOf(o) !== "CANCELLED" && stOf(o) !== "DELIVERED").map(async o => {
    try {
      const j = await WCancel.status(API, o.orderId, o.token);
      if (j.ok && j.found) {
        o.status = j.status; o.createdAt = j.createdAt; o.expiresAt = j.expiresAt; o.expired = !!j.expired;
        o.date = j.date || o.date; o.items = j.items || o.items; o.total = Number(j.total) || o.total;
      }
    } catch (e) {}
  }));
  writeOrders(list); render();
}

document.querySelector("#find-form").onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target), oid = String(f.get("oid") || "").trim().toUpperCase(), code = WCancel.cleanToken(f.get("code")), err = document.querySelector("#find-error");
  err.textContent = "";
  if (!oid || !code) { err.textContent = "Please enter both the order ID and your cancellation code."; return; }
  if (!API) { err.textContent = "Order lookup is not available right now."; return; }
  try {
    const j = await WCancel.status(API, oid, code);
    if (!j.ok || !j.found || !j.items) { err.textContent = "No order found with those details."; return; }
    const list = readOrders().filter(x => x.orderId !== oid);
    list.unshift({ orderId: oid, token: code, date: j.date, items: j.items, total: Number(j.total) || 0, status: j.status, createdAt: j.createdAt, expiresAt: j.expiresAt, expired: !!j.expired });
    writeOrders(list); e.target.reset(); render();
  } catch (x) { err.textContent = "Could not reach the server. Check your internet and try again."; }
};

// Re-check with the server whenever the page comes back to the front (keeps the countdown exact after the phone slept)
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refresh(); });

render(); WCancel.startTicker(render); refresh();
