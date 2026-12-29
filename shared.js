// ===== الإعدادات المشتركة بين الصفحة العامة وصفحة التعديل =====
var PLATFORMS = [
  {k:"facebook", t:"فيسبوك", c:"#1877f2", g:"f", ph:"https://facebook.com/yourpage"},
  {k:"instagram", t:"انستجرام", c:"#d62976", g:"IG", fa:"fa-instagram", bg:"linear-gradient(45deg,#f09433,#e6683c 25%,#dc2743 50%,#cc2366 75%,#bc1888)", ph:"https://instagram.com/yourname"},
  {k:"whatsapp", t:"واتساب", c:"#25d366", g:"W", fa:"fa-whatsapp", ph:"رقم مع كود الدولة مثل 201012345678"},
  {k:"tiktok", t:"تيك توك", c:"#111111", g:"♪", ph:"https://tiktok.com/@yourname"},
  {k:"youtube", t:"يوتيوب", c:"#ff0000", g:"▶", ph:"https://youtube.com/@yourchannel"},
  {k:"snapchat", t:"سناب شات", c:"#f5c400", g:"S", ph:"https://snapchat.com/add/yourname"},
  {k:"x", t:"إكس (تويتر)", c:"#000000", g:"X", ph:"https://x.com/yourname"},
  {k:"linkedin", t:"لينكدإن", c:"#0a66c2", g:"in", ph:"https://linkedin.com/in/yourname"},
  {k:"telegram", t:"تيليجرام", c:"#229ed9", g:"✈", ph:"https://t.me/yourname"},
  {k:"website", t:"الموقع الإلكتروني", c:"#4f46e5", g:"🌐", ph:"https://yoursite.com"},
  {k:"email", t:"البريد الإلكتروني", c:"#ef4444", g:"@", ph:"name@example.com"}
];
var PAY = [
  {k:"instapay", t:"إنستاباي", c:"#6b2fa0", g:"IP", ph:"الصق لينك الدفع من إنستاباي عشان يفتح علطول"},
  {k:"vodafone", t:"فودافون كاش", c:"#e60000", g:"V", ph:"رقم المحفظة أو لينك"},
  {k:"orange", t:"أورنج كاش", c:"#ff7900", g:"O", ph:"رقم المحفظة"},
  {k:"etisalat", t:"اتصالات كاش", c:"#00a651", g:"e&", ph:"رقم المحفظة"}
];

