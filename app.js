const cfg = { SUPABASE_URL: "https://jwuqrjchvmlejvvypfei.supabase.co", SUPABASE_ANON_KEY: "sb_publishable_f-CKa3U4nlEOiMd43W7wRg_LbLQxuIK" };
const OWNER_WHATSAPP = "201096408804";
const configured = cfg.SUPABASE_URL?.startsWith("https://") && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith("YOUR_");
const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
let products = [], cart = [], authMode = "login", currentUser = null;
const $ = id => document.getElementById(id);
const money = n => `${Number(n || 0).toLocaleString("ar-EG")} ج.م`;
const msg = (id, text, error=false) => { $(id).textContent = text; $(id).className = `message ${error ? "error" : "success"}`; };
let toastTimer;
const toast = text => { $("toast").textContent=text; $("toast").className="show"; clearTimeout(toastTimer); toastTimer=setTimeout(()=>$("toast").className="",2500); };
const open = id => $(id).showModal();
document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => $(b.dataset.close).close()));
$("year").textContent = new Date().getFullYear();

async function loadProducts(){
  if(!db){ $("productGrid").innerHTML = '<p class="notice">اربط الموقع بمشروع Supabase أولاً من ملف config.js لعرض المنتجات الحقيقية.</p>'; return; }
  const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
  if(error){ $("productGrid").textContent="تعذر تحميل المنتجات. تأكد من تنفيذ ملف database.sql."; return; }
  products=data||[]; renderProducts();
}
function renderProducts(category="all"){
  const shown=category==="all"?products:products.filter(p=>p.category===category);
  $("productGrid").innerHTML=shown.length?shown.map(p=>`<article class="product"><div class="product-image">${p.image_url?`<img class="main-img" src="${esc(p.image_url)}" alt="${esc(p.name)}">`:'<div class="placeholder">YORO</div>'}</div><div class="product-info"><small>${esc(p.category||"YORO")}</small><h3>${esc(p.name)}</h3><p>${esc(p.description||"")}</p>${p.images?.length>1?`<div class="thumbs">${p.images.map(u=>`<img src="${esc(u)}" alt="">`).join("")}</div>`:""}${p.colors?.length?`<select class="color" aria-label="اللون">${p.colors.map(c=>`<option>${esc(c)}</option>`).join("")}</select>`:""}<div class="product-bottom"><b>${money(p.price)}</b><button class="primary add" data-id="${p.id}">أضف للسلة</button></div></div></article>`).join(""):'<p class="muted">لا توجد منتجات في هذا القسم حالياً.</p>';
  document.querySelectorAll(".add").forEach(b=>b.onclick=()=>addToCart(b.dataset.id,b.closest(".product").querySelector(".color")?.value||null));
  document.querySelectorAll(".thumbs img").forEach(t=>t.onclick=()=>t.closest(".product").querySelector(".main-img").src=t.src);
}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
document.querySelectorAll(".filter").forEach(b=>b.onclick=()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");renderProducts(b.dataset.category);});

function addToCart(id,color){
  const p=products.find(x=>String(x.id)===String(id));
  if(!p)return;
  const key=`${id}|${color||""}`;
  const item=cart.find(x=>x.key===key);
  if(item)item.quantity++;else cart.push({...p,key,color,quantity:1});
  updateCart();
  toast(`اتضاف للسلة: ${p.name}`);
}
function updateCart(){
  $("cartCount").textContent=cart.reduce((n,x)=>n+x.quantity,0);
  $("cartItems").innerHTML=cart.length?cart.map(x=>`<div class="cart-row"><span>${esc(x.name)}${x.color?" ("+esc(x.color)+")":""} × ${x.quantity}</span><b>${money(x.price*x.quantity)}</b><button class="remove" data-key="${esc(x.key)}">حذف</button></div>`).join(""):'<p class="muted">السلة فارغة.</p>';
  $("cartTotal").textContent=money(cart.reduce((n,x)=>n+x.price*x.quantity,0));
  document.querySelectorAll(".remove").forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.key!==b.dataset.key);updateCart();});
}
$("cartBtn").onclick=()=>{updateCart();open("cartDialog");};

