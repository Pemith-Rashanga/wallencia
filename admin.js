// Wallencia admin panel (front-end only; data is stored in this browser via store.js)
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => /^(https?:|data:image\/)/i.test(u || "") ? u : "";
const PASS_KEY = "wallencia_admin_pass";
const SESSION_KEY = "wallencia_admin_ok";
let data = WStore.load();

function toast(msg) {
  const t = $(".toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.id); toast.id = setTimeout(() => t.classList.remove("show"), 2600);
}
function persist(message) {
  try { WStore.save(data); toast(message); return true; }
  catch (e) { toast("Could not save. Browser storage is full — use smaller images or image links."); return false; }
}

// ---------- Login ----------
const getPass = () => localStorage.getItem(PASS_KEY) || "admin123";
function showAdmin() { $("#login").hidden = true; $("#admin").hidden = false; renderAll(); }
$("#login-form").addEventListener("submit", e => {
  e.preventDefault();
  if ($("#password").value === getPass()) { sessionStorage.setItem(SESSION_KEY, "1"); showAdmin(); }
  else $("#login-error").textContent = "Wrong password. Try again.";
});
$("#logout").addEventListener("click", () => { sessionStorage.removeItem(SESSION_KEY); location.reload(); });

// ---------- Tabs ----------
$$(".tab").forEach(tab => tab.addEventListener("click", () => {
  $$(".tab").forEach(t => t.classList.toggle("active", t === tab));
  $$(".view").forEach(v => v.hidden = v.id !== `view-${tab.dataset.tab}`);
}));

// ---------- Image helper: resize + compress so storage stays small ----------
function fileToDataUrl(file, maxW, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ---------- Products ----------
function renderProducts() {
  const q = $("#product-search").value.trim().toLowerCase();
  const cat = $("#product-filter").value;
  const filtered = data.products.filter(p => p.name.toLowerCase().includes(q) && (cat === "all" || (p.category || "single-panel") === cat));
  $("#product-count").textContent = `${filtered.length} shown · ${data.products.length} total artworks`;
  $("#product-rows").innerHTML = filtered.length ? filtered.map(p => `
    <tr>
      <td><img class="thumb" src="${esc(safeUrl(p.image))}" alt=""></td>
      <td><strong>${esc(p.name)}</strong></td>
      <td>${esc(panelLabel(p.category))}</td>
      <td>${esc(p.theme || "Uncategorised")}</td>
      <td>Rs. ${Number(p.price).toLocaleString("en-US")}</td>
      <td>${p.tag ? `<span class="tag-pill">${esc(p.tag)}</span>` : "—"}</td>
      <td><div class="row-actions">
        <button class="btn ghost small" data-edit="${esc(p.id)}">Edit</button>
        <button class="btn danger small" data-del="${esc(p.id)}">Delete</button>
      </div></td>
    </tr>`).join("") : `<tr><td colspan="7" class="empty">No matching artworks. Select “Add product” to create your first one.</td></tr>`;
}
$("#product-rows").addEventListener("click", e => {
  const edit = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
  if (edit) openProduct(data.products.find(p => p.id === edit.dataset.edit));
  if (del) {
    const p = data.products.find(x => x.id === del.dataset.del);
    if (p && confirm(`Delete “${p.name}”? This can't be undone.`)) {
      data.products = data.products.filter(x => x.id !== p.id);
      if (persist("Product deleted")) renderProducts();
    }
  }
});

const panelNames = {"single-panel":"Single Panel Art","three-panel":"3 Panel Art","four-panel":"4 Panel Art","five-panel":"5 Panel Art"};
function panelLabel(v){return panelNames[v] || "Single Panel Art";}
function renderThemeManager(){
 const panel=$("#theme-panel").value;
 const themes=data.categoryThemes[panel] || (data.categoryThemes[panel]=[]);
 $("#theme-list").innerHTML=themes.length?themes.map((t,i)=>`<span class="theme-chip">${esc(t)} <button type="button" data-theme-remove="${i}" aria-label="Remove ${esc(t)}">×</button></span>`).join(""):`<span class="sub">No themes added yet.</span>`;
}
function refreshProductTheme(selected=""){
 const panel=$("#p-category").value, themes=data.categoryThemes[panel] || [];
 $("#p-theme").innerHTML=themes.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join("") + `<option value="Uncategorised">Uncategorised</option>`;
 if(selected && !themes.includes(selected) && selected!=="Uncategorised") { const o=document.createElement("option");o.value=selected;o.textContent=selected;$("#p-theme").append(o); }
 $("#p-theme").value=selected || themes[0] || "Uncategorised";
}
$("#product-search").addEventListener("input",renderProducts);
$("#product-filter").addEventListener("change",renderProducts);
$("#theme-panel").addEventListener("change",renderThemeManager);
$("#theme-add").addEventListener("click",()=>{
 const name=$("#theme-new-name").value.trim(), panel=$("#theme-panel").value;
 if(!name){toast("Enter a theme name first.");return;}
 const list=data.categoryThemes[panel] || (data.categoryThemes[panel]=[]);
 if(list.some(x=>x.toLowerCase()===name.toLowerCase())){toast("That theme already exists.");return;}
 list.push(name); $("#theme-new-name").value=""; if(persist("Theme added")){renderThemeManager();refreshProductTheme();}
});
$("#theme-list").addEventListener("click",e=>{
 const b=e.target.closest("[data-theme-remove]");if(!b)return;
 const panel=$("#theme-panel").value, name=data.categoryThemes[panel][Number(b.dataset.themeRemove)];
 if(data.products.some(p=>p.category===panel && p.theme===name)){toast("This theme is used by artworks. Reassign those artworks first.");return;}
 data.categoryThemes[panel].splice(Number(b.dataset.themeRemove),1); if(persist("Theme removed"))renderThemeManager();
});
$("#p-category").addEventListener("change",()=>refreshProductTheme());
const dlg = $("#product-dialog");
function setPreview(src) { const img = $("#p-preview"); img.hidden = !src; img.src = src || ""; }
function openProduct(p) {
  $("#dialog-title").textContent = p ? "Edit product" : "Add product";
  $("#p-id").value = p?.id || "";
  $("#p-name").value = p?.name || "";
  $("#p-price").value = p?.price ?? "";
  $("#p-tag").value = p?.tag || "";
  $("#p-desc").value = p?.desc || ""; $("#p-old").value = p?.oldPrice || "";
  $("#p-category").value = p?.category || "single-panel";
  refreshProductTheme(p?.theme || "");
  $("#p-image").value = p?.image || "";
  $("#p-file").value = ""; $("#p-error").textContent = "";
  setPreview(safeUrl(p?.image));
  dlg.showModal();
}
$("#add-product").addEventListener("click", () => openProduct(null));
$("#p-cancel").addEventListener("click", () => dlg.close());
$("#p-image").addEventListener("input", e => setPreview(safeUrl(e.target.value.trim())));
$("#p-file").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const url = await fileToDataUrl(f, 900); $("#p-image").value = url; setPreview(url); }
  catch { $("#p-error").textContent = "Could not read that image. Try a JPG or PNG."; }
});
$("#product-form").addEventListener("submit", e => {
  e.preventDefault();
  const image = $("#p-image").value.trim();
  if (!safeUrl(image)) { $("#p-error").textContent = "Add an image link (https://...) or upload a photo."; return; }
  const item = { id: $("#p-id").value || "p" + Date.now(), category: $("#p-category").value, theme: $("#p-theme").value, name: $("#p-name").value.trim(), price: Number($("#p-price").value), tag: $("#p-tag").value.trim().toUpperCase(), image,
    desc: $("#p-desc").value.trim(), oldPrice: Number($("#p-old").value) || 0 };
  const i = data.products.findIndex(p => p.id === item.id);
  if (i >= 0) data.products[i] = item; else data.products.push(item);
  if (persist(i >= 0 ? "Product updated" : "Product added")) { dlg.close(); renderProducts(); }
});

