import { db, auth } from "./firebase-init.js";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, increment } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { SUPER_ADMIN_EMAIL } from "./config.js";

const loginScreen = document.getElementById("login-screen");
const panelScreen = document.getElementById("panel-screen");
const loginErr = document.getElementById("login-err");

let allUsers = [], allRequests = [], allWalletReqs = [];
let allPlans = {}, saEmails = [];

const DEFAULT_PLANS = {
  free: { price: 0, durationDays: null, partiesLimit: 5, managersLimit: 1 },
  monthly: { price: 50, durationDays: 30, partiesLimit: 100, managersLimit: 3 },
  halfYearly: { price: 250, durationDays: 180, partiesLimit: 200, managersLimit: 5 },
  yearly: { price: 450, durationDays: 365, partiesLimit: 500, managersLimit: 10 },
  fiveYear: { price: 1500, durationDays: 1825, partiesLimit: 1000, managersLimit: 20 },
  lifetime: { price: 3000, durationDays: null, partiesLimit: 9999, managersLimit: 50 }
};
const PLAN_LABELS = { free: "Free", monthly: "Monthly", halfYearly: "Half Yearly", yearly: "Yearly", fiveYear: "5 Year", lifetime: "Lifetime" };

// ===== AUTH STATE =====
onAuthStateChanged(auth, async (user) => {
  if (!user || !user.email) { showLogin(); return; }
  const ok = await checkIsSuperAdmin(user);
  if (!ok) {
    await signOut(auth);
    showLoginErr("এই ইমেইল Super Admin হিসেবে অনুমোদিত নয়।");
    showLogin();
    return;
  }
  loginScreen.style.display = "none";
  panelScreen.classList.remove("hidden");
  await loadAll();
});

function showLogin() {
  loginScreen.style.display = "flex";
  panelScreen.classList.add("hidden");
}

async function checkIsSuperAdmin(user) {
  if (user.email === SUPER_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, "settings", "superadmins"));
    if (snap.exists()) {
      const emails = snap.data().emails || [];
      return emails.includes(user.email);
    }
  } catch (e) { console.warn("SA check failed:", e); }
  return false;
}

// ===== LOGIN =====
document.getElementById("login-btn").addEventListener("click", async () => {
  const email = document.getElementById("admin-email").value.trim();
  const password = document.getElementById("admin-password").value;
  if (!email || !password) return showLoginErr("ইমেইল ও পাসওয়ার্ড দিন");
  loginErr.style.display = "none";
  try { await signInWithEmailAndPassword(auth, email, password); }
  catch (e) { showLoginErr("লগইন ব্যর্থ: " + e.message); }
});

function showLoginErr(msg) {
  loginErr.textContent = msg;
  loginErr.style.display = "block";
}

document.getElementById("logout-btn").addEventListener("click", async () => {
  await signOut(auth);
  location.reload();
});

// ===== TABS =====
document.querySelectorAll(".sa-tabs button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".sa-tabs button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".tab-content").forEach(c => c.classList.add("hidden"));
    document.getElementById(`tab-${btn.dataset.tab}`).classList.remove("hidden");
  });
});

// ===== LOAD ALL =====
async function loadAll() {
  await Promise.all([loadUsers(), loadPlans(), loadRequests(), loadWalletReqs(), loadSuperAdmins()]);
  loadSettings();
  renderOverview();
  renderTenants();
  renderPlansEditor();
  renderRequests();
  renderWalletReqs();
  renderSuperAdmins();
}

