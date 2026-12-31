import { db, authReady } from "./firebase-init.js";
import { doc, getDoc, addDoc, collection, query, where, getDocs, getCountFromServer } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { IMGBB_API_KEY } from "./config.js";

const mobile = localStorage.getItem("paybook_mobile");
if (!mobile) window.location.href = "index.html";

let userData = {}, allPlans = {}, globalSettings = {};
let selectedPlan = null, partiesCount = 0, managersCount = 0;

const DEFAULT_PLANS = {
  free: { price: 0, durationDays: null, partiesLimit: 5, managersLimit: 1 },
  monthly: { price: 50, durationDays: 30, partiesLimit: 100, managersLimit: 3 },
  halfYearly: { price: 250, durationDays: 180, partiesLimit: 200, managersLimit: 5 },
  yearly: { price: 450, durationDays: 365, partiesLimit: 500, managersLimit: 10 },
  fiveYear: { price: 1500, durationDays: 1825, partiesLimit: 1000, managersLimit: 20 },
  lifetime: { price: 3000, durationDays: null, partiesLimit: 9999, managersLimit: 50 }
};
const PLAN_LABELS = {
  free: "Free", monthly: "Monthly (৩০ দিন)", halfYearly: "Half Yearly (১৮০ দিন)",
  yearly: "Yearly (৩৬৫ দিন)", fiveYear: "5 Year (১৮২৫ দিন)", lifetime: "Lifetime"
};
const DURATION_TEXT = { free: "চিরকালীন", monthly: "১ মাস", halfYearly: "৬ মাস", yearly: "১ বছর", fiveYear: "৫ বছর", lifetime: "লাইফটাইম" };

// ===== INIT =====
async function init() {
  await authReady;
  try {
    const [userSnap, plansSnap, globalSnap] = await Promise.all([
      getDoc(doc(db, "users", mobile)),
      getDoc(doc(db, "settings", "plans")),
      getDoc(doc(db, "settings", "global"))
    ]);

    if (!userSnap.exists()) { alert("ইউজার পাওয়া যায়নি"); window.location.href = "dashboard.html"; return; }
    userData = userSnap.data();
    allPlans = plansSnap.exists() && plansSnap.data().plans ? { ...DEFAULT_PLANS, ...plansSnap.data().plans } : { ...DEFAULT_PLANS };
    globalSettings = globalSnap.exists() ? globalSnap.data() : {};

    // Count usage
    try {
      const pSnap = await getDocs(query(collection(db, "parties"), where("ownerMobile", "==", mobile)));
      partiesCount = pSnap.size;
    } catch (e) { partiesCount = 0; }

    try {
      const mSnap = await getDocs(query(collection(db, "users"), where("ownerMobile", "==", mobile), where("role", "==", "manager")));
      managersCount = mSnap.size;
    } catch (e) { managersCount = 0; }

    renderExpiry();
    renderUsage();
    renderPlans();
    renderUpiInfo();
    loadMyRequests();
    startCountdown();
  } catch (e) {
    alert("লোড সমস্যা: " + e.message);
  }
}

// ===== EFFECTIVE PLAN & EXPIRY =====
function getEffectivePlan() {
  const plan = userData.plan || "free";
  const exp = userData.planExpiresAt?.toDate?.();
  if (plan !== "free" && plan !== "lifetime" && exp && exp.getTime() < Date.now()) {
    return { plan: "free", expired: true, originalPlan: plan };
  }
  return { plan, expired: false, originalPlan: plan };
}

