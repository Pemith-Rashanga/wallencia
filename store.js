// Shared data layer: used by the storefront (script.js) and the admin panel (admin.js).
// Data is saved in this browser's localStorage. See README for how to connect a real backend.
const WStore = (() => {
  const KEY = "wallencia_data_v1";
  const defaults = {
    announcement: "A little art makes a big difference — explore our latest collection",
    deliveryText: "FREE DELIVERY",
    discount: { enabled: false, minItems: 3, percentage: 10 },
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
      merged.discount = { ...clone(defaults.discount), ...(saved.discount || {}) };
      merged.offer = { ...clone(defaults.offer), ...(saved.offer || {}) };
      return merged;
    } catch (e) { return clone(defaults); }
  }
  function save(data) { localStorage.setItem(KEY, JSON.stringify(data)); }
  // Scrolling announcement bar (right to left)
  function announce(text) {
    const el = document.getElementById("announcement");
    if (!el) return;
    const t = String(text || "").trim();
    if (!t) { el.hidden = true; return; }
    el.hidden = false; el.textContent = "";
    const track = document.createElement("div"); track.className = "announce-track";
    const a = document.createElement("div"); a.className = "announce-group";
    track.append(a); el.append(track);
    for (let i = 0; i < 40; i++) {
      const s = document.createElement("span"); s.textContent = t; a.append(s);
      if (i >= 1 && a.offsetWidth >= window.innerWidth) break;
    }
    const b = a.cloneNode(true); b.setAttribute("aria-hidden", "true"); track.append(b);
    const speed = () => { track.style.animationDuration = Math.max(12, a.offsetWidth / 60) + "s"; };
    speed(); window.addEventListener("load", speed);
  }
  function reset() { localStorage.removeItem(KEY); }
  return { load, save, reset, announce, defaults: () => clone(defaults) };
})();
