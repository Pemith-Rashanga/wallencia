// "My orders" page: shows this customer's orders, refreshes their status from the Google Sheet, and lets them cancel.
const data = WStore.load();
WStore.announce(data.announcement || "");
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ORDERS_KEY = "wallencia_orders_v1";
const API = /^https:\/\/script\.google\.com\/.+\/exec$/.test(data.sheetUrl || "") ? data.sheetUrl : "";
const CANCELLABLE = ["New", "Confirmed"];
const readOrders = () => { try { return JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); } catch { return []; } };
const writeOrders = l => { try { localStorage.setItem(ORDERS_KEY, JSON.stringify(l)); } catch (e) {} };
try { const n = JSON.parse(localStorage.getItem("wallencia_cart_v1") || "[]").reduce((t, x) => t + Number(x.qty || 1), 0); document.querySelectorAll(".cart-count").forEach(c => c.textContent = n); } catch (e) {}

const api = async params => {
  const r = await fetch(API + "?" + new URLSearchParams(params));
  return r.json();
};
const notes = {};   // per-order messages

function render() {
  const list = readOrders(), root = document.querySelector("#orders-list");
  if (!list.length) { root.innerHTML = '<div class="empty-cart"><h2>No orders on this device yet</h2><p>When you place an order it will appear here.</p><a class="dark-button" href="index.html#bestsellers">SHOP DESIGNS ↗</a></div>'; return; }
  root.innerHTML = list.map(o => {
    const st = o.status || "New", cancelled = st === "Cancelled", can = CANCELLABLE.includes(st);
    return `<article class="order-item${cancelled ? " is-cancelled" : ""}">
      <div class="order-item-head"><strong>${esc(o.orderId)}</strong><span class="status-pill st-${esc(st.toLowerCase())}">${esc(st)}</span></div>
      <p class="order-date">${esc(o.date || "")}</p>
      <pre class="order-lines">${esc(o.items || "")}</pre>
      <div class="order-item-foot"><strong>Total: Rs. ${Number(o.total || 0).toLocaleString("en-US")}</strong>
        ${can ? `<button class="cancel-order" data-cancel="${esc(o.orderId)}">CANCEL ORDER</button>` : ""}</div>
      ${!can && !cancelled ? '<p class="cart-note">This order is already on its way, so it can no longer be cancelled here. Please contact us on WhatsApp.</p>' : ""}
      ${notes[o.orderId] ? `<p class="order-error">${esc(notes[o.orderId])}</p>` : ""}
    </article>`;
  }).join("");
  root.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () => cancelOrder(b.dataset.cancel, b));
}

// Cancel: first the normal way (GET). If the browser can't read that reply, send the same request as POST
// (the way orders are sent) and then check the sheet to see if it really became "Cancelled".
async function sendCancel(o) {
  try {
    const j = await api({ action: "cancel", orderId: o.orderId, phone: o.phone1 });
    if (j && typeof j === "object") return j;
  } catch (e) {}
  try {
    await fetch(API, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "cancel", orderId: o.orderId, phone: o.phone1 }) });
    await new Promise(r => setTimeout(r, 1500));
    const s = await api({ action: "status", orderId: o.orderId, phone: o.phone1 });
    if (s.ok && s.found && s.status === "Cancelled") return { ok: true, found: true, status: "Cancelled" };
    if (s.ok && s.found && s.status && s.status !== "New" && s.status !== "Confirmed") return { ok: false, error: "locked", status: s.status };
    return { ok: false, error: "old-script" };
  } catch (e) { return { ok: false, error: "network" }; }
}

async function cancelOrder(id, btn) {
  const list = readOrders(), o = list.find(x => x.orderId === id);
  if (!o) return;
  if (!API) { notes[id] = "Cancelling is not available right now. Please contact us on WhatsApp."; render(); return; }
  if (!confirm("Cancel order " + id + "? This cannot be undone.")) return;
  btn.disabled = true; btn.textContent = "CANCELLING...";
  delete notes[id];
  try {
    const j = await sendCancel(o);
    if (j.ok) { o.status = "Cancelled"; writeOrders(list); }
    else if (j.error === "locked") { o.status = j.status || o.status; writeOrders(list); notes[id] = "Sorry, this order is already " + (j.status || "being processed") + " and can't be cancelled here."; }
    else if (!j.found && j.found !== undefined) notes[id] = "We could not find this order in our system. Please contact us on WhatsApp.";
    else if (j.error === "network") notes[id] = "Could not reach the server. Check your internet and try again.";
    else notes[id] = "Could not cancel the order. Please try again or contact us on WhatsApp.";
  } catch (e) { notes[id] = "Could not reach the server. Check your internet and try again."; }
  render();
}

// Refresh statuses (the shop owner may have confirmed / shipped / cancelled in the sheet)
async function refresh() {
  if (!API) return;
  const list = readOrders(); let changed = false;
  await Promise.all(list.filter(o => o.status !== "Cancelled" && o.status !== "Delivered").map(async o => {
    try {
      const j = await api({ action: "status", orderId: o.orderId, phone: o.phone1 });
      if (j.ok && j.found && j.status && j.status !== o.status) { o.status = j.status; changed = true; }
    } catch (e) {}
  }));
  if (changed) { writeOrders(list); render(); }
}

document.querySelector("#find-form").onsubmit = async e => {
  e.preventDefault();
  const f = new FormData(e.target), oid = String(f.get("oid") || "").trim().toUpperCase(), phone = String(f.get("phone") || "").trim(), err = document.querySelector("#find-error");
  err.textContent = "";
  if (!oid || !phone) { err.textContent = "Please enter both the order ID and your WhatsApp number."; return; }
  if (!API) { err.textContent = "Order lookup is not available right now."; return; }
  try {
    const j = await api({ action: "status", orderId: oid, phone });
    if (!j.ok || !j.found || !j.items) { err.textContent = "No order found with those details."; return; }
    const list = readOrders().filter(x => x.orderId !== oid);
    list.unshift({ orderId: oid, date: j.date, items: j.items, total: Number(j.total) || 0, phone1: phone, status: j.status || "New" });
    writeOrders(list); e.target.reset(); render();
  } catch (x) { err.textContent = "Could not reach the server. Check your internet and try again."; }
};

render(); refresh();
