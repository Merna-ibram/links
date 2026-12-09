import { auth, db, configReady, onAuthStateChanged, signInWithEmailAndPassword, signOut,
  doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, serverTimestamp } from "./firebase.js";

const root = document.getElementById("root");
const SLUG_RE = /^[a-z0-9-]{3,30}$/;

if(!configReady){
  root.textContent = ""; const b = el("div", "edit"); b.appendChild(el("h3", "", "⚙️ الإعداد ناقص"));
  b.appendChild(el("p", "hint", "افتح firebase-config.js وحط إعدادات Firebase.")); root.appendChild(b);
} else {
  onAuthStateChanged(auth, async user => {
    if(!user){ renderLogin(); return; }
    let ok = false;
    try{ ok = (await getDoc(doc(db, "admins", user.uid))).exists(); }catch(e){}
    if(!ok){ renderDenied(); return; }
    renderAdmin();
  });
}

function renderLogin(){
  root.textContent = "";
  const box = el("div", "edit"); box.appendChild(el("h3", "", "🔐 دخول الأدمن"));
  const f = {};
  [["email","الإيميل","email"],["pass","الباسورد","password"]].forEach(([k, l, t]) => {
    box.appendChild(el("label", "", l)); const i = el("input"); i.type = t; f[k] = i; box.appendChild(i);
  });
  const msg = el("p", "hint", ""), go = el("button", "pri", "دخول"); go.style.marginTop = "14px";
  go.onclick = async () => {
    go.disabled = true; msg.className = "hint"; msg.textContent = "لحظة...";
    try{ await signInWithEmailAndPassword(auth, f.email.value.trim(), f.pass.value); }
    catch(e){ go.disabled = false; msg.className = "hint err"; msg.textContent = errMsg(e); }
  };
  box.appendChild(go); box.appendChild(msg); root.appendChild(box);
}

function renderDenied(){
  root.textContent = "";
  const b = el("div", "edit"); b.appendChild(el("h3", "", "الحساب ده مش أدمن"));
  b.appendChild(el("p", "hint", "الأدمن بيتضاف من لوحة Firebase (راجع README)."));
  const o = el("button", "", "خروج"); o.onclick = () => signOut(auth); b.appendChild(o); root.appendChild(b);
}

function randomCode(n){
  const chars = "abcdefghjkmnpqrstuvwxyz23456789", a = new Uint32Array(n); crypto.getRandomValues(a);
  return Array.from(a, x => chars[x % chars.length]).join("");
}
function inviteLink(code){ return location.href.split("#")[0].split("?")[0].replace(/admin\.html$/, "app.html") + "?invite=" + code; }