$("accountBtn").onclick=async()=>{
  if(currentUser){
    if(await isMerchant()){await loadAdmin();open("merchantDialog");}
    else if(confirm("هل تريد تسجيل الخروج؟")){await db.auth.signOut();currentUser=null;setAccount();}
  }else open("authDialog");
};
function setAccount(){$("accountBtn").textContent=currentUser?"حسابي / خروج":"دخول / حساب جديد";}
$("toggleAuth").onclick=()=>{
  authMode=authMode==="login"?"signup":"login";
  $("authTitle").textContent=authMode==="login"?"تسجيل الدخول":"إنشاء حساب جديد";
  $("authSubmit").textContent=authMode==="login"?"دخول":"إنشاء الحساب";
  $("toggleAuth").textContent=authMode==="login"?"ليس لديك حساب؟ أنشئ حسابًا":"لديك حساب؟ سجل الدخول";
  msg("authMessage","");
};
$("authForm").onsubmit=async e=>{
  e.preventDefault();
  if(!db)return msg("authMessage","أكمل إعداد Supabase أولاً.",true);
  const email=$("authEmail").value,password=$("authPassword").value;
  const result=authMode==="signup"?await db.auth.signUp({email,password}):await db.auth.signInWithPassword({email,password});
  if(result.error)return msg("authMessage",result.error.message,true);
  currentUser=result.data.session?.user||null;
  setAccount();
  if(currentUser)toast("تم تسجيل الدخول");
  msg("authMessage",currentUser?"تم تسجيل الدخول.":"تم إنشاء الحساب. افتح بريدك لتأكيده.");
  if(currentUser)setTimeout(()=>$("authDialog").close(),900);
};

async function isMerchant(){if(!currentUser)return false;const {data}=await db.auth.getUser();return data.user?.app_metadata?.role==="merchant";}
async function loadAdmin(){await loadAdminProducts();await loadOrders();}
$("productForm").onsubmit=async e=>{
  e.preventDefault();
  if(!await isMerchant())return alert("ليس لديك صلاحية التاجر.");
  const id=$("productId").value;
  const row={name:$("productName").value,category:$("productCategory").value,price:Number($("productPrice").value),stock:Number($("productStock").value||0),colors:$("productColors").value.split(/[,،]/).map(c=>c.trim()).filter(Boolean),description:$("productDescription").value};
  const urls=[];
  for(const file of $("productImages").files){
    const path=`${crypto.randomUUID()}.${file.name.split(".").pop()}`;
    const up=await db.storage.from("products").upload(path,file);
    if(up.error)return alert(up.error.message);
    urls.push(db.storage.from("products").getPublicUrl(path).data.publicUrl);
  }
  if(urls.length){row.images=urls;row.image_url=urls[0];}
  const q=id?db.from("products").update(row).eq("id",id):db.from("products").insert(row);
  const {error}=await q;
  if(error)return alert(error.message);
  $("productForm").reset();$("productId").value="";
  await loadProducts();await loadAdminProducts();
};
$("resetProduct").onclick=()=>{$("productForm").reset();$("productId").value="";};
$("logoutBtn").onclick=async()=>{await db.auth.signOut();currentUser=null;setAccount();$("merchantDialog").close();};