function webUrl(v){
  v = (v || "").trim(); if(!v) return "";
  if(!/^https?:\/\//i.test(v)) v = "https://" + v;
  return /^https?:\/\/[^\s]+\.[^\s]+/i.test(v) ? v : "";
}
function toHref(k, v){
  v = (v || "").trim(); if(!v) return "";
  if(k === "whatsapp") return "https://wa.me/" + v.replace(/\D/g, "");
  if(k === "email") return /^[^\s@]+@[^\s@]+$/.test(v) ? "mailto:" + v : "";
  return webUrl(v);
}
function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
function badge(o){
  var ic = el("span", "ic", o.fa ? null : o.g); ic.style.background = o.bg || o.c;
  if(o.fa){ var i = el("i", "fa-brands " + o.fa); i.setAttribute("aria-hidden", "true"); ic.appendChild(i); }
  return ic;
}
// كود التحويل لكل محفظة (بيتفتح في لوحة الاتصال)
function walletCode(k, num){
  if(k === "vodafone") return "*9*7*" + num + "*";   // الزائر يكمّل المبلغ وبعدين #
  if(k === "orange") return "#115#";
  if(k === "etisalat") return "*777*1#";
  return "";
}
function toast(t){
  var old = document.querySelector(".toast"); if(old) old.remove();
  var n = el("div", "toast", t); n.setAttribute("role", "status"); document.body.appendChild(n);
  setTimeout(function(){ n.remove(); }, 6000);
}
// مربع طريقة الدفع: لينك يتفتح علطول، أو رقم يتنسخ ويفتح كود التحويل
function payTile(p, v){
  var url = /^https?:\/\//i.test(v) || /^(www\.)?ipn\.eg\//i.test(v) ? webUrl(v) : "";
  var c = el(url ? "a" : "button", "tile");
  c.appendChild(badge(p)); c.appendChild(el("span", "", p.t));
  if(url){ c.href = url; c.target = "_blank"; c.rel = "noopener"; c.appendChild(el("small", "", "ادفع ↗")); return c; }
  c.type = "button";
  var val = el("small", "", v); val.style.direction = "ltr"; c.appendChild(val);
  c.onclick = function(){
    var digits = v.replace(/[\s\-()]/g, ""), isNum = /^\+?\d{8,15}$/.test(digits);
    var num = digits.replace(/^(\+|00)?20(?=1\d{9}$)/, "0");
    var code = isNum ? walletCode(p.k, num) : "";
    copyText(isNum ? num : v, el("span"));
    if(!code){ toast("اتنسخ ✓ " + v + " — افتح تطبيق " + p.t + " والصقه."); return; }
    var ios = /iPhone|iPad|iPod/i.test(navigator.userAgent);   // آيفون مابيفتحش أكواد الاتصال من المواقع
    toast("الرقم اتنسخ ✓ " + (ios ? "افتح الاتصال واكتب " : "كمّل من لوحة الاتصال: ") + code + (p.k === "vodafone" ? " وبعده المبلغ ثم #" : ""));
    if(!ios) location.href = "tel:" + code.replace(/#/g, "%23");
  };
  return c;
}
function copyText(t, btn){
  var done = function(){ var o = btn.textContent; btn.textContent = "تم النسخ ✓"; setTimeout(function(){ btn.textContent = o; }, 1500); };
  var fb = function(){ var ta = el("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try{ document.execCommand("copy"); done(); }catch(e){} ta.remove(); };
  try{ navigator.clipboard.writeText(t).then(done, fb); }catch(e){ fb(); }
}
function normalize(s){
  s = s || {};
  s.links = s.links || {}; s.pay = s.pay || {}; s.phones = s.phones || []; s.addresses = s.addresses || []; s.services = s.services || [];
  s.name = s.name || ""; s.bio = s.bio || ""; s.logo = s.logo || "";
  return s;
}

// رسم الصفحة العامة داخل العنصر root
function renderView(root, state, logoSrc){
  state = normalize(state);
  root.textContent = "";
  function sec(title, cls){ var d = el("section", "sec"); d.appendChild(el("h2", "", title)); var w = el("div", cls || "grid"); d.appendChild(w); root.appendChild(d); return w; }
  var src = logoSrc || state.logo;
  applyTheme(src);
  if(src){ var img = el("img", "logo"); img.src = src; img.alt = ""; root.appendChild(img); }
  root.appendChild(el("h1", "", state.name));
  if(state.bio) root.appendChild(el("p", "bio", state.bio));

  var phones = state.phones.filter(function(p){ return p && p.trim(); });
  if(phones.length){
    var w = sec("📞 أرقام التليفون");
    phones.forEach(function(p){
      var a = el("a", "tile"); a.href = "tel:" + p.replace(/[^\d+]/g, "");
      a.appendChild(badge({g:"☎", c:"var(--k1)"})); var t = el("small", "", p); t.style.direction = "ltr"; a.appendChild(t); w.appendChild(a);
    });
  }
  var addrs = state.addresses.filter(function(x){ return x && x.t && x.t.trim(); });
  if(addrs.length){
    var w2 = sec("📍 العناوين", "links");
    addrs.forEach(function(x){
      var map = webUrl(x.m), c = el(map ? "a" : "div", "card");
      if(map){ c.href = map; c.target = "_blank"; c.rel = "noopener"; }
      c.appendChild(badge({g:"📍", c:"var(--k2)"}));
      var box = el("span", "grow"); box.appendChild(el("span", "", x.t));
      if(map) box.appendChild(el("small", "", "افتح على الخريطة ↗"));
      c.appendChild(box); w2.appendChild(c);
    });
  }
  var pays = PAY.filter(function(p){ return (state.pay[p.k] || "").trim(); });
  if(pays.length){
    var w3 = sec("💳 طرق الدفع");
    pays.forEach(function(p){ w3.appendChild(payTile(p, state.pay[p.k].trim())); });
  }
  var socials = PLATFORMS.filter(function(p){ return toHref(p.k, state.links[p.k]); });
  if(socials.length){
    var w4 = sec("🔗 تواصل معايا");
    socials.forEach(function(p){
      var a = el("a", "tile"); a.href = toHref(p.k, state.links[p.k]); a.target = "_blank"; a.rel = "noopener";
      a.appendChild(badge(p)); a.appendChild(el("span", "", p.t)); w4.appendChild(a);
    });
  }
  // خدمات العيادة: السيكشن الفاضي مابيظهرش
  var services = state.services.map(function(s){
    return {t: ((s && s.t) || "").trim(), items: ((s && s.items) || "").split("\n").map(function(v){ return v.trim(); }).filter(Boolean)};
  }).filter(function(s){ return s.t || s.items.length; });
  if(services.length){
    var wrap = el("div", "services"); wrap.appendChild(el("h2", "services-title", "خدمات العيادة"));
    services.forEach(function(s){
      var box = el("section", "svc");
      if(s.t) box.appendChild(el("h3", "", s.t));
      if(s.items.length){
        var ul = el("ul"); s.items.forEach(function(v){ ul.appendChild(el("li", "", v)); }); box.appendChild(ul);
      }
      wrap.appendChild(box);
    });
    root.appendChild(wrap);
  }
}

// ===== ألوان الصفحة من اللوجو =====
function rgbToHsl(r, g, b){
  r /= 255; g /= 255; b /= 255;
  var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min, h = 0, s = 0;
  if(d){
    s = d / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hex(c){ return "#" + c.map(function(v){ return ("0" + Math.round(v).toString(16)).slice(-2); }).join(""); }
// بيغمّق اللون لحد ما الكلام الأبيض يبقى واضح عليه
function readable(c){
  function lum(x){
    var a = x.map(function(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
  }
  while(1.05 / (lum(c) + 0.05) < 4.5) c = c.map(function(v){ return v * 0.92; });
  return c;
}
// بيطلّع لحد 3 ألوان من بيكسلات اللوجو
function pickColors(data){
  var buckets = {}, dark = [0,0,0,0], total = 0;
  for(var i = 0; i < data.length; i += 4){
    if(data[i+3] < 200) continue;
    var r = data[i], g = data[i+1], b = data[i+2], hsl = rgbToHsl(r, g, b);
    if(hsl[2] > 0.92) continue;                       // أبيض
    total++;
    var chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if(chroma < 40 || hsl[2] < 0.1){ dark[0] += r; dark[1] += g; dark[2] += b; dark[3]++; continue; }  // رمادي أو أسود
    var key = Math.floor(hsl[0] / 15);
    var k = buckets[key] || (buckets[key] = [0,0,0,0]);
    k[0] += r; k[1] += g; k[2] += b; k[3]++;
  }
  function avg(k){ return [k[0]/k[3], k[1]/k[3], k[2]/k[3]]; }
  var out = [], hues = [];
  Object.keys(buckets).map(function(k){ return buckets[k]; }).sort(function(a, b){ return b[3] - a[3]; }).forEach(function(k){
    if(out.length >= 3 || k[3] < total * 0.03) return;
    var c = avg(k), h = rgbToHsl(c[0], c[1], c[2])[0];
    if(hues.some(function(x){ var d = Math.abs(x - h); return Math.min(d, 360 - d) < 30; })) return;
    out.push(c); hues.push(h);
  });
  // لو اللوجو فيه أسود/رمادي، يتحسب لون تاني
  if(out.length && out.length < 3 && dark[3] > total * 0.15) out.push(avg(dark));
  if(!out.length && dark[3]) out.push(avg(dark));
  return out;
}
function setTheme(colors){
  var c = colors.slice();
  // لوجو بلون واحد: نكمّل بدرجة أغمق ودرجة أفتح من نفس اللون
  var base = c[0];
  if(c.length < 2) c.push(base.map(function(v){ return v * 0.6; }));
  if(c.length < 3) c.push(base.map(function(v){ return v + (255 - v) * 0.35; }));
  c.forEach(function(x, i){
    document.body.style.setProperty("--c" + (i + 1), hex(x));
    document.body.style.setProperty("--k" + (i + 1), hex(readable(x)));
  });
}
function applyTheme(src){
  document.body.classList.add("themed");
  setTheme([[79,70,229], [14,165,233], [16,185,129]]);   // ألوان افتراضية لو مفيش لوجو
  if(!src) return;
  var im = new Image();
  im.onload = function(){
    try{
      var cv = document.createElement("canvas"); cv.width = cv.height = 80;
      var ctx = cv.getContext("2d"); ctx.drawImage(im, 0, 0, 80, 80);
      var colors = pickColors(ctx.getImageData(0, 0, 80, 80).data);
      if(colors.length) setTheme(colors);
    }catch(e){}
  };
  im.src = src;
}


// ===== أدوات إضافية =====
function removeBg(canvas, tol){
  var w = canvas.width, h = canvas.height, ctx = canvas.getContext("2d");
  var img = ctx.getImageData(0, 0, w, h), d = img.data;
  function px(x, y){ return (y * w + x) * 4; }
  var cs = [[0,0],[w-1,0],[0,h-1],[w-1,h-1]], bg = [0,0,0];
  cs.forEach(function(c){ var i = px(c[0], c[1]); bg[0] += d[i]; bg[1] += d[i+1]; bg[2] += d[i+2]; });
  bg = bg.map(function(v){ return v / 4; });
  var dist = new Uint8Array(w * h);
  for(var i = 0; i < w * h; i++){
    var j = i * 4;
    dist[i] = Math.max(Math.abs(d[j]-bg[0]), Math.abs(d[j+1]-bg[1]), Math.abs(d[j+2]-bg[2]));
  }
  var mask = new Uint8Array(w * h), stack = [];
  function push(x, y){ var k = y * w + x; if(!mask[k] && dist[k] <= tol){ mask[k] = 1; stack.push(k); } }
  for(var x = 0; x < w; x++){ push(x, 0); push(x, h-1); }
  for(var y = 0; y < h; y++){ push(0, y); push(w-1, y); }
  while(stack.length){
    var k = stack.pop(), x0 = k % w, y0 = (k / w) | 0;
    if(x0 > 0) push(x0-1, y0); if(x0 < w-1) push(x0+1, y0);
    if(y0 > 0) push(x0, y0-1); if(y0 < h-1) push(x0, y0+1);
  }
  for(var k2 = 0; k2 < w * h; k2++){
    var a = k2 * 4 + 3;
    if(mask[k2]){ d[a] = 0; continue; }
    var x1 = k2 % w, y1 = (k2 / w) | 0;
    var near = (x1 > 0 && mask[k2-1]) || (x1 < w-1 && mask[k2+1]) || (y1 > 0 && mask[k2-w]) || (y1 < h-1 && mask[k2+w]);
    if(near) d[a] = Math.min(255, Math.round(dist[k2] / (tol * 2) * 255));
  }
  ctx.putImageData(img, 0, 0);
}

// بيحوّل اللوجو لصورة صغيرة (WebP أو PNG) تدخل في حدود قاعدة البيانات
function encodeLogo(canvas, maxLen){
  var sizes = [320, 256, 192, 128], url = "";
  for(var i = 0; i < sizes.length; i++){
    var s = Math.min(sizes[i], canvas.width), c = document.createElement("canvas"); c.width = c.height = s;
    c.getContext("2d").drawImage(canvas, 0, 0, s, s);
    url = c.toDataURL("image/webp", 0.92);
    if(url.indexOf("data:image/webp") !== 0) url = c.toDataURL("image/png");
    if(url.length <= maxLen) return url;
  }
  return url;
}

function pageUrl(slug){
  var base = location.href.split("#")[0].split("?")[0].replace(/[^\/]*$/, "");
  return base + "?u=" + encodeURIComponent(slug);
}

// بيرسم الـ QR (تصحيح أخطاء H) واللوجو في النص
function drawQR(holder, url, logoSrc){
  holder.textContent = "";
  var tmp = document.createElement("div");
  try{ new QRCode(tmp, {text: url, width: 800, height: 800, correctLevel: QRCode.CorrectLevel.H}); }catch(e){ return; }
  var qc = tmp.querySelector("canvas"); if(!qc) return;
  var M = 100, S = 800, out = document.createElement("canvas"); out.width = out.height = S + 2*M;
  var ctx = out.getContext("2d");
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(qc, M, M, S, S);
  out.style.cssText = "width:240px;max-width:100%;height:auto;display:block";
  holder.appendChild(out);
  if(!logoSrc) return;
  var im = new Image();
  im.onload = function(){
    var d = S * 0.22, cx = out.width / 2, cy = out.height / 2;
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(cx, cy, d/2 + 14, 0, Math.PI*2); ctx.fill();
    var m = Math.min(im.width, im.height);
    ctx.drawImage(im, (im.width-m)/2, (im.height-m)/2, m, m, cx - d/2, cy - d/2, d, d);
  };
  im.src = logoSrc;
}
function downloadQR(holder, filename){
  var cv = holder.querySelector("canvas"); if(!cv) return;
  var a = document.createElement("a"); a.href = cv.toDataURL("image/png"); a.download = filename; a.click();
}

// كتابة الرابط على كارت/ستيكر NFC (Chrome على أندرويد فقط)
function writeNfc(url, msgNode){
  var say = function(t, cls){ msgNode.className = "hint " + (cls || ""); msgNode.textContent = t; };
  if(!("NDEFReader" in window)){
    say("المتصفح ده مابيدعمش كتابة NFC. افتح الصفحة من Chrome على موبايل أندرويد، أو استخدم تطبيق NFC Tools (آيفون/أندرويد) واكتب الرابط كـ URL.", "err"); return;
  }
  try{
    var ndef = new NDEFReader();
    say("قرّب الكارت من ضهر الموبايل وسيبه لحد ما يخلص...");
    ndef.write({records: [{recordType: "url", data: url}]}).then(function(){
      say("اتكتب على الكارت ✓ جرّب تقرّبه من موبايل تاني.", "ok");
    }).catch(function(e){
      say(e && e.name === "NotAllowedError" ? "اتمنع الإذن. اسمح بالـ NFC للمتصفح وجرّب تاني." : "ماتكتبش: " + (e && e.message || e), "err");
    });
  }catch(e){ say("ماتكتبش: " + e.message, "err"); }
}

var AUTH_ERR = {
  "auth/invalid-credential": "الإيميل أو الباسورد غلط.",
  "auth/wrong-password": "الإيميل أو الباسورد غلط.",
  "auth/user-not-found": "الإيميل أو الباسورد غلط.",
  "auth/invalid-email": "الإيميل مكتوب غلط.",
  "auth/email-already-in-use": "الإيميل ده مسجّل قبل كده. جرّب تسجيل الدخول.",
  "auth/weak-password": "الباسورد ضعيف (6 حروف على الأقل).",
  "auth/too-many-requests": "محاولات كتير. استنى شوية وجرّب تاني.",
  "auth/network-request-failed": "مشكلة في الإنترنت.",
  "permission-denied": "مش مسموحلك بالعملية دي."
};
function errMsg(e){ return AUTH_ERR[e && (e.code || "")] || AUTH_ERR[e && (e.code || "").replace("firestore/", "")] || ("حصلت مشكلة: " + (e && e.message || e)); }