// ---------- Hero slides ----------
const linkOptions = [["#bestsellers", "Bestsellers"], ["#new-collection", "New collection"], ["#categories", "Collections"], ["#about", "Our story"], ["#contact", "Contact"]];
function renderHero() {
  $("#hero-list").innerHTML = data.heroes.map((h, i) => `
    <div class="card slide-card" data-i="${i}">
      <div class="slide-head"><h2>Slide ${i + 1}</h2><button class="btn danger small" data-remove="${i}">Remove</button></div>
      <div>
        <div class="preview-box" style="background-image:url('${esc(safeUrl(h.image))}')"></div>
        <label class="btn ghost small file-btn" style="margin-top:10px">Upload photo<input type="file" accept="image/*" data-upload="${i}" hidden></label>
      </div>
      <div class="slide-fields">
        <label class="wide">Image link<input data-f="image" value="${esc(h.image)}"></label>
        <label>Small heading<input data-f="eyebrow" value="${esc(h.eyebrow)}"></label>
        <label>Button text<input data-f="button" value="${esc(h.button)}"></label>
        <label>Title line 1<input data-f="line1" value="${esc(h.line1)}"></label>
        <label>Title line 2 (italic)<input data-f="line2" value="${esc(h.line2)}"></label>
        <label class="wide">Description<input data-f="text" value="${esc(h.text)}"></label>
        <label>Button goes to<select data-f="link">${linkOptions.map(([v, n]) => `<option value="${v}"${h.link === v ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      </div>
    </div>`).join("") || `<div class="card empty">No slides. Select “Add slide” to create one.</div>`;
}
$("#hero-list").addEventListener("input", e => {
  const card = e.target.closest("[data-i]"), f = e.target.dataset.f;
  if (!card || !f) return;
  data.heroes[card.dataset.i][f] = e.target.value;
  if (f === "image") card.querySelector(".preview-box").style.backgroundImage = `url('${safeUrl(e.target.value)}')`;
});
$("#hero-list").addEventListener("change", async e => {
  if (e.target.dataset.upload === undefined) return;
  const f = e.target.files[0]; if (!f) return;
  try { data.heroes[e.target.dataset.upload].image = await fileToDataUrl(f, 1800, 0.78); renderHero(); toast("Photo added. Select “Save slides” to publish."); }
  catch { toast("Could not read that image."); }
});
$("#hero-list").addEventListener("click", e => {
  const r = e.target.closest("[data-remove]"); if (!r) return;
  if (data.heroes.length <= 1) { toast("Keep at least one slide."); return; }
  if (confirm("Remove this slide?")) { data.heroes.splice(Number(r.dataset.remove), 1); renderHero(); }
});
$("#add-slide").addEventListener("click", () => {
  data.heroes.push({ eyebrow: "NEW ARRIVALS", line1: "Your new", line2: "headline.", text: "Describe this offer in one short line.", button: "SHOP NOW", link: "#bestsellers", image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=85" });
  renderHero();
});
$("#save-hero").addEventListener("click", () => persist("Slides saved"));

// ---------- Bundle discounts ----------
function renderDiscount(){const d=data.discount||{enabled:false,minItems:3,percentage:10};$("#discount-enabled").checked=!!d.enabled;$("#discount-min-items").value=d.minItems??3;$("#discount-percentage").value=d.percentage??10;}
$("#save-discount").addEventListener("click",()=>{const minItems=Math.max(1,Math.floor(Number($("#discount-min-items").value)||1)),percentage=Math.min(100,Math.max(0,Number($("#discount-percentage").value)||0));data.discount={enabled:$("#discount-enabled").checked,minItems,percentage};persist("Discount rule saved");});

// ---------- Customer feedback ----------
const safeMedia = u => /^(https?:|data:(image|audio)\/)/i.test(u || "") ? u : "";
const rdlg = $("#review-dialog");
const clampRating = v => Math.max(1, Math.min(5, Number(v) || 5));
function renderReviewHeading() { const h = data.reviewsHeading || {}; $$("[data-h]").forEach(i => i.value = h[i.dataset.h] ?? ""); }
$("#save-review-heading").addEventListener("click", () => {
  data.reviewsHeading = data.reviewsHeading || {};
  $$("[data-h]").forEach(i => data.reviewsHeading[i.dataset.h] = i.value.trim());
  persist("Heading saved");
});
function renderReviews() {
  const list = Array.isArray(data.reviews) ? data.reviews : [];
  $("#review-count").textContent = list.length ? `${list.length} feedback${list.length === 1 ? "" : "s"} shown on the home page` : "Manage the reviews shown in “Spaces made special.”";
  $("#review-list").innerHTML = list.length ? list.map(r => {
    const n = clampRating(r.rating);
    return `<article class="card review-admin-item">
      ${safeMedia(r.image) ? `<img class="thumb" src="${esc(safeMedia(r.image))}" alt="">` : `<div class="thumb ph">${esc((r.name || "?").trim().charAt(0).toUpperCase())}</div>`}
      <div class="review-admin-body">
        <div class="stars-admin" aria-label="${n} out of 5 stars">${"★".repeat(n)}${"☆".repeat(5 - n)}</div>
        <p>“${esc(r.text)}”</p>
        <small>— ${esc(r.name)}${r.city ? `, ${esc(r.city)}` : ""}</small>
        ${safeMedia(r.audio) ? `<audio controls preload="none" src="${esc(safeMedia(r.audio))}"></audio>` : ""}
      </div>
      <div class="row-actions">
        <button class="btn ghost small" data-redit="${esc(r.id)}">Edit</button>
        <button class="btn danger small" data-rdel="${esc(r.id)}">Delete</button>
      </div>
    </article>`;
  }).join("") : `<div class="card empty">No feedback yet. Select “Add feedback” to create one.</div>`;
}
function setReviewPhoto(src) {
  const img = $("#r-photo-preview"); $("#r-photo").value = src || "";
  img.hidden = !src; img.src = src || ""; $("#r-photo-clear").hidden = !src;
}
function setReviewAudio(src) {
  const au = $("#r-audio-preview"); $("#r-audio").value = src || "";
  au.hidden = !src; au.removeAttribute("src"); if (src) au.src = src; $("#r-audio-clear").hidden = !src;
}
function openReview(r) {
  $("#review-dialog-title").textContent = r ? "Edit customer feedback" : "Add customer feedback";
  $("#r-id").value = r?.id || "";
  $("#r-name").value = r?.name || "";
  $("#r-city").value = r?.city || "";
  $("#r-rating").value = String(clampRating(r?.rating));
  $("#r-text").value = r?.text || "";
  $("#r-photo-file").value = ""; $("#r-audio-file").value = ""; $("#r-error").textContent = "";
  setReviewPhoto(safeMedia(r?.image)); setReviewAudio(safeMedia(r?.audio));
  rdlg.showModal();
}
$("#add-review").addEventListener("click", () => openReview(null));
$("#r-cancel").addEventListener("click", () => rdlg.close());
$("#r-photo-clear").addEventListener("click", () => { setReviewPhoto(""); $("#r-photo-file").value = ""; });
$("#r-audio-clear").addEventListener("click", () => { setReviewAudio(""); $("#r-audio-file").value = ""; });
$("#r-photo-file").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try { setReviewPhoto(await fileToDataUrl(f, 700, 0.8)); $("#r-error").textContent = ""; }
  catch { $("#r-error").textContent = "Could not read that photo. Try a JPG or PNG."; }
});
const audioMimes = { mp3: "audio/mpeg", m4a: "audio/mp4", mp4: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", opus: "audio/ogg", oga: "audio/ogg", webm: "audio/webm", amr: "audio/amr" };
$("#r-audio-file").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  if (f.size > 1024 * 1024) { $("#r-error").textContent = "That voice message is over 1 MB. Use a shorter one."; e.target.value = ""; return; }
  const ext = (f.name.split(".").pop() || "").toLowerCase();
  const mime = f.type && f.type.startsWith("audio/") ? f.type : (audioMimes[ext] || "audio/mpeg");
  const reader = new FileReader();
  reader.onerror = () => { $("#r-error").textContent = "Could not read that audio file."; };
  reader.onload = () => { setReviewAudio(String(reader.result).replace(/^data:[^;,]*/, `data:${mime}`)); $("#r-error").textContent = ""; };
  reader.readAsDataURL(f);
});
$("#review-form").addEventListener("submit", e => {
  e.preventDefault();
  const item = { id: $("#r-id").value || "r" + Date.now(), name: $("#r-name").value.trim(), city: $("#r-city").value.trim(), rating: clampRating($("#r-rating").value), text: $("#r-text").value.trim(), image: $("#r-photo").value, audio: $("#r-audio").value };
  if (!item.name || !item.text) { $("#r-error").textContent = "Add the customer name and their feedback."; return; }
  const before = JSON.stringify(data.reviews || []);
  data.reviews = Array.isArray(data.reviews) ? data.reviews : [];
  const i = data.reviews.findIndex(r => r.id === item.id);
  if (i >= 0) data.reviews[i] = item; else data.reviews.push(item);
  if (persist(i >= 0 ? "Feedback updated" : "Feedback added")) { rdlg.close(); renderReviews(); }
  else { data.reviews = JSON.parse(before); $("#r-error").textContent = "Browser storage is full. Use a smaller photo or a shorter voice message."; }
});
$("#review-list").addEventListener("click", e => {
  const edit = e.target.closest("[data-redit]"), del = e.target.closest("[data-rdel]");
  if (edit) openReview(data.reviews.find(r => r.id === edit.dataset.redit));
  if (del) {
    const r = data.reviews.find(x => x.id === del.dataset.rdel);
    if (r && confirm(`Delete feedback from “${r.name}”? This can't be undone.`)) {
      data.reviews = data.reviews.filter(x => x.id !== r.id);
      if (persist("Feedback deleted")) renderReviews();
    }
  }
});

