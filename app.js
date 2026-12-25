import { auth, db, configReady, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendPasswordResetEmail, doc, getDoc, updateDoc, collection, query, where, getDocs, writeBatch, serverTimestamp } from "./firebase.js";

const root = document.getElementById("root");
const params = new URLSearchParams(location.search);
let busySignup = false, slug = null, draft = null, rawCanvas = null, rmBg = true, rmTol = 40;
const LOGO_MAX = 140000;

function pick(d){ return {name:d.name||"", bio:d.bio||"", logo:d.logo||"", links:Object.assign({}, d.links), pay:Object.assign({}, d.pay),
  phones:(d.phones||[]).slice(), addresses:(d.addresses||[]).map(a => ({t:a.t||"", m:a.m||""})),
  services:(d.services||[]).map(s => ({t:s.t||"", items:s.items||""}))}; }

if(!configReady){
  root.textContent = "";
  const b = el("div", "edit"); b.appendChild(el("h3", "", "⚙️ الإعداد ناقص"));
  b.appendChild(el("p", "hint", "افتح ملف firebase-config.js وحط إعدادات مشروع Firebase بتاعك (الخطوات في README)."));
  root.appendChild(b);
} else {
  onAuthStateChanged(auth, user => {
    if(busySignup) return;
    if(!user){ renderAuth(); return; }
    loadPage(user);
  });
}

// ---------- الدخول والتسجيل ----------
function renderAuth(mode, note){
  root.textContent = "";
  mode = mode || (params.get("invite") ? "signup" : "login");
  const box = el("div", "edit");
  const tabs = el("div", "tabs");
  [["login","دخول"],["signup","تسجيل بدعوة"]].forEach(([m, t]) => {
    const b = el("button", m === mode ? "on" : "", t); b.onclick = () => renderAuth(m); tabs.appendChild(b);
  });
  box.appendChild(tabs);
  const f = {};
  function inp(key, label, type, val){ box.appendChild(el("label", "", label)); const i = el("input"); i.type = type; i.value = val || ""; f[key] = i; box.appendChild(i); }
  if(mode === "signup"){
    box.appendChild(el("p", "hint", "التسجيل بدعوة بس. اكتب كود الدعوة اللي وصلك."));
    inp("invite", "كود الدعوة", "text", params.get("invite") || "");
  }
  inp("email", "الإيميل", "email");
  inp("pass", "الباسورد", "password");
  const msg = el("p", "hint", note || "");
  const go = el("button", "pri", mode === "signup" ? "إنشاء الحساب" : "دخول"); go.style.marginTop = "14px";
  const say = (t, c) => { msg.className = "hint " + (c || ""); msg.textContent = t; };
  go.onclick = async () => {
    const email = f.email.value.trim(), pass = f.pass.value;
    if(!email || !pass){ say("اكتب الإيميل والباسورد.", "err"); return; }
    go.disabled = true; say("لحظة...");
    let created = null;
    try{
      if(mode === "login"){
        await signInWithEmailAndPassword(auth, email, pass);
      } else {
        const code = f.invite.value.trim();
        if(!code){ say("اكتب كود الدعوة.", "err"); go.disabled = false; return; }
        const inv = await getDoc(doc(db, "invites", code)).catch(() => null);
        if(!inv || !inv.exists() || inv.data().used){ say("كود الدعوة غلط أو اتستخدم قبل كده.", "err"); go.disabled = false; return; }
        busySignup = true;
        const cred = await createUserWithEmailAndPassword(auth, email, pass);
        created = cred.user;
        const iv = inv.data(), batch = writeBatch(db);
        batch.set(doc(db, "pages", iv.slug), {owner: cred.user.uid, inviteCode: code, active: true, name: iv.label || "", bio: "", logo: "",
          links: {}, pay: {}, phones: [], addresses: [], services: [], createdAt: serverTimestamp(), updatedAt: serverTimestamp()});
        batch.update(doc(db, "invites", code), {used: true, usedBy: cred.user.uid});
        await batch.commit();
        busySignup = false;
        await loadPage(cred.user);
      }
    }catch(e){
      busySignup = false; go.disabled = false; say(errMsg(e), "err");
      if(created){ created.delete().catch(() => signOut(auth)); }
    }
  };
  box.appendChild(go);
  if(mode === "login"){
    const fp = el("button", "mini", "نسيت الباسورد؟"); fp.style.marginTop = "10px";
    fp.onclick = async () => {
      const email = f.email.value.trim(); if(!email){ say("اكتب الإيميل الأول.", "err"); return; }
      try{ await sendPasswordResetEmail(auth, email); say("بعتنالك رسالة لتغيير الباسورد على الإيميل.", "ok"); }catch(e){ say(errMsg(e), "err"); }
    };
    box.appendChild(fp);
  }
  box.appendChild(msg); root.appendChild(box);
}

