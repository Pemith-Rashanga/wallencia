const data = WStore.load();
const CART_KEY = "wallencia_cart_v1";
const getCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch { return []; } };
const saveCart = cart => localStorage.setItem(CART_KEY, JSON.stringify(cart));
const counter = document.querySelector(".cart-count");
function updateCount(){ if(counter) counter.textContent=getCart().reduce((n,x)=>n+Number(x.qty||1),0); }
const WISH_KEY="wallencia_wishlist_v1";
const getWish=()=>{try{return JSON.parse(localStorage.getItem(WISH_KEY)||"[]")}catch{return[]}};
const toggleWish=id=>{let w=getWish();w=w.includes(id)?w.filter(x=>x!==id):[...w,id];localStorage.setItem(WISH_KEY,JSON.stringify(w));return w.includes(id)};
const qtyOf=card=>Math.max(1,Number(card.querySelector(".qty-input").value)||1);
const named=(p,s)=>s.label?`${p.name} (${s.label})`:p.name;
function addCart(p,card){const qty=qtyOf(card);WSizePicker.open(p,data.sizes,s=>{const price=s.price,cid=s.label?`${p.id}::${s.label}`:p.id,c=getCart(),x=c.find(i=>i.id===cid);
  if(x)x.qty=Number(x.qty||1)+qty;else c.push({id:cid,name:named(p,s),price,image:p.image,qty});
  saveCart(c);updateCount();if(window.WFx)WFx.added(card&&card.querySelector("[data-add]"));});}
function orderNow(p,card){const qty=qtyOf(card);WSizePicker.open(p,data.sizes,s=>{const price=s.price,cid=s.label?`${p.id}::${s.label}`:p.id,c=getCart(),x=c.find(i=>i.id===cid);
  if(x)x.qty=Number(x.qty||1)+qty;else c.push({id:cid,name:named(p,s),price,image:p.image,qty});
  saveCart(c);location.href="cart.html#checkout";},"ORDER NOW");}
updateCount();
const params = new URLSearchParams(location.search);
const category = params.get("category") || "single-panel";
const labels = {"single-panel":"Single Panel Art","three-panel":"3 Panel Art","four-panel":"4 Panel Art","five-panel":"5 Panel Art"};
const title = labels[category] || "Wall Art Collection";
document.title = `${title} | Wallencia`;
document.querySelector("#collection-title").textContent = title;
WStore.announce(data.announcement || "");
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
 document.querySelector("#collection-products").innerHTML=found.length?found.map(p=>{const old=Number(p.oldPrice)||0,pr=Number(p.price)||0,off=old>pr?Math.round((old-pr)/old*100):0,wished=getWish().includes(p.id);
  return `<article class="product-card" data-id="${esc(p.id)}"><div class="product-image">${p.tag?`<span class="product-tag">${esc(p.tag)}</span>`:""}${off?`<span class="discount-badge">-${off}%</span>`:""}<button class="wish-btn${wished?" on":""}" data-wish="${esc(p.id)}" aria-label="Add to wishlist" aria-pressed="${wished}">${wished?"♥":"♡"}</button><img src="${esc(safe(p.image))}" alt="${esc(p.name)}" loading="lazy">${p.theme?`<span class="collection-theme">${esc(p.theme)}</span>`:""}<button class="quick-add" data-add="${esc(p.id)}"><span class="qa-label">Add to basket</span><i class="qa-ic" aria-hidden="true"></i></button></div><h3>${esc(p.name)}</h3>${p.desc?`<p class="product-desc">${esc(p.desc)}</p>`:""}<p class="price-line">Rs. ${pr.toLocaleString("en-US")}${off?` <s>Rs. ${old.toLocaleString("en-US")}</s>`:""}</p><div class="qty-row"><button type="button" class="qty-minus" aria-label="Decrease">−</button><input class="qty-input" type="number" min="1" value="1" aria-label="Quantity"><button type="button" class="qty-plus" aria-label="Increase">+</button></div><p class="delivery-note">FREE DELIVERY</p><button class="product-order" data-order="${esc(p.id)}">ORDER NOW</button></article>`}):`<div class="collection-empty"><h2>No artworks found</h2><p>Try another search or artwork category.</p></div>`;
 const root=document.querySelector("#collection-products");
 const find=el=>{const card=el.closest(".product-card");return [found.find(x=>x.id===card.dataset.id),card]};
 root.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",()=>{const[p,card]=find(b);if(p)addCart(p,card);}));
 root.querySelectorAll("[data-order]").forEach(b=>b.addEventListener("click",()=>{const[p,card]=find(b);if(p)orderNow(p,card);}));
 root.querySelectorAll("[data-wish]").forEach(b=>b.addEventListener("click",()=>{const on=toggleWish(b.dataset.wish);b.classList.toggle("on",on);b.textContent=on?"♥":"♡";b.setAttribute("aria-pressed",on);}));
 root.querySelectorAll(".qty-minus,.qty-plus").forEach(b=>b.addEventListener("click",()=>{const i=b.parentElement.querySelector(".qty-input");i.value=Math.max(1,(Number(i.value)||1)+(b.classList.contains("qty-plus")?1:-1));}));
}
search.addEventListener("input",render); filter.addEventListener("change",render); render();
