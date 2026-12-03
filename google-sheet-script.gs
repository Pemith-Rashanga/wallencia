// Wallencia orders <-> Google Sheet
// Paste this into the Google Sheet's Apps Script (Extensions > Apps Script), then deploy it as a Web app.
// Optional: put an email address here to get an email for every new / cancelled order (leave "" for no emails).
const NOTIFY_EMAIL = "";

// Only needed if this script was NOT created from inside the sheet (Extensions > Apps Script).
// Paste the Sheet ID (the long text in the sheet's link between /d/ and /edit) here.
const SHEET_ID = "";

const HEADERS = ["Order ID", "Date", "Name", "WhatsApp No.", "Mobile No.", "Address", "Items", "Subtotal (Rs.)", "Discount (Rs.)", "Total (Rs.)", "Status", "Updated", "Email", "District", "Town / City"];
const COL = { ID: 1, PHONE1: 4, PHONE2: 5, ITEMS: 7, TOTAL: 10, STATUS: 11, UPDATED: 12, DATE: 2, NAME: 3 };
// Status values you can pick in the sheet. Customers may cancel only while the status is in CANCELLABLE.
const STATUSES = ["New", "Confirmed", "Shipped", "Delivered", "Cancelled"];
const CANCELLABLE = ["New", "Confirmed"];

function getSheet_() {
  const ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

const digits_ = v => String(v || "").replace(/\D/g, "");
// Compare the last 9 digits so 0771234567 and +94771234567 match
const samePhone_ = (a, b) => digits_(a).length >= 9 && digits_(a).slice(-9) === digits_(b).slice(-9);

// Returns the sheet row number of an order, or 0
function findRow_(sheet, orderId) {
  const last = sheet.getLastRow();
  if (last < 2 || !orderId) return 0;
  const ids = sheet.getRange(2, COL.ID, last - 1, 1).getValues();
  for (let i = ids.length - 1; i >= 0; i--) if (String(ids[i][0]) === String(orderId)) return i + 2;
  return 0;
}

function describe_(sheet, row) {
  const v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  return { orderId: String(v[0]), date: String(v[1]), items: String(v[6]), total: String(v[9]), status: String(v[10] || "New") };
}

// Open the Web app link in a browser: if you see "endpoint is working" the link is correct.
// The website also uses this link (GET) to check an order's status and to cancel an order.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!p.action || p.action === "ping") {
    if (p.action === "ping") return json_({ ok: true, ping: true });
    return ContentService.createTextOutput("Wallencia orders endpoint is working.");
  }
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const sheet = getSheet_();
    const row = findRow_(sheet, p.orderId);
    if (!row) return json_({ ok: true, found: false });
    const phoneOk = samePhone_(sheet.getRange(row, COL.PHONE1).getValue(), p.phone) || samePhone_(sheet.getRange(row, COL.PHONE2).getValue(), p.phone);

    if (p.action === "status") {
      // With the phone number: full details. Without it: status only (used right after placing an order)
      if (!phoneOk) {
        if (p.phone) return json_({ ok: true, found: false });
        return json_({ ok: true, found: true, status: String(sheet.getRange(row, COL.STATUS).getValue() || "New") });
      }
      return json_(Object.assign({ ok: true, found: true }, describe_(sheet, row)));
    }

    if (p.action === "cancel") {
      if (!phoneOk) return json_({ ok: false, error: "phone" });
      return json_(cancelRow_(sheet, row));
    }
    return json_({ ok: false, error: "unknown action" });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Cancels an order row (only while its status allows it). Used by the website's Cancel button.
function cancelRow_(sheet, row) {
  const cur = String(sheet.getRange(row, COL.STATUS).getValue() || "New");
  if (cur === "Cancelled") return { ok: true, found: true, status: "Cancelled", already: true };
  if (CANCELLABLE.indexOf(cur) < 0) return { ok: false, error: "locked", status: cur };
  sheet.getRange(row, COL.STATUS).setValue("Cancelled");
  sheet.getRange(row, COL.UPDATED).setValue(new Date());
  sheet.getRange(row, 1, 1, HEADERS.length).setBackground("#f4cccc");
  if (NOTIFY_EMAIL) {
    try {
      const d = describe_(sheet, row);
      MailApp.sendEmail(NOTIFY_EMAIL, "Order CANCELLED by customer: " + d.orderId,
        sheet.getRange(row, COL.NAME).getValue() + " | " + sheet.getRange(row, COL.PHONE1).getValue() + "\n\n" + d.items + "\n\nTotal: Rs. " + d.total);
    } catch (x) {}   // an email problem must never stop the cancellation
  }
  return { ok: true, found: true, status: "Cancelled" };
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    const sheet = getSheet_();
    // Cancel request sent as POST (backup way, works even when the browser blocks the GET reply)
    if (d.action === "cancel") {
      const row = findRow_(sheet, d.orderId);
      if (!row) return json_({ ok: true, found: false });
      const okPhone = samePhone_(sheet.getRange(row, COL.PHONE1).getValue(), d.phone) || samePhone_(sheet.getRange(row, COL.PHONE2).getValue(), d.phone);
      if (!okPhone) return json_({ ok: false, error: "phone" });
      return json_(cancelRow_(sheet, row));
    }
    // Same order sent twice (e.g. customer retried): do not add a second row
    if (findRow_(sheet, d.orderId)) return json_({ ok: true, duplicate: true });
    const row = [d.orderId, d.date, d.name, d.phone1, d.phone2, d.address, d.items, d.subtotal, d.discount, d.total, "New", new Date(), d.email || "", d.district || "", d.town || ""];
    const r = sheet.getLastRow() + 1;
    // Text format keeps leading zeros in phone numbers
    sheet.getRange(r, 1, 1, row.length).setNumberFormat("@").setValues([row]);
    // Dropdown so you can change the status easily (New / Confirmed / Shipped / Delivered / Cancelled)
    sheet.getRange(r, COL.STATUS).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, "New Wallencia order " + d.orderId,
        d.name + " | WhatsApp: " + d.phone1 + " / Mobile: " + d.phone2 + " | " + (d.email || "") + "\n" + d.address + ", " + (d.town || "") + ", " + (d.district || "") + "\n\n" + d.items + "\n\nTotal: Rs. " + d.total);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