// ---------- Offer banner ----------
function renderOffer() {
  const o = data.offer || {};
  $$("[data-o]").forEach(i => i.value = o[i.dataset.o] ?? "");
  $("#offer-preview").style.backgroundImage = safeUrl(o.image) ? `url('${safeUrl(o.image).replace(/'/g, "%27")}')` : "none";
}
$("#view-offer").addEventListener("input", e => {
  const f = e.target.dataset.o; if (!f) return;
  data.offer = data.offer || {}; data.offer[f] = e.target.value;
  if (f === "image") $("#offer-preview").style.backgroundImage = safeUrl(e.target.value) ? `url('${safeUrl(e.target.value).replace(/'/g, "%27")}')` : "none";
});
$("#offer-file").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try { data.offer = data.offer || {}; data.offer.image = await fileToDataUrl(f, 1400, 0.8); renderOffer(); toast("Photo added. Select “Save banner” to publish."); }
  catch { toast("Could not read that image."); }
  e.target.value = "";
});
$("#save-offer").addEventListener("click", () => persist("Offer banner saved"));

// ---------- Settings ----------
function renderSettings() { $$("[data-s]").forEach(i => i.value = data[i.dataset.s] ?? ""); $$("[data-k]").forEach(i => i.value = localStorage.getItem(KEY_PREFIX + i.dataset.k) || ""); }
$("#save-settings").addEventListener("click", () => {
  $$("[data-k]").forEach(i => { try { localStorage.setItem(KEY_PREFIX + i.dataset.k, i.value.trim()); } catch (e) {} });
  $$("[data-s]").forEach(i => data[i.dataset.s] = i.value.trim());
  data.whatsapp = data.whatsapp.replace(/\D/g, "");
  renderSettings();
  persist("Settings saved");
});
$("#test-sheet").addEventListener("click", async () => {
  const url = $('[data-s="sheetUrl"]').value.trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(url)) { toast("Paste the Web app URL first (it must end with /exec)."); return; }
  try {
    // Step 1: check the link really is our script (GET reply can be read)
    try {
      const r = await fetch(url + "?action=ping"), j = await r.json();
      if (!j.ok) throw 0;
    } catch (_) { toast("The link did not answer correctly. Deploy as Web app with access “Anyone”, and re-deploy a NEW VERSION of the latest script."); return; }
    await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ orderId: "TEST-" + Date.now().toString(36).toUpperCase(), token: Array.from(crypto.getRandomValues(new Uint8Array(20)), b => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b & 31]).join(""), name: "TEST ORDER", phone1: "0000000000", phone2: "", address: "Test from admin panel", items: "Test item x1", subtotal: 0, discount: 0, total: 0 }) });
    toast("Link works ✓ Test order sent. Check your sheet in a few seconds.");
  } catch (e) { toast("Could not reach Google. Check the link and your internet."); }
});
$("#save-pass").addEventListener("click", () => {
  const v = $("#new-pass").value;
  if (v.length < 6) { toast("Use at least 6 characters."); return; }
  localStorage.setItem(PASS_KEY, v); $("#new-pass").value = ""; toast("Password changed");
});