async function loadAdminProducts(){
  const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
  if(error)return $("adminProducts").textContent=error.message;
  $("adminProducts").innerHTML=(data||[]).map(p=>`<div class="admin-row"><span>${esc(p.name)} — ${money(p.price)}</span><button class="ghost edit" data-id="${p.id}">تعديل</button><button class="remove del" data-id="${p.id}">حذف</button></div>`).join("")||"لا توجد منتجات.";
  document.querySelectorAll(".edit").forEach(b=>b.onclick=()=>{
    const p=data.find(x=>String(x.id)===b.dataset.id);
    $("productId").value=p.id;$("productName").value=p.name;$("productCategory").value=p.category;$("productPrice").value=p.price;$("productStock").value=p.stock;$("productImages").value="";$("productColors").value=(p.colors||[]).join("، ");$("productDescription").value=p.description||"";
  });
  document.querySelectorAll(".del").forEach(b=>b.onclick=async()=>{
    if(confirm("حذف المنتج؟")){
      const {error}=await db.from("products").delete().eq("id",b.dataset.id);
      if(error)alert(error.message);
      await loadProducts();await loadAdminProducts();
    }
  });
}
async function loadOrders(){
  const {data,error}=await db.from("orders").select("*, order_items(*)").order("created_at",{ascending:false});
  if(error)return $("adminOrders").textContent=error.message;
  $("adminOrders").innerHTML=(data||[]).map(o=>`<div class="admin-row order"><span>#${o.id} — ${esc(o.customer_name)} — ${money(o.total)} — ${esc(o.status)}</span><select data-order="${o.id}" class="status"><option ${o.status==="pending"?"selected":""}>pending</option><option ${o.status==="confirmed"?"selected":""}>confirmed</option><option ${o.status==="shipped"?"selected":""}>shipped</option><option ${o.status==="completed"?"selected":""}>completed</option><option ${o.status==="cancelled"?"selected":""}>cancelled</option></select></div>`).join("")||"لا توجد طلبات.";
  document.querySelectorAll(".status").forEach(s=>s.onchange=async()=>{const {error}=await db.from("orders").update({status:s.value}).eq("id",s.dataset.order);if(error)alert(error.message);});
}

$("checkoutForm").onsubmit=async e=>{
  e.preventDefault();
  if(!db)return msg("cartMessage","أكمل إعداد Supabase أولاً.",true);
  if(!currentUser)return msg("cartMessage","سجل الدخول أولاً لإتمام الطلب.",true);
  if(!cart.length)return msg("cartMessage","السلة فارغة.",true);
  const name=$("customerName").value, phone=$("customerPhone").value, address=$("customerAddress").value;
  const {error}=await db.rpc("place_order",{p_name:name,p_phone:phone,p_address:address,p_items:cart.map(x=>({product_id:x.id,quantity:x.quantity,color:x.color}))});
  if(error)return msg("cartMessage",error.message,true);
  const items=cart.map(x=>`- ${x.name}${x.color?" ("+x.color+")":""} × ${x.quantity}`).join("\n");
  const total=money(cart.reduce((n,x)=>n+x.price*x.quantity,0));
  const text=`طلب جديد من YORO STORE\nالاسم: ${name}\nالموبايل: ${phone}\nالعنوان: ${address}\n${items}\nالإجمالي: ${total}`;
  cart=[];updateCart();
  msg("cartMessage","تم استلام طلبك. دوس إرسال في واتساب لتأكيده.");
  location.href=`https://wa.me/${OWNER_WHATSAPP}?text=${encodeURIComponent(text)}`;
};

if(db){
  db.auth.getSession().then(({data})=>{currentUser=data.session?.user||null;setAccount();});
  db.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;setAccount();});
}
loadProducts();updateCart();

document.addEventListener("click",e=>{
  if(e.target.closest(".back"))return history.back();
  const card=e.target.closest(".product");
  if(!card||card.classList.contains("open")||e.target.closest("button,select,a,input,.thumbs"))return;
  card.classList.add("open");
  card.scrollTop=0;
  card.insertAdjacentHTML("beforeend",'<button class="back">رجوع</button>');
  history.pushState({product:true},"");
});
window.addEventListener("popstate",()=>{
  document.querySelector(".product.open")?.classList.remove("open");
  document.querySelector(".back")?.remove();
});
const grid=$("productGrid");
function addArrows(){
  grid.querySelectorAll(".product").forEach(card=>{
    const box=card.querySelector(".product-image");
    if(!card.querySelector(".thumbs")||box.querySelector(".nav-img"))return;
    box.insertAdjacentHTML("beforeend",'<button type="button" class="nav-img prev" aria-label="السابقة">›</button><button type="button" class="nav-img next" aria-label="التالية">‹</button>');
  });
}
new MutationObserver(addArrows).observe(grid,{childList:true});
addArrows();
grid.addEventListener("click",e=>{
  const btn=e.target.closest(".nav-img");
  if(!btn)return;
  const card=btn.closest(".product");
  const main=card.querySelector(".main-img");
  const list=[...card.querySelectorAll(".thumbs img")].map(t=>t.src);
  const step=btn.classList.contains("next")?1:-1;
  main.src=list[(list.indexOf(main.src)+step+list.length)%list.length];
});

