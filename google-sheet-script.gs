// ============================================================
//  Wallencia orders <-> Google Sheet   (with 24-hour cancellation policy)
//  Paste this into the Google Sheet's Apps Script (Extensions > Apps Script), then deploy it as a Web app.
//  Every rule below runs HERE on Google's server, so customers cannot bypass it by changing their phone/PC clock.
// ============================================================

// Optional: put an email address here to get an email for every new / cancelled order (leave "" for no emails).
const NOTIFY_EMAIL = "";

// SECRET KEY for the admin panel (Admin > Orders). Make up a long password (at least 8 characters, e.g. "wl-9Kd2-Qx77-mR4p").
// The same key must be typed once in the admin panel (Settings > "Orders key"). Without it nobody can list customers' details.
const ADMIN_KEY = "";

// Only needed if this script was NOT created from inside the sheet (Extensions > Apps Script).
// Paste the Sheet ID (the long text in the sheet's link between /d/ and /edit) here.
const SHEET_ID = "";

// ---- Cancellation policy ----
const CANCEL_WINDOW_MS = 24 * 60 * 60 * 1000;   // 24 hours, counted from the SERVER time the order was received
const TIMEZONE = "Asia/Colombo";                 // used only for the readable date in the sheet

// ---- Sheet layout (columns A..S). New columns P, Q, R, S are added at the END, so nothing existing moves. ----
const HEADERS = ["Order ID", "Date", "Name", "WhatsApp No.", "Mobile No.", "Address", "Items", "Subtotal (Rs.)", "Discount (Rs.)", "Total (Rs.)", "Order Status", "Updated", "Email", "District", "Town / City", "Created At (server ms)", "Cancel Token (hash)", "Cancelled At", "Cancelled By"];
const COL = { ID: 1, DATE: 2, NAME: 3, PHONE1: 4, PHONE2: 5, ITEMS: 7, TOTAL: 10, STATUS: 11, UPDATED: 12, CREATED: 16, TOKEN: 17, CANCELLED_AT: 18, CANCELLED_BY: 19 };

// Status values you can pick in the sheet. Customers may cancel only while the status is in CANCELLABLE.
const STATUSES = ["NEW", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
const CANCELLABLE = ["NEW", "CONFIRMED"];

// ------------------------------------------------------------
//  Helpers
// ------------------------------------------------------------
function getSheet_() {
  const ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  ensureHeaders_(sheet);
  return sheet;
}

// Adds any missing header cells (e.g. the new columns P, Q, R on an older sheet). Never overwrites your own headers.
function ensureHeaders_(sheet) {
  if (sheet.getMaxColumns() < HEADERS.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
  const have = sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  for (let i = 0; i < HEADERS.length; i++) {
    if (!have[i]) sheet.getRange(1, i + 1).setValue(HEADERS[i]).setFontWeight("bold");
  }
  if (have[COL.STATUS - 1] === "Status") sheet.getRange(1, COL.STATUS).setValue(HEADERS[COL.STATUS - 1]);
}

// Run this once by hand (select "setupSheet" > Run) if you want the new columns added before the first order.
function setupSheet() { getSheet_(); }

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

const norm_ = v => String(v || "").trim().toUpperCase();
const validId_ = id => /^[A-Z0-9-]{4,40}$/.test(id);
const validToken_ = t => /^[A-Z0-9]{20,64}$/.test(t);
const clip_ = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
const num_ = v => { const n = Number(v); return isFinite(n) ? n : 0; };

// SHA-256 of the cancellation token. Only the hash is stored, so the sheet itself never contains a usable token.
function hash_(token) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token, Utilities.Charset.UTF_8)
    .map(b => ("0" + (b < 0 ? b + 256 : b).toString(16)).slice(-2)).join("");
}
function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Returns the sheet row number of an order, or 0
function findRow_(sheet, orderId) {
  const last = sheet.getLastRow();
  if (last < 2 || !orderId) return 0;
  const ids = sheet.getRange(2, COL.ID, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(orderId)) return i + 2;
  return 0;
}

// Finds the order ONLY if the Order ID exists AND the cancellation token matches. Otherwise 0.
function lookup_(sheet, orderId, token) {
  if (!validId_(orderId) || !validToken_(token)) return 0;
  const row = findRow_(sheet, orderId);
  if (!row) return 0;
  const stored = String(sheet.getRange(row, COL.TOKEN).getValue() || "");
  if (!stored) return 0;                       // old order without a token: cannot be cancelled online
  return safeEqual_(stored, hash_(token)) ? row : 0;
}

const isExpired_ = (createdAt, now) => !createdAt || now > createdAt + CANCEL_WINDOW_MS;