function renderExpiry() {
  const banner = document.getElementById("expiry-banner");
  const eff = getEffectivePlan();
  const planCfg = allPlans[eff.plan] || DEFAULT_PLANS[eff.plan] || DEFAULT_PLANS.free;

  if (eff.plan === "free" || eff.plan === "lifetime") {
    banner.className = "expiry-box expiry-ok";
    banner.innerHTML = `<div>বর্তমান প্ল্যান: <b>${PLAN_LABELS[eff.plan]}</b></div><div style="font-size:12px; margin-top:4px;">মেয়াদ: ${DURATION_TEXT[eff.plan]}</div>`;
    return;
  }

  const exp = userData.planExpiresAt?.toDate?.();
  if (!exp) {
    banner.className = "expiry-box expiry-ok";
    banner.innerHTML = `<div>বর্তমান প্ল্যান: <b>${PLAN_LABELS[eff.plan]}</b></div>`;
    return;
  }

  const diff = exp.getTime() - Date.now();
  const daysLeft = Math.ceil(diff / 86400000);

  if (diff <= 0) {
    banner.className = "expiry-box expiry-danger";
    banner.innerHTML = `⛔ মেয়াদ শেষ (${PLAN_LABELS[eff.originalPlan]}) — এখন Free প্ল্যানে আছেন। আপগ্রেড করুন।`;
  } else if (daysLeft <= 3) {
    banner.className = "expiry-box expiry-danger";
    banner.innerHTML = `🔴 মেয়াদ শেষ হতে বাকি: ${daysLeft} দিন<div class="countdown-grid" id="countdown">...</div>`;
  } else if (daysLeft <= 7) {
    banner.className = "expiry-box expiry-warn";
    banner.innerHTML = `🟠 মেয়াদ শেষ হতে বাকি: ${daysLeft} দিন<div class="countdown-grid" id="countdown">...</div>`;
  } else {
    banner.className = "expiry-box expiry-ok";
    banner.innerHTML = `✅ বর্তমান প্ল্যান: <b>${PLAN_LABELS[eff.plan]}</b> · মেয়াদ: ${exp.toLocaleDateString("en-IN")}<div class="countdown-grid" id="countdown">...</div>`;
  }
}

