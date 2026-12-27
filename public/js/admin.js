import { db, auth } from "./firebase-init.js";
import {
  signInWithEmailAndPassword, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc, getDoc, setDoc, collection, query, where, getDocs, updateDoc, increment
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ⬇️ Firebase Console-এ যে অ্যাডমিন ইমেইল বানিয়েছেন সেটি এখানে দিন
//    এবং firestore.rules-এর isAdmin() ফাংশনেও একই ইমেইল দিন।
const ADMIN_EMAIL = "abedulonline@gmail.com";

onAuthStateChanged(auth, (user) => {
  if (user && user.email === ADMIN_EMAIL) {
    document.getElementById("login-screen").classList.add("hidden");
    document.getElementById("admin-panel").classList.remove("hidden");
    loadSettings();
    loadRequests();
  } else {
    document.getElementById("login-screen").style.display = "flex";
    document.getElementById("admin-panel").classList.add("hidden");
  }
});

window.checkAdminLogin = async function () {
  const email    = document.getElementById("admin-email").value.trim();
  const password = document.getElementById("admin-password").value;
  if (!email || !password) return alert("ইমেইল ও পাসওয়ার্ড দিন");
  try {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged UI সামলাবে
  } catch (e) {
    alert("লগইন ব্যর্থ: " + e.message);
  }
};

window.adminLogout = async function () {
  await signOut(auth);
  location.reload();
};

// ===== Global Settings =====
async function loadSettings() {
  const snap = await getDoc(doc(db, "settings", "global"));
  if (!snap.exists()) return;
  const d = snap.data();
  document.getElementById("set-upi").value          = d.adminUpi            || "";
  document.getElementById("set-whatsapp").value     = d.adminWhatsapp       || "";
  document.getElementById("set-edit-price").value   = d.editSubPrice        || "";
  document.getElementById("set-partner-price").value= d.partnerAccessPrice  || "";
  document.getElementById("set-monthly-price").value= d.monthlySubPrice     || "";
}

window.saveSettings = async function () {
  const data = {
    adminUpi:          document.getElementById("set-upi").value.trim(),
    adminWhatsapp:     document.getElementById("set-whatsapp").value.trim(),
    editSubPrice:      parseFloat(document.getElementById("set-edit-price").value) || 0,
    partnerAccessPrice:parseFloat(document.getElementById("set-partner-price").value) || 0,
    monthlySubPrice:   parseFloat(document.getElementById("set-monthly-price").value) || 0
  };
  try {
    await setDoc(doc(db, "settings", "global"), data, { merge: true });
    alert("সেটিংস সেভ হয়েছে!");
  } catch (e) { alert("সমস্যা: " + e.message); }
};

// ===== Wallet Requests =====
async function loadRequests() {
  const q = query(collection(db, "wallet_requests"), where("status", "==", "pending"));
  const snap = await getDocs(q);
  const c = document.getElementById("requests-container");
  if (snap.empty) {
    c.innerHTML = "<p style='text-align:center; color:#666;'>কোনো পেন্ডিং রিকোয়েস্ট নেই।</p>";
    return;
  }
  c.innerHTML = "";
  snap.forEach((d) => {
    const r = d.data();
    const div = document.createElement("div");
    div.className = "request-item";
    div.innerHTML = `
      <div class="req-details">
        <strong>মোবাইল:</strong> ${r.userMobile}<br>
        <strong>টাকা:</strong> ₹${r.amount}<br>
        <strong>UTR:</strong> ${r.utr}<br>
        <a href="${r.screenshotUrl}" target="_blank" style="color: var(--primary); text-decoration: underline;">প্রুফ দেখুন</a>
      </div>
      <div class="req-actions">
        <button class="btn-approve" onclick="approveRequest('${d.id}','${r.userMobile}',${r.amount})">Approve</button>
        <button class="btn-reject"  onclick="rejectRequest('${d.id}')">Reject</button>
      </div>`;
    c.appendChild(div);
  });
}

window.approveRequest = async function (reqId, userMobile, amount) {
  if (!confirm("আপনি কি নিশ্চিত টাকা ব্যাংকে এসেছে?")) return;
  try {
    await updateDoc(doc(db, "wallet_requests", reqId), { status: "approved" });
    await updateDoc(doc(db, "users", userMobile), { walletBalance: increment(amount) });
    alert("ব্যালেন্স যোগ হয়েছে!");
    loadRequests();
  } catch (e) { alert("সমস্যা: " + e.message); }
};

window.rejectRequest = async function (reqId) {
  if (!confirm("রিজেক্ট করবেন?")) return;
  try {
    await updateDoc(doc(db, "wallet_requests", reqId), { status: "rejected" });
    loadRequests();
  } catch (e) { alert("সমস্যা: " + e.message); }
};