function describe_(sheet, row, now) {
  const v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  const status = String(v[COL.STATUS - 1] || "NEW").toUpperCase();
  const createdAt = Number(v[COL.CREATED - 1]) || 0;
  const expired = isExpired_(createdAt, now);
  return {
    ok: true, found: true,
    orderId: String(v[COL.ID - 1]), date: String(v[COL.DATE - 1]), items: String(v[COL.ITEMS - 1]), total: String(v[COL.TOTAL - 1]),
    status: status,
    createdAt: createdAt,
    expiresAt: createdAt ? createdAt + CANCEL_WINDOW_MS : 0,
    serverNow: now,                              // the website uses this (not the visitor's clock) to show the time left
    expired: expired,
    canCancel: !expired && CANCELLABLE.indexOf(status) >= 0
  };
}

// ------------------------------------------------------------
//  GET  (open the Web app link in a browser: "endpoint is working" = link is correct)
// ------------------------------------------------------------
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.action) return ContentService.createTextOutput("Wallencia orders endpoint is working.");
  if (p.action === "ping") return json_({ ok: true, ping: true, serverNow: Date.now() });

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const sheet = getSheet_();
    const now = Date.now();

    // ---- Admin panel actions (need the secret ADMIN_KEY) ----
    if (p.action === "list" || p.action === "setstatus") {
      if (!ADMIN_KEY || ADMIN_KEY.length < 8) return json_({ ok: false, error: "nokey" });          // key not set in the script yet
      if (!safeEqual_(String(p.adminKey || ""), ADMIN_KEY)) return json_({ ok: false, error: "badkey" });
      if (p.action === "list") return json_({ ok: true, serverNow: now, orders: listOrders_(sheet) });
      return json_(adminSetStatus_(sheet, norm_(p.orderId), norm_(p.status)));
    }

    const row = lookup_(sheet, norm_(p.orderId), norm_(p.token));
    // Wrong ID or wrong token look exactly the same, so nobody can probe for other customers' orders.
    if (!row) return json_({ ok: true, found: false, serverNow: now });

    if (p.action === "status") return json_(describe_(sheet, row, now));
    if (p.action === "cancel") return json_(cancelRow_(sheet, row));
    return json_({ ok: false, error: "unknown action" });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// ------------------------------------------------------------
//  Cancel one order. The 24-hour rule is enforced here, using the SERVER clock and the SERVER-saved creation time.
//  The row is never deleted: it stays in the sheet with Order Status = CANCELLED.
// ------------------------------------------------------------
function cancelRow_(sheet, row) {
  const now = Date.now();
  const cur = String(sheet.getRange(row, COL.STATUS).getValue() || "NEW").toUpperCase();
  const created = Number(sheet.getRange(row, COL.CREATED).getValue()) || 0;

  if (cur === "CANCELLED") return { ok: true, found: true, status: "CANCELLED", already: true, serverNow: now };   // duplicate request: change nothing, send no second email
  if (CANCELLABLE.indexOf(cur) < 0) return { ok: false, error: "locked", status: cur, serverNow: now };
  if (isExpired_(created, now)) return { ok: false, error: "expired", status: cur, expired: true, serverNow: now };

  sheet.getRange(row, COL.STATUS).setValue("CANCELLED");
  sheet.getRange(row, COL.UPDATED).setValue(fmt_(now));
  sheet.getRange(row, COL.CANCELLED_AT).setValue(fmt_(now));
  sheet.getRange(row, COL.CANCELLED_BY).setValue("Customer");
  sheet.getRange(row, 1, 1, HEADERS.length).setBackground("#f4cccc");
  if (NOTIFY_EMAIL) {
    try {
      const d = describe_(sheet, row, now);
      MailApp.sendEmail(NOTIFY_EMAIL, "Order CANCELLED by customer: " + d.orderId,
        sheet.getRange(row, COL.NAME).getValue() + " | " + sheet.getRange(row, COL.PHONE1).getValue() + "\n\n" + d.items + "\n\nTotal: Rs. " + d.total);
    } catch (x) {}   // an email problem must never stop the cancellation
  }
  return { ok: true, found: true, status: "CANCELLED", serverNow: now };
}