async function renderAdmin(){
  root.textContent = "";
  const top = el("div", "top"); top.appendChild(el("h2", "", "لوحة الأدمن"));
  const out = el("button", "mini", "خروج"); out.onclick = () => signOut(auth); top.appendChild(out); root.appendChild(top);

  // --- إنشاء دعوة ---
  const nb = el("div", "edit");
  nb.appendChild(el("h3", "", "➕ دعوة شخص جديد"));
  nb.appendChild(el("label", "", "اسم الشخص (هيظهر كاسم مبدئي للصفحة)"));
  const label = el("input"); label.type = "text"; label.className = "rtl"; nb.appendChild(label);
  nb.appendChild(el("label", "", "اسم اللينك (إنجليزي صغير وأرقام وشرطة، مثال: dr-george)"));
  const sl = el("input"); sl.type = "text"; sl.placeholder = "dr-george"; nb.appendChild(sl);
  const nmsg = el("p", "hint", ""), mk = el("button", "pri", "إنشاء الدعوة"); mk.style.marginTop = "12px";
  mk.onclick = async () => {
    const slug = sl.value.trim().toLowerCase();
    if(!SLUG_RE.test(slug)){ nmsg.className = "hint err"; nmsg.textContent = "اسم اللينك: 3 إلى 30 حرف إنجليزي صغير أو أرقام أو شرطة."; return; }
    mk.disabled = true; nmsg.className = "hint"; nmsg.textContent = "لحظة...";
    try{
      if((await getDoc(doc(db, "pages", slug))).exists()){ throw new Error("اسم اللينك ده مستخدم في صفحة موجودة."); }
      const inv = await getDocs(collection(db, "invites"));
      if(inv.docs.some(d => d.data().slug === slug && !d.data().used)){ throw new Error("فيه دعوة مفتوحة بنفس اسم اللينك."); }
      const code = randomCode(16);
      await setDoc(doc(db, "invites", code), {slug, label: label.value.trim(), used: false, usedBy: null, createdAt: serverTimestamp()});
      nmsg.className = "hint ok"; nmsg.textContent = "اتعملت الدعوة ✓ انسخ اللينك من القايمة تحت وابعته للشخص.";
      sl.value = ""; label.value = ""; mk.disabled = false; loadLists();
    }catch(e){ mk.disabled = false; nmsg.className = "hint err"; nmsg.textContent = e.message || errMsg(e); }
  };
  nb.appendChild(mk); nb.appendChild(nmsg); root.appendChild(nb);

  const lists = el("div"); root.appendChild(lists);
  async function loadLists(){
    lists.textContent = "";
    const inviteBox = el("div", "edit"); inviteBox.appendChild(el("h3", "", "📨 الدعوات"));
    const pageBox = el("div", "edit"); pageBox.appendChild(el("h3", "", "📄 الصفحات"));
    lists.appendChild(inviteBox); lists.appendChild(pageBox);
    try{
      const inv = (await getDocs(collection(db, "invites"))).docs.map(d => ({id: d.id, ...d.data()}))
        .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      if(!inv.length) inviteBox.appendChild(el("p", "hint", "مفيش دعوات."));
      inv.forEach(i => {
        const row = el("div", "item"), g = el("div", "grow");
        g.appendChild(el("span", "", (i.label || "بدون اسم") + " — " + i.slug));
        g.appendChild(el("small", "", i.used ? "اتستخدمت" : "مستنية التسجيل"));
        row.appendChild(g);
        row.appendChild(el("span", "tag " + (i.used ? "ok" : ""), i.used ? "مستخدمة" : "متاحة"));
        if(!i.used){ const c = el("button", "mini", "نسخ لينك الدعوة"); c.onclick = () => copyText(inviteLink(i.id), c); row.appendChild(c); }
        const d = el("button", "mini", "حذف"); d.onclick = async () => { if(confirm("تحذف الدعوة؟")){ await deleteDoc(doc(db, "invites", i.id)); loadLists(); } };
        row.appendChild(d); inviteBox.appendChild(row);
      });
      const pg = (await getDocs(collection(db, "pages"))).docs.map(d => ({id: d.id, ...d.data()}));
      if(!pg.length) pageBox.appendChild(el("p", "hint", "مفيش صفحات لسه."));
      pg.forEach(p => {
        const row = el("div", "item"), g = el("div", "grow");
        g.appendChild(el("span", "", (p.name || "بدون اسم") + " — " + p.id));
        g.appendChild(el("small", "", pageUrl(p.id).replace(/admin\.html.*$/, "")));
        row.appendChild(g);
        row.appendChild(el("span", "tag " + (p.active ? "ok" : "off"), p.active ? "شغالة" : "موقوفة"));
        const o = el("a", "mini", "فتح"); o.href = pageUrl(p.id).replace("admin.html", "index.html"); o.target = "_blank"; row.appendChild(o);
        const t = el("button", "mini", p.active ? "إيقاف" : "تشغيل");
        t.onclick = async () => { await updateDoc(doc(db, "pages", p.id), {active: !p.active}); loadLists(); }; row.appendChild(t);
        const d = el("button", "mini", "حذف");
        d.onclick = async () => { if(confirm("تحذف الصفحة نهائياً؟")){ await deleteDoc(doc(db, "pages", p.id)); loadLists(); } };
        row.appendChild(d); pageBox.appendChild(row);
      });
    }catch(e){ lists.appendChild(el("p", "hint err", errMsg(e))); }
  }
  loadLists();
}
