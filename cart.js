const data=WStore.load();const KEY="wallencia_cart_v1";const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return[]}};const write=c=>localStorage.setItem(KEY,JSON.stringify(c));const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));WStore.announce(data.announcement||"");
let dealEnded=false;
// Keeps deal prices honest: valid deals follow the admin's latest price, ended/changed deals go back to the normal price.
function normalizeDeals(cart){let changed=false;const live=WStore.dealInfo(data),out=[];cart.forEach(x=>{const item={...x};if(item.dealEnd){const ok=live&&live.product.id===item.productId&&live.endsAt===Number(item.dealEnd);if(ok){if(item.price!==live.price||item.originalPrice!==live.original){item.price=live.price;item.originalPrice=live.original;changed=true;}}else{const p=(data.products||[]).find(q=>q.id===item.productId);item.price=p?Number(p.price)||0:Number(item.originalPrice||item.price||0);item.id=item.productId;delete item.dealEnd;delete item.originalPrice;delete item.productId;dealEnded=true;changed=true;}}const dup=out.find(o=>o.id===item.id);if(dup){dup.qty=Number(dup.qty||1)+Number(item.qty||1);changed=true;}else out.push(item);});if(changed)write(out);return out;}
function render(){const cart=normalizeDeals(read()),root=document.querySelector("#cart-content");if(!cart.length){root.innerHTML='<div class="empty-cart"><h2>Your cart is empty</h2><p>Choose a design you love and add it here.</p><a class="dark-button" href="index.html#bestsellers">SHOP DESIGNS ↗</a></div>';return;}const qty=cart.reduce((n,x)=>n+Number(x.qty||1),0),subtotal=cart.reduce((n,x)=>n+Number(x.price||0)*Number(x.qty||1),0),rule=data.discount||{enabled:false,minItems:3,percentage:10},discountOn=!!rule.enabled&&qty>=Math.max(1,Number(rule.minItems)||1),discount=discountOn?Math.round(subtotal*Math.min(100,Math.max(0,Number(rule.percentage)||0))/100):0,total=subtotal-discount;root.innerHTML=`<div class="cart-layout"><section class="cart-items">${cart.map((x,i)=>`<article class="cart-row"><img src="${esc(x.image||"")}" alt="${esc(x.name)}"><div><h3>${esc(x.name)}${x.dealEnd?'<span class="deal-tag">DEAL</span>':""}</h3><strong>Rs. ${Number(x.price||0).toLocaleString("en-US")}</strong>${x.dealEnd?`<s class="old-price">Rs. ${Number(x.originalPrice||0).toLocaleString("en-US")}</s>`:""}<div class="qty-controls"><button data-minus="${i}" aria-label="Decrease quantity">−</button><span>${Number(x.qty||1)}</span><button data-plus="${i}" aria-label="Increase quantity">+</button><button class="remove-item" data-remove="${i}">Remove</button></div></div><strong>Rs. ${(Number(x.price||0)*Number(x.qty||1)).toLocaleString("en-US")}</strong></article>`).join("")}</section><aside class="cart-summary"><h2>Order summary</h2><div class="summary-line"><span>Items (${qty})</span><strong>Rs. ${subtotal.toLocaleString("en-US")}</strong></div><div class="summary-line free-delivery"><span>Delivery</span><strong>FREE</strong></div>${discountOn?`<div class="summary-line discount-line"><span>Bundle discount (${Number(rule.percentage)}%)</span><strong>− Rs. ${discount.toLocaleString("en-US")}</strong></div>`:rule.enabled?`<p class="cart-note">Buy ${Math.max(0,Number(rule.minItems)-qty)} more item(s) to unlock ${Number(rule.percentage)}% discount.</p>`:""}${dealEnded?'<p class="cart-note">A deal in your cart has ended, so the normal price now applies.</p>':""}<div class="summary-line summary-total"><span>Total</span><strong>Rs. ${total.toLocaleString("en-US")}</strong></div><p class="cart-note">FREE DELIVERY on every order.</p><button class="checkout" id="checkout">PLACE ORDER</button></aside></div>`;root.querySelectorAll("[data-plus]").forEach(b=>b.onclick=()=>{cart[b.dataset.plus].qty++;write(cart);render()});root.querySelectorAll("[data-minus]").forEach(b=>b.onclick=()=>{const i=+b.dataset.minus;cart[i].qty=Math.max(1,Number(cart[i].qty)-1);write(cart);render()});root.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{cart.splice(+b.dataset.remove,1);write(cart);render()});document.querySelector("#checkout").onclick=()=>openOrder(cart,{subtotal,discount,total});}render();
function openOrder(cart,t){
  const dlg=document.querySelector("#order-dialog"),form=dlg.querySelector("form"),done=dlg.querySelector(".order-done"),err=dlg.querySelector(".order-error"),btn=form.querySelector(".order-confirm");
  err.textContent="";form.hidden=false;done.hidden=true;
  const money=x=>"Rs: "+Number(x).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const n=cart.reduce((a,x)=>a+Number(x.qty||1),0);
  dlg.querySelector(".co-items").innerHTML=cart.map(x=>`<div class="co-item"><div class="co-thumb"><img src="${esc(x.image||"")}" alt=""><span class="co-qty">${Number(x.qty||1)}</span></div><div class="co-name">${esc(x.name)}</div><div class="co-price">${money(Number(x.price||0)*Number(x.qty||1))}</div></div>`).join("");
  dlg.querySelector(".co-sub-label").textContent="Subtotal · "+n+" item"+(n===1?"":"s");
  dlg.querySelector(".co-sub").textContent=money(t.subtotal);
  const dl=dlg.querySelector(".co-disc-line");dl.hidden=!t.discount;dlg.querySelector(".co-disc-val").textContent="− "+money(t.discount);
  dlg.querySelector(".od-total").textContent=money(t.total);
  const code=dlg.querySelector(".co-code"),apply=dlg.querySelector(".co-apply"),cmsg=dlg.querySelector(".co-code-msg");code.value="";cmsg.textContent="";apply.disabled=true;
  code.oninput=()=>{apply.disabled=!code.value.trim();cmsg.textContent="";};
  apply.onclick=()=>{cmsg.textContent="This discount code is not valid.";};
  dlg.showModal();
  dlg.querySelector(".order-cancel").onclick=()=>dlg.close();
  dlg.querySelector(".order-close").onclick=()=>{dlg.close();render();};
  form.onsubmit=async e=>{
    e.preventDefault();
    const f=new FormData(form),v=k=>String(f.get(k)||"").trim(),ph=/^\+?[\d\s-]{9,15}$/;
    if(!v("first")||!v("address")||!v("district")||!v("city")){err.textContent="Please fill in your first name, address, district and city.";return;}
    if(!ph.test(v("phone"))){err.textContent="Please enter a valid phone number.";return;}
    if(v("phone2")&&!ph.test(v("phone2"))){err.textContent="Please enter a valid second phone number.";return;}
    if(v("email")&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email"))){err.textContent="Please enter a valid email address.";return;}
    if(!/^https:\/\/script\.google\.com\/.+\/exec$/.test(data.sheetUrl||"")){err.textContent="Ordering is not available right now. Please contact us on WhatsApp.";return;}
    const orderId=WCancel.newOrderId(),token=WCancel.newToken();
    const payload={orderId,token,name:(v("first")+" "+v("last")).trim(),phone1:v("phone"),phone2:v("phone2")||v("phone"),address:v("address")+(v("postal")?", "+v("postal"):""),email:v("email"),district:v("district"),town:v("city"),
      items:cart.map(x=>`${x.name} x${x.qty}${x.dealEnd?" (deal price)":""} - Rs. ${(x.price*x.qty).toLocaleString("en-US")}`).join("\n"),subtotal:t.subtotal,discount:t.discount,total:t.total};
    btn.disabled=true;btn.textContent="PLACING ORDER...";err.textContent="";
    try{
      await fetch(data.sheetUrl,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload)});
      // The POST above is "blind" (browser hides the reply), so ask the sheet if the order really arrived.
      const seen=await verifyOrder(orderId,token);
      if(seen===false){err.textContent="Your order did not reach us. Please check your internet and press CONFIRM ORDER again.";btn.disabled=false;btn.textContent="CONFIRM ORDER";return;}
      saveLocalOrder({orderId,token,date:(seen&&seen.date)||"",items:payload.items,total:t.total,status:(seen&&seen.status)||"NEW",createdAt:(seen&&seen.createdAt)||0,expiresAt:(seen&&seen.expiresAt)||0});
      write([]);document.querySelectorAll(".cart-count").forEach(c=>c.textContent="0");
      form.reset();form.hidden=true;done.hidden=false;dlg.querySelector(".order-id").textContent=orderId;
      dlg.querySelector(".order-token").textContent=WCancel.prettyToken(token);
      const rem=dlg.querySelector(".policy-remaining"),exp=seen&&seen.expiresAt?seen.expiresAt:"";rem.dataset.expires=exp;rem.dataset.state="";rem.classList.remove("is-expired");
      rem.textContent=exp?WCancel.remainingLabel(exp).text:"You have 24 hours from now to cancel this order.";
      WCancel.startTicker();
    }catch(_){err.textContent="Could not place the order. Check your internet and try again.";}
    btn.disabled=false;btn.textContent="CONFIRM ORDER";
  };
}

// Remember this customer's orders in their browser so they can see / cancel them on orders.html
const ORDERS_KEY="wallencia_orders_v1";
function saveLocalOrder(o){try{const l=JSON.parse(localStorage.getItem(ORDERS_KEY)||"[]");l.unshift(o);localStorage.setItem(ORDERS_KEY,JSON.stringify(l.slice(0,50)))}catch(e){}}
// object = found in sheet (has the server time + cancel deadline), false = sheet answered "not found", null = could not check (then we trust the send)
async function verifyOrder(id,token){
  for(let i=0;i<3;i++){
    try{
      const j=await WCancel.status(data.sheetUrl,id,token);
      if(j&&j.ok&&j.found)return j;
      if(!(j&&j.ok))return null;
    }catch(e){return null;}
    await new Promise(r=>setTimeout(r,900));
  }
  return false;
}

// "ORDER NOW" buttons send customers here to open the order form straight away
if(location.hash==="#checkout"){const b=document.querySelector("#checkout");if(b)b.click();}