// ---------- Backup ----------
$("#export").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `wallencia-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  URL.revokeObjectURL(a.href);
});
$("#import").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.products) || !Array.isArray(d.heroes)) throw 0;
    data = { ...WStore.defaults(), ...d };
    if (persist("Backup restored")) renderAll();
  } catch { toast("That file isn't a valid Wallencia backup."); }
  e.target.value = "";
});
$("#reset").addEventListener("click", () => {
  if (confirm("Reset products, slides and settings to the original defaults?")) { WStore.reset(); data = WStore.load(); renderAll(); toast("Reset to defaults"); }
});

function renderAll() { renderOrders(); loadOrders(true); renderProducts(); renderHero(); renderSettings(); renderThemeManager(); renderDiscount(); renderOffer(); renderReviews(); renderReviewHeading(); renderDeal(); renderAnnounce(); renderNewCol(); renderSizes(); }

// ---------- Sizes
function renderSizes() {
  const l = data.sizes || [];
  $("#size-list").innerHTML = l.length ? l.map((s, i) => `<span class="theme-chip">${esc(s.label)}${Number(s.price) > 0 ? ` – Rs. ${Number(s.price).toLocaleString("en-US")}` : " – product price"}<button type="button" data-size-remove="${i}" aria-label="Remove size">×</button></span>`).join("") : `<span class="sub">No sizes: customers add straight to cart.</span>`;
}
$("#size-add").addEventListener("click", () => {
  const label = $("#size-name").value.trim(); if (!label) { toast("Enter a size name."); return; }
  data.sizes = data.sizes || []; data.sizes.push({ label, price: Math.max(0, Number($("#size-extra").value) || 0) });
  if (persist("Size added")) { $("#size-name").value = ""; $("#size-extra").value = 0; renderSizes(); }
});
$("#size-list").addEventListener("click", e => {
  const b = e.target.closest("[data-size-remove]"); if (!b) return;
  data.sizes.splice(Number(b.dataset.sizeRemove), 1); if (persist("Size removed")) renderSizes();
});

// ---------- Deal & Countdown ----------
function toLocalInput(iso) {
  const t = Date.parse(iso); if (!t) return "";
  return new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function renderDeal() {
  const x = data.deal || {};
  $("#deal-enabled").checked = !!x.enabled;
  $("#deal-label").value = x.label ?? ""; $("#deal-headline").value = x.headline ?? "";
  $("#deal-product").innerHTML = data.products.length
    ? data.products.map(p => `<option value="${esc(p.id)}">${esc(p.name)} — Rs. ${Number(p.price).toLocaleString("en-US")}</option>`).join("")
    : `<option value="">No products yet</option>`;
  $("#deal-product").value = data.products.some(p => p.id === x.productId) ? x.productId : (data.products[0]?.id || "");
  $("#deal-type").value = x.type || "percent"; $("#deal-value").value = x.value ?? 20; $("#deal-end").value = toLocalInput(x.endsAt);
  updateDealPreview();
}
function readDealForm() {
  const type = $("#deal-type").value;
  let value = Math.max(0, Number($("#deal-value").value) || 0);
  if (type === "percent") value = Math.min(99, value);
  const end = $("#deal-end").value;
  return { enabled: $("#deal-enabled").checked, label: $("#deal-label").value.trim(), headline: $("#deal-headline").value.trim(), productId: $("#deal-product").value, type, value, endsAt: end ? new Date(end).toISOString() : "" };
}
function updateDealPreview() {
  const f = readDealForm(), p = data.products.find(x => x.id === f.productId), box = $("#deal-preview");
  if (!p) { box.innerHTML = `<p class="sub">Add a product first, then choose it here.</p>`; return; }
  const orig = Number(p.price) || 0, price = WStore.dealPrice(orig, f.type, f.value), saving = orig - price;
  const pct = orig ? Math.round(saving / orig * 100) : 0, end = Date.parse(f.endsAt), now = Date.now();
  let status, cls = "bad";
  if (!end) status = "Set an end date and time.";
  else if (end <= now) status = "That end time has already passed, so the deal will not show.";
  else if (!f.enabled) status = "Switched off. Tick “Show this deal on the website” to publish it.";
  else if (!(price < orig)) status = "The discount is too small to change the price.";
  else {
    const mins = Math.max(1, Math.round((end - now) / 60000)), d = Math.floor(mins / 1440), h = Math.floor(mins % 1440 / 60), m = mins % 60;
    status = `Will be live until ${new Date(end).toLocaleString()} (${d ? d + "d " : ""}${h}h ${m}m from now).`; cls = "ok";
  }
  box.innerHTML = `<img class="thumb" src="${esc(safeUrl(p.image))}" alt="">
    <div><strong>${esc(p.name)}</strong>
    <p>Normal price <s>Rs. ${orig.toLocaleString("en-US")}</s> → <b>Rs. ${price.toLocaleString("en-US")}</b> <span class="tag-pill">${pct}% OFF · save Rs. ${saving.toLocaleString("en-US")}</span></p>
    <p class="deal-status ${cls}">${status}</p></div>`;
}
$("#view-deal").addEventListener("input", updateDealPreview);
$("#view-deal").addEventListener("change", updateDealPreview);
$("#view-deal").addEventListener("click", e => {
  const b = e.target.closest("[data-add-hours]"); if (!b) return;
  $("#deal-end").value = toLocalInput(new Date(Date.now() + Number(b.dataset.addHours) * 3600000).toISOString());
  updateDealPreview();
});
$('[data-tab="deal"]').addEventListener("click", renderDeal);
$("#save-deal").addEventListener("click", () => {
  const f = readDealForm(), p = data.products.find(x => x.id === f.productId);
  if (f.enabled) {
    if (!p) { toast("Choose a design for the deal."); return; }
    if (!(f.value > 0)) { toast("Enter a discount amount."); return; }
    if (!f.endsAt || Date.parse(f.endsAt) <= Date.now()) { toast("Set an end date and time in the future."); return; }
    if (!(WStore.dealPrice(p.price, f.type, f.value) < Number(p.price))) { toast("That discount is too small for this price."); return; }
  }
  data.deal = f; if (persist(f.enabled ? "Deal saved and live" : "Deal saved (switched off)")) updateDealPreview();
});

// ---------- Announcement bar ----------
function renderAnnounce() {
  $("#an-enabled").checked = data.announcementEnabled !== false;
  $("#an-text").value = data.announcement ?? "";
  $("#an-speed").value = data.announcementSpeed || "normal";
  updateAnnouncePreview();
}
function updateAnnouncePreview() { $("#an-preview").textContent = $("#an-text").value.trim() || "(empty: the bar will be hidden)"; }
$("#view-announce").addEventListener("input", updateAnnouncePreview);
$("#save-announce").addEventListener("click", () => {
  data.announcementEnabled = $("#an-enabled").checked;
  data.announcement = $("#an-text").value.trim();
  data.announcementSpeed = $("#an-speed").value;
  persist("Announcement saved");
});

// ---------- New design collection ----------
const ncData = () => (data.newCollection = data.newCollection || { enabled: true, eyebrow: "", title: "", text: "", countdownEnabled: false, countdownLabel: "", endsAt: "", items: [] });
function renderNewCol() {
  const nc = ncData(); nc.items = Array.isArray(nc.items) ? nc.items : [];
  $("#nc-enabled").checked = nc.enabled !== false;
  $("#nc-eyebrow-in").value = nc.eyebrow ?? ""; $("#nc-title-in").value = nc.title ?? ""; $("#nc-text-in").value = nc.text ?? "";
  $("#nc-cd-enabled").checked = !!nc.countdownEnabled; $("#nc-cd-label").value = nc.countdownLabel ?? ""; $("#nc-cd-end").value = toLocalInput(nc.endsAt);
  $("#nc-count").textContent = `${nc.items.length} design${nc.items.length === 1 ? "" : "s"} · shown on the home page between Collections and Bestsellers.`;
  $("#nc-rows").innerHTML = nc.items.length ? nc.items.map(p => `
    <tr>
      <td><img class="thumb" src="${esc(safeUrl(p.image))}" alt=""></td>
      <td><strong>${esc(p.name)}</strong></td>
      <td>${esc(panelLabel(p.category))}</td>
      <td>Rs. ${Number(p.price).toLocaleString("en-US")}</td>
      <td>${p.tag ? `<span class="tag-pill">${esc(p.tag)}</span>` : "—"}</td>
      <td><div class="row-actions">
        <button class="btn ghost small" data-ncedit="${esc(p.id)}">Edit</button>
        <button class="btn danger small" data-ncdel="${esc(p.id)}">Delete</button>
      </div></td>
    </tr>`).join("") : `<tr><td colspan="6" class="empty">No designs yet. Select “Add design” to add the first one.</td></tr>`;
}
$("#save-newcol").addEventListener("click", () => {
  const nc = ncData(), end = $("#nc-cd-end").value, cdOn = $("#nc-cd-enabled").checked;
  if (cdOn && (!end || new Date(end).getTime() <= Date.now())) { toast("Set a countdown end date and time in the future."); return; }
  Object.assign(nc, { enabled: $("#nc-enabled").checked, eyebrow: $("#nc-eyebrow-in").value.trim(), title: $("#nc-title-in").value.trim(), text: $("#nc-text-in").value.trim(), countdownEnabled: cdOn, countdownLabel: $("#nc-cd-label").value.trim(), endsAt: end ? new Date(end).toISOString() : "" });
  persist("New collection saved");
});
$("#view-newcol").addEventListener("click", e => {
  const b = e.target.closest("[data-nc-hours]"); if (!b) return;
  $("#nc-cd-end").value = toLocalInput(new Date(Date.now() + Number(b.dataset.ncHours) * 3600000).toISOString());
});
const nidlg = $("#newitem-dialog");
function setNiPreview(src) { const img = $("#ni-preview"); img.hidden = !src; img.src = src || ""; }
function openNewItem(p) {
  $("#newitem-title").textContent = p ? "Edit design" : "Add design";
  $("#ni-id").value = p?.id || ""; $("#ni-name").value = p?.name || ""; $("#ni-price").value = p?.price ?? "";
  $("#ni-tag").value = p ? (p.tag || "") : "NEW"; $("#ni-category").value = p?.category || "single-panel";
  $("#ni-image").value = p?.image || ""; $("#ni-file").value = ""; $("#ni-error").textContent = "";
  setNiPreview(safeUrl(p?.image)); nidlg.showModal();
}
$("#add-newitem").addEventListener("click", () => openNewItem(null));
$("#ni-cancel").addEventListener("click", () => nidlg.close());
$("#ni-image").addEventListener("input", e => setNiPreview(safeUrl(e.target.value.trim())));
$("#ni-file").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const url = await fileToDataUrl(f, 900); $("#ni-image").value = url; setNiPreview(url); }
  catch { $("#ni-error").textContent = "Could not read that image. Try a JPG or PNG."; }
});
$("#newitem-form").addEventListener("submit", e => {
  e.preventDefault();
  const image = $("#ni-image").value.trim();
  if (!safeUrl(image)) { $("#ni-error").textContent = "Add an image link (https://...) or upload a photo."; return; }
  const nc = ncData(), item = { id: $("#ni-id").value || "n" + Date.now(), category: $("#ni-category").value, name: $("#ni-name").value.trim(), price: Number($("#ni-price").value), tag: $("#ni-tag").value.trim().toUpperCase(), image };
  const before = JSON.stringify(nc.items), i = nc.items.findIndex(p => p.id === item.id);
  if (i >= 0) nc.items[i] = item; else nc.items.push(item);
  if (persist(i >= 0 ? "Design updated" : "Design added")) { nidlg.close(); renderNewCol(); }
  else { nc.items = JSON.parse(before); $("#ni-error").textContent = "Browser storage is full. Use a smaller photo or an image link."; }
});
$("#nc-rows").addEventListener("click", e => {
  const edit = e.target.closest("[data-ncedit]"), del = e.target.closest("[data-ncdel]"), nc = ncData();
  if (edit) openNewItem(nc.items.find(p => p.id === edit.dataset.ncedit));
  if (del) {
    const p = nc.items.find(x => x.id === del.dataset.ncdel);
    if (p && confirm(`Delete “${p.name}”? This can't be undone.`)) { nc.items = nc.items.filter(x => x.id !== p.id); if (persist("Design deleted")) renderNewCol(); }
  }
});