// ===== USERS =====
async function loadUsers() {
  const snap = await getDocs(collection(db, "users"));
  allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

function renderOverview() {
  const total = allUsers.length;
  const active = allUsers.filter(u => (u.status || "active") === "active").length;
  const suspended = allUsers.filter(u => (u.status || "active") === "suspended").length;
  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-active").textContent = active;
  document.getElementById("stat-suspended").textContent = suspended;
  document.getElementById("stat-pending").textContent = allRequests.length + allWalletReqs.length;
}

function renderTenants() {
  const search = document.getElementById("tenant-search").value.toLowerCase().trim();
  const list = document.getElementById("tenants-list");

  const filtered = allUsers.filter(u => {
    if (!search) return true;
    return ((u.name || "") + " " + (u.mobile || "")).toLowerCase().includes(search);
  });

  if (filtered.length === 0) {
    list.innerHTML = "<p style='color:#999; text-align:center; padding:12px 0;'>কোনো ইউজার নেই।</p>";
    return;
  }

  list.innerHTML = "";
  filtered.sort((a, b) => (b.createdAt?.toDate?.() || 0) - (a.createdAt?.toDate?.() || 0));

  filtered.forEach(u => {
    const status = u.status || "active";
    const chipClass = status === "active" ? "chip-active" : status === "suspended" ? "chip-suspended" : "chip-deleted";
    const statusLabel = { active: "Active", suspended: "Suspended", deleted: "Deleted", transferred: "Transferred" }[status] || status;

    const expiry = u.planExpiresAt?.toDate?.()
      ? u.planExpiresAt.toDate().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
      : "∞";
    const plan = u.plan || "free";
    const created = u.createdAt?.toDate?.()?.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) || "-";

    const actions = [];
    if (status === "active") {
      actions.push(`<button class="btn-suspend" onclick="suspendUser('${u.mobile}')">Suspend</button>`);
      actions.push(`<button class="btn-delete" onclick="deleteUser('${u.mobile}')">Delete</button>`);
    } else if (status === "suspended") {
      actions.push(`<button class="btn-activate" onclick="activateUser('${u.mobile}')">Activate</button>`);
      actions.push(`<button class="btn-delete" onclick="deleteUser('${u.mobile}')">Delete</button>`);
    } else if (status === "deleted") {
      actions.push(`<button class="btn-restore" onclick="restoreUser('${u.mobile}')">Restore</button>`);
    }

    const div = document.createElement("div");
    div.className = "tenant-item";
    div.innerHTML = `
      <div class="tenant-name">${u.name || "Unknown"}<span class="status-chip ${chipClass}">${statusLabel}</span></div>
      <div class="tenant-meta">
        📞 ${u.mobile || "-"} · Plan: <b>${plan}</b> · Expiry: ${expiry}<br>
        💰 Wallet: ₹${u.walletBalance || 0} · Created: ${created}
      </div>
      <div class="tenant-actions">${actions.join("")}</div>
    `;
    list.appendChild(div);
  });
}

document.getElementById("tenant-search").addEventListener("input", renderTenants);

window.suspendUser = async (mobile) => {
  if (!confirm(`Suspend user ${mobile}?`)) return;
  try { await updateDoc(doc(db, "users", mobile), { status: "suspended" }); await refreshUsers(); }
  catch (e) { alert("সমস্যা: " + e.message); }
};
window.activateUser = async (mobile) => {
  try { await updateDoc(doc(db, "users", mobile), { status: "active", deleted: false }); await refreshUsers(); }
  catch (e) { alert("সমস্যা: " + e.message); }
};
window.deleteUser = async (mobile) => {
  if (!confirm(`সত্যিই ${mobile} ডিলিট করতে চান? (Restore সম্ভব)`)) return;
  try { await updateDoc(doc(db, "users", mobile), { status: "deleted", deleted: true }); await refreshUsers(); }
  catch (e) { alert("সমস্যা: " + e.message); }
};
window.restoreUser = async (mobile) => {
  try { await updateDoc(doc(db, "users", mobile), { status: "active", deleted: false }); await refreshUsers(); }
  catch (e) { alert("সমস্যা: " + e.message); }
};

async function refreshUsers() {
  await loadUsers();
  renderTenants();
  renderOverview();
}

// ===== PLANS =====
async function loadPlans() {
  const snap = await getDoc(doc(db, "settings", "plans"));
  allPlans = snap.exists() && snap.data().plans
    ? { ...DEFAULT_PLANS, ...snap.data().plans }
    : { ...DEFAULT_PLANS };
}

function renderPlansEditor() {
  const editor = document.getElementById("plans-editor");
  editor.innerHTML = "";
  Object.keys(DEFAULT_PLANS).forEach(key => {
    const p = allPlans[key] || DEFAULT_PLANS[key];
    const row = document.createElement("div");
    row.className = "plan-row";
    row.innerHTML = `
      <div style="font-weight:600; font-size:13px;">${PLAN_LABELS[key]}</div>
      <input type="number" data-plan="${key}" data-field="price" value="${p.price}" min="0">
      <input type="number" data-plan="${key}" data-field="partiesLimit" value="${p.partiesLimit}" min="1">
      <input type="number" data-plan="${key}" data-field="managersLimit" value="${p.managersLimit}" min="1">
    `;
    editor.appendChild(row);
  });
}

document.getElementById("save-plans-btn").addEventListener("click", async () => {
  const plans = { ...DEFAULT_PLANS };
  document.querySelectorAll("#plans-editor input").forEach(inp => {
    const plan = inp.dataset.plan;
    const field = inp.dataset.field;
    plans[plan][field] = parseFloat(inp.value) || 0;
  });
  try {
    await setDoc(doc(db, "settings", "plans"), { plans, updatedAt: new Date() });
    allPlans = plans;
    alert("প্ল্যান সেভ হয়েছে!");
  } catch (e) { alert("সমস্যা: " + e.message); }
});