function renderNoPage(){
  root.textContent = "";
  const b = el("div", "edit"); b.appendChild(el("h3", "", "حسابك مش مربوط بصفحة"));
  b.appendChild(el("p", "hint", "الصفحات بتتعمل بدعوة بس. اطلب كود دعوة، وسجّل بيه بحساب جديد."));
  const o = el("button", "", "خروج"); o.onclick = () => signOut(auth); b.appendChild(o); root.appendChild(b);
}

async function loadPage(user){
  root.textContent = "جاري التحميل...";
  try{
    const snap = await getDocs(query(collection(db, "pages"), where("owner", "==", user.uid)));
    if(snap.empty){ renderNoPage(); return; }
    slug = snap.docs[0].id; draft = pick(normalize(snap.docs[0].data())); rawCanvas = null;
    renderDash();
  }catch(e){ root.textContent = errMsg(e); }
}

// ---------- لوحة المستخدم ----------
function renderDash(){
  root.textContent = "";
  const top = el("div", "top"); top.appendChild(el("h2", "", "لوحة التحكم"));
  const out = el("button", "mini", "خروج"); out.onclick = () => signOut(auth); top.appendChild(out); root.appendChild(top);

  const url = pageUrl(slug);
  // --- الرابط و QR و NFC ---
  const sh = el("div", "edit share");
  sh.appendChild(el("h3", "", "🔗 رابط صفحتك وكود الـ QR"));
  sh.appendChild(el("div", "linkbox", url));
  const r1 = el("div", "row");
  const cp = el("button", "", "نسخ الرابط"); cp.onclick = () => copyText(url, cp);
  const op = el("a", "mini", "فتح الصفحة"); op.href = url; op.target = "_blank"; op.style.padding = "10px 16px";
  r1.appendChild(cp); r1.appendChild(op); sh.appendChild(r1);
  const qb = el("div", "qrbox"), holder = el("div"); holder.id = "qrcode"; qb.appendChild(holder); sh.appendChild(qb);
  drawQR(holder, url, draft.logo);
  const dl = el("button", "", "⬇️ تحميل صورة الـ QR"); dl.onclick = () => downloadQR(holder, slug + "-qr.png"); sh.appendChild(dl);
  sh.appendChild(el("h3", "", "📲 كارت NFC"));
  sh.appendChild(el("p", "hint", "اشتري كارت أو ستيكر NFC (نوع NTAG213 أو NTAG215)، ودوس الزرار وقرّبه من ضهر الموبايل. أي حد يقرّب موبايله من الكارت تفتح له صفحتك."));
  const nm = el("p", "hint", "");
  const nb = el("button", "pri", "اكتب الرابط على كارت NFC"); nb.onclick = () => writeNfc(url, nm);
  sh.appendChild(nb); sh.appendChild(nm); root.appendChild(sh);

  // --- المحرر ---
  const box = el("div", "edit");
  box.appendChild(el("label", "", "اللوجو"));
  const prev = el("img", "logo"); if(draft.logo){ prev.src = draft.logo; box.appendChild(prev); }
  const file = el("input"); file.type = "file"; file.accept = "image/*";
  function applyLogo(){
    if(!rawCanvas) return;
    const c = document.createElement("canvas"); c.width = rawCanvas.width; c.height = rawCanvas.height;
    c.getContext("2d").drawImage(rawCanvas, 0, 0);
    if(rmBg) removeBg(c, rmTol);
    draft.logo = encodeLogo(c, LOGO_MAX); prev.src = draft.logo;
    if(!prev.parentNode) box.insertBefore(prev, file);
    drawQR(holder, url, draft.logo);
  }
  file.onchange = () => {
    const f = file.files[0]; if(!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const s = 400, c = document.createElement("canvas"); c.width = c.height = s;
        const m = Math.min(im.width, im.height);
        c.getContext("2d").drawImage(im, (im.width-m)/2, (im.height-m)/2, m, m, 0, 0, s, s);
        rawCanvas = c; applyLogo();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  };
  box.appendChild(file);
  const opt = el("div"); opt.style.cssText = "margin-top:10px;font-size:14px";
  const cb = el("input"); cb.type = "checkbox"; cb.checked = rmBg; cb.onchange = () => { rmBg = cb.checked; applyLogo(); };
  const cbl = el("span", "", " عزل اللوجو عن الخلفية"); cbl.style.cursor = "pointer"; cbl.onclick = () => cb.click();
  opt.appendChild(cb); opt.appendChild(cbl);
  const tl = el("div"); tl.style.marginTop = "6px"; tl.appendChild(el("span", "", "قوة العزل: "));
  const rg = el("input"); rg.type = "range"; rg.min = "5"; rg.max = "120"; rg.value = rmTol; rg.style.verticalAlign = "middle";
  rg.oninput = () => { rmTol = +rg.value; applyLogo(); };
  tl.appendChild(rg); opt.appendChild(tl);
  if(draft.logo){ const rm = el("button", "mini", "حذف اللوجو"); rm.onclick = () => { draft.logo = ""; rawCanvas = null; renderDash(); }; opt.appendChild(rm); }
  box.appendChild(opt);

  function field(parent, label, get, set, rtl, ph){
    if(label) parent.appendChild(el("label", "", label));
    const i = el("input"); i.type = "text"; i.value = get() || ""; i.placeholder = ph || "";
    if(rtl) i.className = "rtl"; i.oninput = () => set(i.value); parent.appendChild(i); return i;
  }
  const head = t => box.appendChild(el("h3", "", t));
  head("البيانات الأساسية");
  field(box, "الاسم", () => draft.name, v => draft.name = v, true);
  field(box, "نبذة (اختياري)", () => draft.bio, v => draft.bio = v, true);

  head("أرقام التليفون");
  draft.phones.forEach((p, idx) => {
    const r = el("div", "rowline");
    field(r, "", () => draft.phones[idx], v => draft.phones[idx] = v, false, "01012345678");
    const d = el("button", "mini", "حذف"); d.onclick = () => { draft.phones.splice(idx, 1); renderDash(); }; r.appendChild(d); box.appendChild(r);
  });
  const ap = el("button", "", "+ إضافة رقم"); ap.onclick = () => { draft.phones.push(""); renderDash(); }; box.appendChild(ap);

  head("العناوين");
  draft.addresses.forEach((x, idx) => {
    const g = el("div", "grp");
    field(g, "العنوان", () => draft.addresses[idx].t, v => draft.addresses[idx].t = v, true, "مثال: 12 شارع التحرير، الدقي، القاهرة");
    field(g, "لينك الخريطة (اختياري)", () => draft.addresses[idx].m, v => draft.addresses[idx].m = v, false, "https://maps.app.goo.gl/...");
    const d = el("button", "mini", "حذف العنوان"); d.onclick = () => { draft.addresses.splice(idx, 1); renderDash(); }; g.appendChild(d); box.appendChild(g);
  });
  const aa = el("button", "", "+ إضافة عنوان"); aa.onclick = () => { draft.addresses.push({t:"", m:""}); renderDash(); }; box.appendChild(aa);

  head("طرق الدفع");
  PAY.forEach(p => field(box, p.t, () => draft.pay[p.k], v => draft.pay[p.k] = v, false, p.ph));
  head("السوشيال ميديا والمواقع");
  PLATFORMS.forEach(p => {
    const warn = el("p", "hint err", "");
    const check = v => warn.textContent = v.trim() && !toHref(p.k, v) ? "⚠️ ده مش لينك " + p.t + ". مش هيتحفظ." : "";
    const i = field(box, p.t, () => draft.links[p.k], v => { draft.links[p.k] = v; check(v); }, false, p.ph);
    box.appendChild(warn); check(i.value);
  });
  head("خدمات العيادة");
  box.appendChild(el("p", "hint", "كل سيكشن له عنوان كبير، واكتب تحته الحاجات كل واحدة في سطر."));
  draft.services.forEach((x, idx) => {
    const g = el("div", "grp");
    field(g, "عنوان السيكشن", () => draft.services[idx].t, v => draft.services[idx].t = v, true, "مثال: تجميل الأسنان");
    g.appendChild(el("label", "", "الخدمات (كل خدمة في سطر)"));
    const ta = el("textarea"); ta.rows = 4; ta.value = x.items; ta.placeholder = "تبييض الأسنان\nفينير\nابتسامة هوليود";
    ta.oninput = () => draft.services[idx].items = ta.value; g.appendChild(ta);
    const d = el("button", "mini", "حذف السيكشن"); d.onclick = () => { draft.services.splice(idx, 1); renderDash(); }; g.appendChild(d); box.appendChild(g);
  });
  const as = el("button", "", "+ إضافة سيكشن"); as.onclick = () => { draft.services.push({t:"", items:""}); renderDash(); }; box.appendChild(as);
  box.appendChild(el("p", "hint", "أي خانة فاضية مش هتظهر للزوار."));

  const msg = el("p", "hint", "");
  const save = el("button", "pri", "💾 حفظ"); save.style.marginTop = "14px";
  save.onclick = async () => {
    const t = v => (v || "").trim();
    const next = {name: t(draft.name), bio: t(draft.bio), logo: draft.logo || "", links: {}, pay: {},
      phones: draft.phones.map(t).filter(Boolean),
      addresses: draft.addresses.filter(x => t(x.t)).map(x => ({t: t(x.t), m: t(x.m)})),
      services: draft.services.map(x => ({t: t(x.t), items: x.items.split("\n").map(t).filter(Boolean).join("\n")})).filter(x => x.t || x.items),
      updatedAt: serverTimestamp()};
    PLATFORMS.forEach(p => { if(t(draft.links[p.k])) next.links[p.k] = t(draft.links[p.k]); });
    PAY.forEach(p => { if(t(draft.pay[p.k])) next.pay[p.k] = t(draft.pay[p.k]); });
    if(next.logo.length > 150000){ msg.className = "hint err"; msg.textContent = "اللوجو كبير. جرّب صورة أبسط أو زوّد قوة العزل."; return; }
    const bad = PLATFORMS.filter(p => next.links[p.k] && !toHref(p.k, next.links[p.k])).map(p => p.t);
    if(bad.length){ msg.className = "hint err"; msg.textContent = "ماتحفظش. اللينك غلط في خانة: " + bad.join("، ") + ". كل خانة لازم يتحط فيها لينك من نفس الموقع."; return; }
    save.disabled = true; msg.className = "hint"; msg.textContent = "جاري الحفظ...";
    try{
      await updateDoc(doc(db, "pages", slug), next);
      delete next.updatedAt; draft = pick(next); save.disabled = false;
      msg.className = "hint ok"; msg.textContent = "اتحفظ ✓ كود الـ QR فوق اتحدّث وجاهز للتحميل.";
      drawQR(holder, url, draft.logo);
    }catch(e){ save.disabled = false; msg.className = "hint err"; msg.textContent = errMsg(e); }
  };
  box.appendChild(save); box.appendChild(msg); root.appendChild(box);
}