// ---------- Orders (live from the Google Sheet; last copy is also kept in this browser) ----------
const KEY_PREFIX = "wallencia_admin_";
const ORDERS_CACHE = "wallencia_admin_orders_cache";
const ORDER_STATUSES = ["NEW", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];
let orders = [], ordersSyncedAt = 0, ordersBusy = false;
try { const c = JSON.parse(localStorage.getItem(ORDERS_CACHE) || "null"); if (c && Array.isArray(c.orders)) { orders = c.orders; ordersSyncedAt = c.at || 0; } } catch (e) {}
const sheetApi = () => /^https:\/\/script\.google\.com\/.+\/exec$/.test(data.sheetUrl || "") ? data.sheetUrl : "";
const adminKey = () => localStorage.getItem(KEY_PREFIX + "adminKey") || "";
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-US");
const ordersErrText = e => ({
  nokey: "Set ADMIN_KEY inside the Google script first (see ORDERS-SETUP.txt step 6), then deploy a New version.",
  badkey: "The Orders key is wrong. It must be exactly the same as ADMIN_KEY in the Google script (Settings > Orders key).",
  network: "Could not reach Google. Check your internet and the Web app link in Settings.",
  nolink: "Paste the Google Sheet Web app URL in Settings first.",
  nokeyhere: "Type your Orders key in Settings first.",
  unknown: "The Google script did not understand the request. Deploy the NEW script version (ORDERS-SETUP.txt step 7)."
}[e] || "Could not load orders (" + e + ").");

