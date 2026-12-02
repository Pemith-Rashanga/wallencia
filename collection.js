const data = WStore.load();
const CART_KEY = "wallencia_cart_v1";
const getCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { return []; } };
const saveCart = cart => localStorage.setItem(CART_KEY, JSON.stringify(cart));
const counter = document.querySelector(".cart-count");
function updateCount(){ if(counter) counter.textContent=getCart().reduce((n,x)=>n+Number(x.qty||1),0); }
function addCart(p){const c=getCart(),x=c.find(i=>i.id===p.id);if(x)x.qty=Number(x.qty||1)+1;else c.push({id:p.id,name:p.name,price:Number(p.price||0),image:p.image,qty:1});saveCart(c);updateCount();alert(`${p.name} added to cart`);}
function orderNow(p){const msg=`Hi Wallencia! I want to order:\n${p.name}\nPrice: Rs. ${Number(p.price||0).toLocaleString("en-US")}\nFree Delivery`;window.open(`https://wa.me/${String(data.whatsapp||"").replace(/\D/g,"")}?text=${encodeURIComponent(msg)}`,"_blank","noopener");}
updateCount();
const params = new URLSearchParams(location.search);
const category = params.get("category") || "single-panel";
const labels = {"single-panel":"Single Panel Art","three-panel":"3 Panel Art","four-panel":"4 Panel Art","five-panel":"5 Panel Art"};
const title = labels[category] || "Wall Art Collection";
document.title = `${title} | Wallencia`;
document.querySelector("#collection-title").textContent = title;
document.querySelector("#announcement").textContent = data.announcement || "";
const all = (data.products || []).filter(p => (p.category || "single-panel") === category);
const search = document.querySelector("#artwork-search");
const filter = document.querySelector("#theme-filter");
const themes = [...new Set([...(data.categoryThemes?.[category] || []), ...all.map(p => p.theme).filter(Boolean)])].sort((a,b)=>a.localeCompare(b));
themes.forEach(t => { const o=document.createElement("option"); o.value=t; o.textContent=t; filter.append(o); });
search.value = params.get("q") || "";
const initialTheme = params.get("theme") || "all";
if ([...filter.options].some(o => o.value === initialTheme)) filter.value = initialTheme;
const esc = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safe = u => /^(https?:|data:image\/)/i.test(u || "") ? u : "";
function render(){
 const q=search.value.trim().toLowerCase(), theme=filter.value;
 const found=all.filter(p=>(!q || `${p.name||""} ${p.theme||""} ${labels[category]||""}`.toLowerCase().includes(q)) && (theme==="all" || p.theme===theme));
 document.querySelector("#collection-count").textContent=`${found.length} artwork${found.length===1?"":"s"}`;
 document.querySelector("#collection-products").innerHTML=found.length?found.map(p=>`<article class="product-card"><div class="product-image">${p.tag?`<span class="product-tag">${esc(p.tag)}</span>`:""}<img src="${esc(safe(p.image))}" alt="${esc(p.name)}" loading="lazy">${p.theme?`<span class="collection-theme">${esc(p.theme)}</span>`:""}<button class="quick-add" data-add="${esc(p.id)}">ADD TO CART +</button></div><h3>${esc(p.name)}</h3><p>Rs. ${Number(p.price||0).toLocaleString("en-US")}</p><p class="delivery-note">FREE DELIVERY</p><button class="product-order" data-order="${esc(p.id)}">ORDER NOW</button></article>`).join(""):`<div class="collection-empty"><h2>No artworks found</h2><p>Try another search or artwork category.</p></div>`;
 document.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>{const p=found.find(x=>x.id===b.dataset.add);if(p)addCart(p);}));
 document.querySelectorAll("[data-order]").forEach(b=>b.addEventListener("click",()=>{const p=found.find(x=>x.id===b.dataset.order);if(p)orderNow(p);}));
}
search.addEventListener("input",render); filter.addEventListener("change",render); render();
