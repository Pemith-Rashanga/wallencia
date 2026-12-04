/* Wallencia - order cancellation helpers (24-hour policy). Shared by cart.js and orders.js.
   The real 24-hour check always happens on the Google Apps Script server. This file only
   (a) makes the secret cancellation token and (b) shows the time left using the SERVER's clock. */
const WCancel = (() => {
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // 32 characters (no 0/O/1/I) so every random byte maps evenly
  const ORDERS_KEY = "wallencia_orders_v1";
  const EXPIRED_TEXT = "Cancellation Period Expired. You can no longer cancel this order.";

  // ---- random Order ID + secret cancellation token ----
  const randomString = len => {
    const bytes = new Uint8Array(len);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < len; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes, b => ALPHABET[b & 31]).join("");
  };
  const newOrderId = () => "W-" + randomString(8);
  const newToken = () => randomString(20);                                   // 100 bits of randomness
  const prettyToken = t => String(t || "").replace(/(.{5})(?=.)/g, "$1-");   // ABCDE-FGHIJ-KLMNO-PQRST
  const cleanToken = t => String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

  // ---- this customer's orders, remembered in their browser ----
  const readOrders = () => { try { return JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]"); } catch { return []; } };
  const writeOrders = l => { try { localStorage.setItem(ORDERS_KEY, JSON.stringify(l)); } catch (e) {} };

  // ---- server clock: the visitor's own clock is never used for the countdown ----
  // performance.now() only counts forward and ignores changes to the device date/time.
  let sync = null;
  const noteServerTime = ms => { ms = Number(ms); if (ms > 0) sync = { server: ms, perf: performance.now() }; };
  const serverNow = () => sync ? sync.server + (performance.now() - sync.perf) : null;

  const fmtRemaining = ms => {
    const mins = Math.floor(ms / 60000), h = Math.floor(mins / 60), m = mins % 60;
    if (mins < 1) return "Less than 1 minute remaining";
    const parts = [];
    if (h) parts.push(h + (h === 1 ? " hour" : " hours"));
    if (m) parts.push(m + (m === 1 ? " minute" : " minutes"));
    return parts.join(" ") + " remaining";
  };
  // -> { text, expired, unknown }
  const remainingLabel = (expiresAt, forceExpired) => {
    if (forceExpired) return { text: EXPIRED_TEXT, expired: true };
    const now = serverNow(), exp = Number(expiresAt);
    if (!exp || now === null) return { text: "Checking time remaining…", unknown: true };
    const left = exp - now;
    return left <= 0 ? { text: EXPIRED_TEXT, expired: true } : { text: fmtRemaining(left) };
  };

  // Keeps every ".js-remaining[data-expires]" element up to date; calls onExpire once when one runs out.
  let timer = null;
  const tick = onExpire => {
    let ended = false;
    document.querySelectorAll(".js-remaining").forEach(el => {
      const r = remainingLabel(el.dataset.expires);
      if (r.unknown) return;
      el.textContent = r.text;
      if (r.expired && el.dataset.state !== "expired") { el.dataset.state = "expired"; el.classList.add("is-expired"); ended = true; }
    });
    if (ended && onExpire) onExpire();
  };
  const startTicker = onExpire => { clearInterval(timer); tick(onExpire); timer = setInterval(() => tick(onExpire), 15000); };

  // ---- talking to the Google Apps Script ----
  const get = async (url, params) => {
    const r = await fetch(url + "?" + new URLSearchParams(params));
    const j = await r.json();
    if (j && j.serverNow) noteServerTime(j.serverNow);
    return j;
  };
  const status = (url, orderId, token) => get(url, { action: "status", orderId, token });

  // Cancel: normal way first (GET). If the browser cannot read that reply, send the same request as POST
  // and then ask the sheet whether the order really became CANCELLED.
  const cancel = async (url, o) => {
    try {
      const j = await get(url, { action: "cancel", orderId: o.orderId, token: o.token });
      if (j && typeof j === "object") return j;
    } catch (e) {}
    try {
      await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ action: "cancel", orderId: o.orderId, token: o.token }) });
      await new Promise(r => setTimeout(r, 1500));
      const s = await status(url, o.orderId, o.token);
      if (s.ok && s.found && s.status === "CANCELLED") return { ok: true, found: true, status: "CANCELLED" };
      if (s.ok && s.found && !s.canCancel) return { ok: false, error: s.expired ? "expired" : "locked", status: s.status };
      return { ok: false, error: "network" };
    } catch (e) { return { ok: false, error: "network" }; }
  };

  return { EXPIRED_TEXT, newOrderId, newToken, prettyToken, cleanToken, readOrders, writeOrders, remainingLabel, startTicker, status, cancel };
})();