async function sheetCall(params) {
  const url = sheetApi(); if (!url) throw "nolink";
  const key = adminKey(); if (!key) throw "nokeyhere";
  let j;
  try { const r = await fetch(url + "?" + new URLSearchParams({ ...params, adminKey: key })); j = await r.json(); } catch (e) { throw "network"; }
  if (!j || !j.ok) throw (j && j.error) === "unknown action" ? "unknown" : ((j && j.error) || "network");
  return j;
}
async function loadOrders(quiet) {
  if (ordersBusy) return; ordersBusy = true;
  const btn = $("#orders-refresh"); btn.disabled = true; btn.textContent = "Loading…";
  try {
    const j = await sheetCall({ action: "list" });
    orders = j.orders || []; ordersSyncedAt = Date.now();
    try { localStorage.setItem(ORDERS_CACHE, JSON.stringify({ orders, at: ordersSyncedAt })); } catch (e) {}
    $("#orders-error").textContent = "";
  } catch (e) { if (!(quiet && (e === "nolink" || e === "nokeyhere") && !orders.length)) $("#orders-error").textContent = ordersErrText(e) + (orders.length ? " Showing the last saved copy." : ""); }
  ordersBusy = false; btn.disabled = false; btn.textContent = "Refresh"; renderOrders();
}
function renderOrders() {
  const q = $("#order-search").value.trim().toLowerCase(), f = $("#order-filter").value;
  const cnt = s => orders.filter(o => o.status === s).length;
  $("#order-stats").innerHTML = [["Total", orders.length, ""], ["New", cnt("NEW"), "new"], ["Confirmed", cnt("CONFIRMED"), "ok"], ["Shipped", cnt("SHIPPED"), "ship"], ["Delivered", cnt("DELIVERED"), "ok"], ["Cancelled", cnt("CANCELLED"), "bad"]]
    .map(([l, n, c]) => `<div class="stat ${c}"><b>${n}</b><span>${l}</span></div>`).join("");
  const nNew = cnt("NEW"), badge = $("#orders-badge"); badge.hidden = !nNew; badge.textContent = nNew;
  $("#orders-sync").textContent = ordersSyncedAt ? "Last updated " + new Date(ordersSyncedAt).toLocaleString() + " · refreshes by itself every minute" : "Orders come straight from your Google Sheet.";
  const list = orders.filter(o => (f === "all" || o.status === f) && (!q || [o.orderId, o.name, o.phone1, o.phone2, o.email, o.town, o.district, o.address, o.items].join(" ").toLowerCase().includes(q)));
  const root = $("#orders-list");
  if (!list.length) { root.innerHTML = `<div class="card"><p class="sub">${orders.length ? "No orders match your search." : "No orders yet. New orders appear here automatically."}</p></div>`; return; }
  root.innerHTML = list.map(o => {
    const cancelled = o.status === "CANCELLED", wa = String(o.phone1 || "").replace(/\D/g, "").replace(/^0/, "94");
    return `<article class="order-card${cancelled ? " is-cancelled" : ""}">
      <header><div><strong>${esc(o.orderId)}</strong><small>${esc(o.date)}</small></div>
        <select class="order-status st-${esc(o.status.toLowerCase())}" data-order="${esc(o.orderId)}" aria-label="Order status">${ORDER_STATUSES.map(s => `<option${s === o.status ? " selected" : ""}>${s}</option>`).join("")}</select></header>
      ${cancelled ? `<p class="cancel-banner">✕ CANCELLED ${o.cancelledBy ? "by " + esc(o.cancelledBy.toLowerCase()) : ""}${o.cancelledAt ? " on " + esc(o.cancelledAt) : (o.updated ? " on " + esc(o.updated) : "")}</p>` : ""}
      <div class="order-grid">
        <div><span>Customer</span><b>${esc(o.name)}</b>${o.email ? `<small>${esc(o.email)}</small>` : ""}</div>
        <div><span>WhatsApp / Mobile</span><b>${wa ? `<a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${esc(o.phone1)}</a>` : esc(o.phone1)}</b>${o.phone2 && o.phone2 !== o.phone1 ? `<small>${esc(o.phone2)}</small>` : ""}</div>
        <div><span>Delivery address</span><b>${esc(o.address)}</b><small>${esc([o.town, o.district].filter(Boolean).join(", "))}</small></div>
        <div><span>Total</span><b>${money(o.total)}</b><small>Subtotal ${money(o.subtotal)}${o.discount ? " · Discount −" + money(o.discount) : ""}</small></div>
      </div>
      <pre class="order-items">${esc(o.items)}</pre>
    </article>`;
  }).join("");
}
$("#orders-list").addEventListener("change", async e => {
  const sel = e.target.closest(".order-status"); if (!sel) return;
  const id = sel.dataset.order, o = orders.find(x => x.orderId === id); if (!o) return;
  const to = sel.value;
  if (to === "CANCELLED" && !confirm("Mark order " + id + " as CANCELLED?")) { sel.value = o.status; return; }
  sel.disabled = true;
  try { await sheetCall({ action: "setstatus", orderId: id, status: to }); toast("Order " + id + " → " + to); await loadOrders(true); }
  catch (err) { sel.value = o.status; toast(ordersErrText(err)); }
  sel.disabled = false;
});
$("#orders-refresh").addEventListener("click", () => loadOrders(false));
$("#order-search").addEventListener("input", renderOrders);
$("#order-filter").addEventListener("change", renderOrders);
$("#orders-csv").addEventListener("click", () => {
  if (!orders.length) { toast("No orders to download yet."); return; }
  const cols = [["Order ID", "orderId"], ["Date", "date"], ["Name", "name"], ["WhatsApp", "phone1"], ["Mobile", "phone2"], ["Email", "email"], ["Address", "address"], ["Town", "town"], ["District", "district"], ["Items", "items"], ["Subtotal", "subtotal"], ["Discount", "discount"], ["Total", "total"], ["Status", "status"], ["Cancelled At", "cancelledAt"], ["Cancelled By", "cancelledBy"]];
  const cell = v => { v = String(v ?? ""); if (/^[=+\-@]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const csv = "﻿" + [cols.map(c => cell(c[0])).join(",")].concat(orders.map(o => cols.map(c => cell(o[c[1]])).join(","))).join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "wallencia-orders-" + new Date().toISOString().slice(0, 10) + ".csv"; a.click(); URL.revokeObjectURL(a.href);
});
setInterval(() => { if (!$("#admin").hidden && !document.hidden && !$("#view-orders").hidden) loadOrders(true); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && !$("#admin").hidden && !$("#view-orders").hidden) loadOrders(true); });

// Auto sign-in runs last so every function and constant above is ready
if (sessionStorage.getItem(SESSION_KEY) === "1") showAdmin();