// ===== SUBSCRIPTION REQUESTS =====
async function loadRequests() {
  try {
    const q = query(collection(db, "subscription_requests"), where("status", "==", "pending"));
    const snap = await getDocs(q);
    allRequests = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { allRequests = []; }
}

function renderRequests() {
  const list = document.getElementById("requests-list");
  if (allRequests.length === 0) {
    list.innerHTML = "<p style='color:#999; text-align:center; padding:12px 0;'>কোনো পেন্ডিং রিকোয়েস্ট নেই।</p>";
    return;
  }
  list.innerHTML = "";
  allRequests.forEach(r => {
    const div = document.createElement("div");
    div.className = "req-item";
    div.innerHTML = `
      <div style="font-weight:700;">${r.tenantName || r.tenantMobile || "-"} <span style="font-size:12px; color:#666;">→ ${r.plan}</span></div>
      <div style="font-size:12px; color:#666; margin: 4px 0;">
        Amount: ₹${r.uniqueAmount ?? r.baseAmount ?? "-"} · UTR: ${r.utr || "-"}<br>
        ${r.screenshotUrl ? `<a href="${r.screenshotUrl}" target="_blank" style="color:#97144D;">প্রুফ দেখুন</a>` : ""}
      </div>
      <div style="margin-top:8px; display:flex; gap:6px;">
        <button class="btn-approve" onclick="approveSub('${r.id}')">Approve</button>
        <button class="btn-reject" onclick="rejectSub('${r.id}')">Reject</button>
      </div>
    `;
    list.appendChild(div);
  });
}

window.approveSub = async (reqId) => {
  if (!confirm("Approve subscription?")) return;
  const req = allRequests.find(r => r.id === reqId);
  if (!req) return;

  try {
    const cfg = allPlans[req.plan] || DEFAULT_PLANS[req.plan];
    if (!cfg) return alert("প্ল্যান কনফিগ পাওয়া যায়নি");

    const userRef = doc(db, "users", req.tenantMobile);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return alert("ইউজার পাওয়া যায়নি");
    const u = userSnap.data();

    const now = new Date();
    let baseTime = now;
    if (u.planExpiresAt?.toDate && u.planExpiresAt.toDate() > now) baseTime = u.planExpiresAt.toDate();
    const expiresAt = cfg.durationDays ? new Date(baseTime.getTime() + cfg.durationDays * 86400000) : null;

    await updateDoc(userRef, { plan: req.plan, planExpiresAt: expiresAt, status: "active" });
    await updateDoc(doc(db, "subscription_requests", reqId), {
      status: "approved", reviewedAt: new Date(), reviewedBy: auth.currentUser?.email || "sa"
    });
    await setDoc(doc(collection(db, "subscription_history"), reqId + "_" + Date.now()), {
      tenantMobile: req.tenantMobile, plan: req.plan,
      amount: req.uniqueAmount ?? req.baseAmount ?? 0,
      startAt: now, endAt: expiresAt,
      approvedAt: new Date(), approvedBy: auth.currentUser?.email || "sa"
    });

    alert("Approve সফল!");
    await loadAll();
  } catch (e) { alert("সমস্যা: " + e.message); }
};

window.rejectSub = async (reqId) => {
  const reason = prompt("Reject এর কারণ:");
  if (reason === null) return;
  try {
    await updateDoc(doc(db, "subscription_requests", reqId), {
      status: "rejected", rejectReason: reason || "",
      reviewedAt: new Date(), reviewedBy: auth.currentUser?.email || "sa"
    });
    alert("Reject সফল!"); await loadAll();
  } catch (e) { alert("সমস্যা: " + e.message); }
};

// ===== WALLET REQUESTS (পুরনো ফিচার) =====
async function loadWalletReqs() {
  try {
    const q = query(collection(db, "wallet_requests"), where("status", "==", "pending"));
    const snap = await getDocs(q);
    allWalletReqs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (e) { allWalletReqs = []; }
}

function renderWalletReqs() {
  const list = document.getElementById("wallet-requests-list");
  if (allWalletReqs.length === 0) {
    list.innerHTML = "<p style='color:#999; text-align:center; padding:12px 0;'>কোনো পেন্ডিং রিকোয়েস্ট নেই।</p>";
    return;
  }
  list.innerHTML = "";
  allWalletReqs.forEach(r => {
    const div = document.createElement("div");
    div.className = "req-item";
    div.innerHTML = `
      <div style="font-weight:700;">${r.userMobile} <span style="font-size:12px; color:#666;">→ ₹${r.amount}</span></div>
      <div style="font-size:12px; color:#666; margin: 4px 0;">
        UTR: ${r.utr || "-"} · ${r.screenshotUrl ? `<a href="${r.screenshotUrl}" target="_blank" style="color:#97144D;">প্রুফ</a>` : ""}
      </div>
      <div style="margin-top:8px; display:flex; gap:6px;">
        <button class="btn-approve" onclick="approveWallet('${r.id}','${r.userMobile}',${r.amount})">Approve</button>
        <button class="btn-reject" onclick="rejectWallet('${r.id}')">Reject</button>
      </div>
    `;
    list.appendChild(div);
  });
}

window.approveWallet = async (id, mobile, amount) => {
  if (!confirm("টাকা ব্যাংকে এসেছে?")) return;
  try {
    await updateDoc(doc(db, "wallet_requests", id), { status: "approved" });
    await updateDoc(doc(db, "users", mobile), { walletBalance: increment(amount) });
    alert("ব্যালেন্স যোগ হয়েছে!"); await loadAll();
  } catch (e) { alert("সমস্যা: " + e.message); }
};
window.rejectWallet = async (id) => {
  if (!confirm("রিজেক্ট করবেন?")) return;
  try { await updateDoc(doc(db, "wallet_requests", id), { status: "rejected" }); await loadAll(); }
  catch (e) { alert("সমস্যা: " + e.message); }
};

// ===== SETTINGS =====
async function loadSettings() {
  const snap = await getDoc(doc(db, "settings", "global"));
  if (!snap.exists()) return;
  const d = snap.data();
  document.getElementById("set-upi").value = d.adminUpi || "";
  document.getElementById("set-whatsapp").value = d.adminWhatsapp || "";
  document.getElementById("set-phone").value = d.adminPhone || "";
}

document.getElementById("save-settings-btn").addEventListener("click", async () => {
  try {
    await setDoc(doc(db, "settings", "global"), {
      adminUpi: document.getElementById("set-upi").value.trim(),
      adminWhatsapp: document.getElementById("set-whatsapp").value.trim(),
      adminPhone: document.getElementById("set-phone").value.trim()
    }, { merge: true });
    alert("সেটিংস সেভ হয়েছে!");
  } catch (e) { alert("সমস্যা: " + e.message); }
});

// ===== SUPER ADMINS MANAGEMENT =====
async function loadSuperAdmins() {
  try {
    const snap = await getDoc(doc(db, "settings", "superadmins"));
    saEmails = snap.exists() ? (snap.data().emails || []) : [];
  } catch (e) { saEmails = []; }
}

function renderSuperAdmins() {
  const list = document.getElementById("superadmins-list");
  if (saEmails.length === 0) {
    list.innerHTML = "<p style='color:#999; font-size:13px;'>কোনো অতিরিক্ত সুপার অ্যাডমিন নেই।</p>";
    return;
  }
  list.innerHTML = "";
  saEmails.forEach(email => {
    const div = document.createElement("div");
    div.className = "email-item";
    div.innerHTML = `<span>${email}</span><button onclick="removeSA('${email}')">Remove</button>`;
    list.appendChild(div);
  });
}

document.getElementById("add-sa-btn").addEventListener("click", async () => {
  const email = document.getElementById("new-sa-email").value.trim();
  if (!email || !email.includes("@")) return alert("সঠিক ইমেইল দিন");
  if (email === SUPER_ADMIN_EMAIL) return alert("এটি root ইমেইল — অলরেডি অনুমোদিত");
  if (saEmails.includes(email)) return alert("এই ইমেইল আগে থেকেই আছে");
  saEmails.push(email);
  try {
    await setDoc(doc(db, "settings", "superadmins"), { emails: saEmails });
    document.getElementById("new-sa-email").value = "";
    renderSuperAdmins();
    alert("Super Admin যোগ হয়েছে!\n\n⚠️ মনে রাখবেন: এই ইমেইলের জন্য Firebase Console → Authentication → Users-এ একটি অ্যাকাউন্ট তৈরি করতে হবে।");
  } catch (e) { alert("সমস্যা: " + e.message); }
});

window.removeSA = async (email) => {
  if (!confirm(`Remove ${email}?`)) return;
  saEmails = saEmails.filter(e => e !== email);
  try {
    await setDoc(doc(db, "settings", "superadmins"), { emails: saEmails });
    renderSuperAdmins();
  } catch (e) { alert("সমস্যা: " + e.message); }
};