// ------------------------------------------------------------
//  Admin panel: every order with every detail (token hash is NEVER sent out)
// ------------------------------------------------------------
function listOrders_(sheet) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  const rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
  const out = [];
  for (let i = rows.length - 1; i >= 0; i--) {            // newest first
    const v = rows[i];
    if (!String(v[0] || "").trim()) continue;
    out.push({
      orderId: String(v[0]), date: String(v[1]), name: String(v[2]), phone1: String(v[3]), phone2: String(v[4]),
      address: String(v[5]), items: String(v[6]), subtotal: Number(v[7]) || 0, discount: Number(v[8]) || 0, total: Number(v[9]) || 0,
      status: String(v[COL.STATUS - 1] || "NEW").toUpperCase(), updated: String(v[11] || ""), email: String(v[12] || ""),
      district: String(v[13] || ""), town: String(v[14] || ""), createdAt: Number(v[COL.CREATED - 1]) || 0,
      cancelledAt: String(v[COL.CANCELLED_AT - 1] || ""), cancelledBy: String(v[COL.CANCELLED_BY - 1] || "")
    });
  }
  return out;
}

// Admin changes the status of one order (also fills / clears the cancelled info and the red colour)
function adminSetStatus_(sheet, orderId, status) {
  const now = Date.now();
  if (STATUSES.indexOf(status) < 0) return { ok: false, error: "badstatus" };
  const row = findRow_(sheet, orderId);
  if (!row) return { ok: false, error: "notfound" };
  const cur = String(sheet.getRange(row, COL.STATUS).getValue() || "NEW").toUpperCase();
  if (cur === status) return { ok: true, status: status, serverNow: now };
  sheet.getRange(row, COL.STATUS).setValue(status);
  sheet.getRange(row, COL.UPDATED).setValue(fmt_(now));
  if (status === "CANCELLED") {
    sheet.getRange(row, COL.CANCELLED_AT).setValue(fmt_(now));
    sheet.getRange(row, COL.CANCELLED_BY).setValue("Admin");
    sheet.getRange(row, 1, 1, HEADERS.length).setBackground("#f4cccc");
  } else if (cur === "CANCELLED") {                         // order brought back
    sheet.getRange(row, COL.CANCELLED_AT).setValue("");
    sheet.getRange(row, COL.CANCELLED_BY).setValue("");
    sheet.getRange(row, 1, 1, HEADERS.length).setBackground(null);
  }
  return { ok: true, status: status, serverNow: now };
}

const fmt_ = ms => Utilities.formatDate(new Date(ms), TIMEZONE, "dd/MM/yyyy, HH:mm:ss");

// ------------------------------------------------------------
//  POST  (new orders, and the "backup" way to cancel)
// ------------------------------------------------------------
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    const sheet = getSheet_();

    // Cancel request sent as POST (backup way, works even when the browser blocks the GET reply)
    if (d.action === "cancel") {
      const row = lookup_(sheet, norm_(d.orderId), norm_(d.token));
      if (!row) return json_({ ok: false, error: "notfound" });
      return json_(cancelRow_(sheet, row));
    }

    // ---- New order ----
    const orderId = norm_(d.orderId), token = norm_(d.token);
    if (!validId_(orderId) || !validToken_(token)) return json_({ ok: false, error: "invalid order" });
    const name = clip_(d.name, 100), address = clip_(d.address, 400);
    if (!name || !address) return json_({ ok: false, error: "missing details" });

    // Same order sent twice (e.g. customer retried): do not add a second row
    if (findRow_(sheet, orderId)) return json_({ ok: true, duplicate: true });

    const now = Date.now();                       // the creation time is taken from Google's clock, never from the visitor's device
    const row = [
      orderId, fmt_(now), name, clip_(d.phone1, 25), clip_(d.phone2, 25), address, clip_(d.items, 3000),
      num_(d.subtotal), num_(d.discount), num_(d.total),
      "NEW", fmt_(now), clip_(d.email, 120), clip_(d.district, 60), clip_(d.town, 80),
      String(now), hash_(token), "", ""
    ];
    const r = sheet.getLastRow() + 1;
    // Text format keeps leading zeros in phone numbers
    sheet.getRange(r, 1, 1, row.length).setNumberFormat("@").setValues([row]);
    // Dropdown so you can change the status easily (NEW / CONFIRMED / SHIPPED / DELIVERED / CANCELLED)
    sheet.getRange(r, COL.STATUS).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
    if (NOTIFY_EMAIL) {
      try {
        MailApp.sendEmail(NOTIFY_EMAIL, "New Wallencia order " + orderId,
          name + " | WhatsApp: " + clip_(d.phone1, 25) + " / Mobile: " + clip_(d.phone2, 25) + " | " + clip_(d.email, 120) + "\n" + address + ", " + clip_(d.town, 80) + ", " + clip_(d.district, 60) + "\n\n" + clip_(d.items, 3000) + "\n\nTotal: Rs. " + num_(d.total));
      } catch (x) {}
    }
    return json_({ ok: true, serverNow: now });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