function startCountdown() {
  setInterval(() => {
    const eff = getEffectivePlan();
    if (eff.plan === "free" || eff.plan === "lifetime") return;
    const exp = userData.planExpiresAt?.toDate?.();
    const cd = document.getElementById("countdown");
    if (!exp || !cd) return;
    const diff = exp.getTime() - Date.now();
    if (diff <= 0) { cd.innerHTML = `<span>মেয়াদ শেষ</span>`; return; }
    const d = Math.floor(diff / 86400000);
    const h = Math.floor((diff % 86400000) / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    cd.innerHTML = `
      <div class="cd-box"><div class="num">${d}</div><div class="lbl">Days</div></div>
      <div class="cd-box"><div class="num">${h}</div><div class="lbl">Hrs</div></div>
      <div class="cd-box"><div class="num">${m}</div><div class="lbl">Min</div></div>
      <div class="cd-box"><div class="num">${s}</div><div class="lbl">Sec</div></div>`;
  }, 1000);
}

function renderUsage() {
  const eff = getEffectivePlan();
  const planCfg = allPlans[eff.plan] || DEFAULT_PLANS.free;
  document.getElementById("usage-info").innerHTML = `
    <div>👥 পার্টি (Customer + Supplier): <b>${partiesCount} / ${planCfg.partiesLimit}</b></div>
    <div>🧑‍💼 ম্যানেজার: <b>${managersCount} / ${planCfg.managersLimit}</b></div>
    <div style="font-size:12px; color:#888; margin-top:4px;">বর্তমান কার্যকর প্ল্যান: <b>${PLAN_LABELS[eff.plan]}</b>${eff.expired ? " (মেয়াদোত্তীর্ণ)" : ""}</div>
  `;
}

// ===== PLANS GRID =====
function renderPlans() {
  const grid = document.getElementById("plan-grid");
  grid.innerHTML = "";
  const eff = getEffectivePlan();

  Object.keys(DEFAULT_PLANS).forEach(key => {
    if (key === "free") return; // free সবসময় default
    const p = allPlans[key] || DEFAULT_PLANS[key];
    const card = document.createElement("div");
    card.className = "plan-card" + (selectedPlan === key ? " selected" : "");
    card.innerHTML = `
      <div class="p-name">${PLAN_LABELS[key]}</div>
      <div class="p-price">₹${p.price}</div>
      <div class="p-meta">পার্টি: ${p.partiesLimit}<br>ম্যানেজার: ${p.managersLimit}<br>মেয়াদ: ${DURATION_TEXT[key]}</div>
      ${eff.plan === key ? `<div style="position:absolute;top:6px;right:6px;font-size:10px;background:#97144D;color:#fff;padding:2px 6px;border-radius:8px;">Active</div>` : ""}
    `;
    card.onclick = () => selectPlan(key);
    grid.appendChild(card);
  });
}

function selectPlan(key) {
  selectedPlan = key;
  renderPlans();
  const p = allPlans[key] || DEFAULT_PLANS[key];
  document.getElementById("payment-card").classList.remove("hidden");

  // Unique amount: (Base - 1) + last2digits/100
  const last2 = parseInt((userData.whatsapp || mobile || "00").slice(-2), 10) || 0;
  const uniqueAmt = Number(((p.price - 1) + last2 / 100).toFixed(2));
  document.getElementById("pay-amount").innerText = `₹${uniqueAmt}`;

  // UPI QR + deep link
  const upi = globalSettings.adminUpi || "";
  const pn = globalSettings.adminName || "PayBook";
  const upiUrl = `upi://pay?pa=${upi}&pn=${encodeURIComponent(pn)}&am=${uniqueAmt}&cu=INR`;
  document.getElementById("upi-qr").src = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(upiUrl)}`;
  const dl = document.getElementById("upi-deeplink");
  dl.href = upiUrl;
  dl.onclick = () => {
    setTimeout(() => document.getElementById("proof-section").classList.remove("hidden"), 1500);
  };
  document.getElementById("proof-section").classList.remove("hidden");
}

function renderUpiInfo() {
  document.getElementById("admin-upi").innerText = globalSettings.adminUpi || "UPI সেট করা হয়নি";
}

window.copyUpi = function () {
  const upi = globalSettings.adminUpi;
  if (!upi) return;
  navigator.clipboard.writeText(upi);
  alert("UPI কপি হয়েছে: " + upi);
};

// ===== IMGBB UPLOAD =====
async function uploadToImgBB(file) {
  const formData = new FormData();
  formData.append("image", file);
  const res = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, { method: "POST", body: formData });
  const data = await res.json();
  if (!data.success) throw new Error("ইমেজ আপলোড ব্যর্থ");
  return data.data.url;
}

// ===== SUBMIT REQUEST =====
document.getElementById("submit-sub-btn").addEventListener("click", async () => {
  if (!selectedPlan) return alert("প্ল্যান নির্বাচন করুন");
  const utr = document.getElementById("utr-input").value.trim();
  const file = document.getElementById("proof-input").files[0];
  if (!utr) return alert("UTR / Transaction ID দিন");
  if (!file) return alert("পেমেন্টের স্ক্রিনশট দিন");

  const p = allPlans[selectedPlan] || DEFAULT_PLANS[selectedPlan];
  const last2 = parseInt((userData.whatsapp || mobile || "00").slice(-2), 10) || 0;
  const uniqueAmt = Number(((p.price - 1) + last2 / 100).toFixed(2));

  const btn = document.getElementById("submit-sub-btn");
  btn.disabled = true; btn.innerText = "পাঠানো হচ্ছে...";

  try {
    const url = await uploadToImgBB(file);
    await addDoc(collection(db, "subscription_requests"), {
      tenantMobile: mobile,
      tenantName: userData.name || "",
      plan: selectedPlan,
      baseAmount: p.price,
      uniqueAmount: uniqueAmt,
      utr,
      screenshotUrl: url,
      status: "pending",
      createdAt: new Date()
    });
    alert("রিকোয়েস্ট পাঠানো হয়েছে! সুপার অ্যাডমিন অ্যাপ্রুভ করলে প্ল্যান চালু হবে।");
    document.getElementById("utr-input").value = "";
    document.getElementById("proof-input").value = "";
    document.getElementById("payment-card").classList.add("hidden");
    selectedPlan = null;
    renderPlans();
    loadMyRequests();
  } catch (e) {
    alert("সমস্যা: " + e.message);
  } finally {
    btn.disabled = false; btn.innerText = "রিকোয়েস্ট পাঠান";
  }
});

// ===== MY REQUESTS =====
async function loadMyRequests() {
  const box = document.getElementById("my-requests");
  try {
    const snap = await getDocs(query(collection(db, "subscription_requests"), where("tenantMobile", "==", mobile)));
    if (snap.empty) { box.innerHTML = "<p style='color:#999; font-size:13px;'>কোনো রিকোয়েস্ট নেই।</p>"; return; }
    const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0));

    box.innerHTML = rows.map(r => {
      const chip = r.status === "approved" ? "chip-approved" : r.status === "rejected" ? "chip-rejected" : "chip-pending";
      const lbl = r.status === "approved" ? "Approved" : r.status === "rejected" ? "Rejected" : "Pending";
      return `<div class="req-row">
        <div><b>${PLAN_LABELS[r.plan] || r.plan}</b> · ₹${r.uniqueAmount ?? r.baseAmount}<br>
        <span style="font-size:11px; color:#888;">UTR: ${r.utr || "-"}</span></div>
        <span class="chip ${chip}">${lbl}</span>
      </div>`;
    }).join("");
  } catch (e) {
    box.innerHTML = `<p style='color:#999;'>লোড সমস্যা</p>`;
  }
}

init();
