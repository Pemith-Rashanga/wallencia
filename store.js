// Shared data layer: used by the storefront (script.js) and the admin panel (admin.js).
// Data is saved in this browser's localStorage. See README for how to connect a real backend.
const WStore = (() => {
  const CFG = (typeof window !== "undefined" && window.WALLENCIA_CONFIG) || {};
  const CFG_SHEET = String(CFG.sheetUrl || "").trim();
  const KEY = "wallencia_data_v1";
  const defaults = {
    announcement: "A little art makes a big difference — explore our latest collection",
    announcementEnabled: true,
    announcementSpeed: "normal",
    // Sizes offered on every product (Admin > Products > Sizes). "price" is the full price for that size (0 = use the product price).
    sizes: [{ label: "Small", price: 0 }, { label: "Medium", price: 0 }, { label: "Large", price: 0 }],
    deliveryText: "FREE DELIVERY",
    // "New design collection" section between Collections and Bestsellers (Admin > New collection)
    newCollection: { enabled: true, eyebrow: "JUST LANDED", title: "New design collection", text: "Fresh designs, just added to the Wallencia family.", countdownEnabled: false, countdownLabel: "NEW DROP ENDS IN", endsAt: "", items: [] },
    discount: { enabled: false, minItems: 3, percentage: 10 },
    // Limited-time deal (countdown banner at the top of the home page), managed in Admin > Deal & Countdown
    deal: { enabled: false, label: "TODAY'S DEAL", headline: "Limited time only. Grab it before the timer runs out.", productId: "", type: "percent", value: 20, endsAt: "" },
    // Google Apps Script web app URL that saves orders into a Google Sheet (Admin > Settings)
    sheetUrl: CFG_SHEET,
    whatsapp: "94743835588",
    whatsappMessage: "Hi Wallencia! I'd like some help choosing wall art.",
    email: "hello@wallencia.com",
    phone: "+94 77 000 0000",
    hours: "Mon – Sat, 9am – 6pm",
    heroes: [
      { eyebrow: "ART THAT FEELS LIKE HOME", line1: "Make room for", line2: "beautiful things.", text: "Thoughtfully selected wall art for spaces that tell your story.", button: "EXPLORE COLLECTION", link: "#bestsellers", image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=2000&q=85" },
      { eyebrow: "A NEW SEASON OF STYLE", line1: "Your walls,", line2: "your expression.", text: "Find the perfect piece to bring your room together.", button: "SHOP WALL ART", link: "#categories", image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=2000&q=85" },
      { eyebrow: "MADE TO MAKE YOU FEEL", line1: "Bring your space", line2: "to life.", text: "Discover art that makes every day feel a little more special.", button: "DISCOVER MORE", link: "#bestsellers", image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85" }
    ],
    offer: { eyebrow: "A LITTLE SOMETHING FOR YOU", line1: "Make your walls", line2: "more wonderful.", text: "Explore the collection and find a piece you'll love coming home to.", button: "SHOP THE COLLECTION", link: "#categories", image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85" },
    reviewsHeading: { eyebrow: "KIND WORDS", title: "Spaces made special." },
    reviews: [
      { id: "r1", name: "Nadeesha", city: "Colombo", rating: 5, text: "The quality is beautiful and it completely changed the feeling of our living room.", image: "", audio: "" },
      { id: "r2", name: "Kavindu", city: "Galle", rating: 5, text: "Exactly what I was looking for. The colours and finish are even better in person.", image: "", audio: "" },
      { id: "r3", name: "Amaya", city: "Negombo", rating: 5, text: "Ordering was easy and the wall art looks amazing in our home.", image: "", audio: "" }
    ],
    categoryThemes: {
      "single-panel": ["Flower Design", "Sun & Moon", "Abstract", "Nature", "Animals"],
      "three-panel": ["Flower Design", "Sun & Moon", "Landscape", "Abstract", "Nature"],
      "four-panel": ["Flower Design", "Sun & Moon", "Landscape", "Abstract", "Nature"],
      "five-panel": ["Flower Design", "Sun & Moon", "Landscape", "Abstract", "Nature"]
    },
    products: [
      { id: "p1", category: "single-panel", theme: "Abstract", name: "Neutral Abstract Canvas", price: 3500, tag: "BESTSELLER", image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=900&q=85" },
      { id: "p2", category: "three-panel", theme: "Nature", name: "Olive Composition", price: 4900, tag: "", image: "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?auto=format&fit=crop&w=900&q=85" },
      { id: "p3", category: "five-panel", theme: "Landscape", name: "Gallery Set", price: 6500, tag: "NEW", image: "https://images.unsplash.com/photo-1578301978693-85fa9c0320b9?auto=format&fit=crop&w=900&q=85" }
    ]
  };
  const clone = o => JSON.parse(JSON.stringify(o));
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return clone(defaults);
      const saved = JSON.parse(raw);
      const merged = { ...clone(defaults), ...saved };
      merged.categoryThemes = { ...clone(defaults.categoryThemes), ...(saved.categoryThemes || {}) };
      merged.products = (saved.products || []).map(p => ({ category: "single-panel", theme: "Uncategorised", ...p }));
      merged.sizes = Array.isArray(saved.sizes) ? saved.sizes : clone(defaults.sizes);
      // Old format used "extra" (added to the product price). Now every size has a full "price".
      merged.sizes = merged.sizes.map(s => (Number(s.price) > 0 || !(Number(s.extra) > 0)) ? { label: s.label, price: Number(s.price) || 0 } : { label: s.label, price: Number(s.extra) });
      merged.discount = { ...clone(defaults.discount), ...(saved.discount || {}) };
      merged.deal = { ...clone(defaults.deal), ...(saved.deal || {}) };
      merged.offer = { ...clone(defaults.offer), ...(saved.offer || {}) };
      merged.newCollection = { ...clone(defaults.newCollection), ...(saved.newCollection || {}) };
      if (!Array.isArray(merged.newCollection.items)) merged.newCollection.items = [];
      // config.js is shared by every visitor, so it wins; the admin-saved value is only a fallback
      merged.sheetUrl = CFG_SHEET || String(saved.sheetUrl || "").trim();
      return merged;
    } catch (e) { return clone(defaults); }
  }
  function save(data) { localStorage.setItem(KEY, JSON.stringify(data)); }
  // Scrolling announcement bar (right to left)
  function announce(text) {
    const el = document.getElementById("announcement");
    if (!el) return;
    const cfg = load();
    const t = String(text || "").trim();
    if (!t || cfg.announcementEnabled === false) { el.hidden = true; return; }
    el.hidden = false; el.textContent = "";
    const track = document.createElement("div"); track.className = "announce-track";
    const a = document.createElement("div"); a.className = "announce-group";
    track.append(a); el.append(track);
    for (let i = 0; i < 40; i++) {
      const s = document.createElement("span"); s.textContent = t; a.append(s);
      if (i >= 1 && a.offsetWidth >= window.innerWidth) break;
    }
    const b = a.cloneNode(true); b.setAttribute("aria-hidden", "true"); track.append(b);
    const pps = { slow: 35, normal: 60, fast: 100 }[cfg.announcementSpeed] || 60;
    const speed = () => { track.style.animationDuration = Math.max(6, a.offsetWidth / pps) + "s"; };
    speed(); window.addEventListener("load", speed);
  }
  function reset() { localStorage.removeItem(KEY); }
  // Deal price helpers (shared by storefront, cart and admin preview)
  function dealPrice(original, type, value) {
    const orig = Number(original) || 0, v = Math.max(0, Number(value) || 0);
    const p = type === "fixed" ? orig - v : Math.round(orig * (1 - Math.min(99, v) / 100));
    return Math.max(0, Math.round(p));
  }
  // Returns the live deal (or null if switched off / expired / product missing)
  function dealInfo(d, now = Date.now()) {
    d = d || load();
    const x = d.deal;
    if (!x || !x.enabled) return null;
    const product = (d.products || []).find(p => p.id === x.productId);
    if (!product) return null;
    const endsAt = Date.parse(x.endsAt);
    if (!endsAt || endsAt <= now) return null;
    const original = Number(product.price) || 0;
    const price = dealPrice(original, x.type, x.value);
    if (!(price < original)) return null;
    return { product, original, price, saving: original - price, percent: Math.round((original - price) / original * 100), endsAt, label: x.label, headline: x.headline };
  }
  return { load, save, reset, announce, dealPrice, dealInfo, defaults: () => clone(defaults) };
})();
