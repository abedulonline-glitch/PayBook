import { db, auth, authReady } from "./firebase-init.js";
import { doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {
  signInWithEmailAndPassword,
  signOut,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { hashPin, generateSalt, verifyPin } from "./crypto-utils.js";
import { SUPER_ADMIN_EMAIL } from "./config.js";

const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");
const recoveryForm = document.getElementById("recovery-form");
const authMessage = document.getElementById("auth-message");

function showMessage(msg, type) {
  authMessage.style.display = "block";
  authMessage.textContent = msg;
  authMessage.className = type;
}

const CLUE_TEXT = {
  childhood_friend: "আপনার শৈশবের সেরা বন্ধুর নাম কী?",
  first_school: "আপনার প্রথম স্কুলের নাম কী?",
  mother_tongue: "আপনার মায়ের ডাকনাম কী?",
  birth_city: "আপনি কোন শহরে জন্মগ্রহণ করেছেন?"
};

// ===== Auto-redirect if already logged in as Super Admin =====
onAuthStateChanged(auth, async (user) => {
  if (!user || !user.email) return;
  const ok = await checkIsSuperAdmin(user);
  if (ok && window.location.pathname.endsWith("index.html")) {
    window.location.href = "admin.html";
  }
});

async function checkIsSuperAdmin(user) {
  if (!user || !user.email) return false;
  if (user.email === SUPER_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, "settings", "superadmins"));
    if (snap.exists()) {
      return (snap.data().emails || []).includes(user.email);
    }
  } catch (e) { console.warn("SA check:", e); }
  return false;
}

// ===== SIGN-UP =====
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mobile = document.getElementById("signup-mobile").value.trim();
  const altPhone = document.getElementById("signup-alt-phone").value.trim();
  const name = document.getElementById("signup-name").value.trim();
  const pin = document.getElementById("signup-pin").value;
  const panicPin = document.getElementById("signup-panic-pin").value;
  const qId = document.getElementById("signup-security-q").value;
  const answer = document.getElementById("signup-security-a").value.trim();

  if (!/^[0-9]{10}$/.test(mobile)) return showMessage("সঠিক ১০-ডিজিট মোবাইল নম্বর দিন", "error");
  if (!/^[0-9]{10}$/.test(altPhone)) return showMessage("সঠিক ১০-ডিজিট AltPhone দিন", "error");
  if (altPhone === mobile) return showMessage("AltPhone মূল নম্বরের সমান হতে পারবে না", "error");
  if (pin.length !== 6) return showMessage("পিন ৬ ডিজিটের হতে হবে", "error");
  if (panicPin.length !== 6) return showMessage("প্যানিক পিন ৬ ডিজিটের হতে হবে", "error");
  if (!answer) return showMessage("সিকিউরিটি উত্তর দিন", "error");

  try {
    showMessage("অ্যাকাউন্ট তৈরি হচ্ছে...", "success");
    const authUser = await authReady;

    // যদি ইতিমধ্যে কোনো Email অ্যাকাউন্ট লগইন থাকে (যেমন সুপার অ্যাডমিন), সাইনআউট করে Anonymous নিন
    if (auth.currentUser && auth.currentUser.email) {
      await signOut(auth);
    }
    const anonUser = auth.currentUser || await (await signInAnonymously(auth)).user;

    const userRef = doc(db, "users", mobile);
    if ((await getDoc(userRef)).exists())
      return showMessage("এই নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে", "error");

    const salt = generateSalt();
    await setDoc(userRef, {
      mobile, altPhone, name, salt,
      pinHash: await hashPin(pin, salt),
      panicPinHash: await hashPin(panicPin, salt),
      panicQId: qId,
      panicAHash: await hashPin(answer.toLowerCase(), salt),
      panicTimeout: 60,
      language: "bn",
      authUid: anonUser.uid,
      walletBalance: 0,
      status: "active",
      plan: "free",
      planExpiresAt: null,
      transferredTo: null,
      transferredAt: null,
      deleted: false,
      createdAt: new Date()
    });

    localStorage.setItem("paybook_mobile", mobile);
    showMessage("সাইন-আপ সফল! ড্যাশবোর্ডে যাচ্ছে...", "success");
    setTimeout(() => window.location.href = "dashboard.html", 1500);
  } catch (err) {
    showMessage("সাইন-আপ এরর: " + err.message, "error");
  }
});

// ===== SMART LOGIN =====
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("login-mobile").value.trim();
  const secret = document.getElementById("login-pin").value;

  // 🔍 যদি ইনপুটে '@' থাকে → সুপার অ্যাডমিন Email লগইন
  if (input.includes("@")) {
    try {
      showMessage("Super Admin যাচাই হচ্ছে...", "success");
      const cred = await signInWithEmailAndPassword(auth, input, secret);
      const ok = await checkIsSuperAdmin(cred.user);
      if (!ok) {
        await signOut(auth);
        return showMessage("এই ইমেইল Super Admin হিসেবে অনুমোদিত নয়", "error");
      }
      showMessage("Super Admin লগইন সফল!", "success");
      setTimeout(() => window.location.href = "admin.html", 800);
    } catch (err) {
      showMessage("ভুল ইমেইল বা পাসওয়ার্ড", "error");
    }
    return;
  }

  // 🔍 সাধারণ ইউজার: মোবাইল + ৬ ডিজিট পিন
  if (!/^[0-9]{10}$/.test(input)) return showMessage("সঠিক ১০-ডিজিট মোবাইল নম্বর দিন", "error");
  if (secret.length !== 6) return showMessage("পিন ৬ ডিজিটের হতে হবে", "error");

  try {
    showMessage("লগইন চেক করা হচ্ছে...", "success");

    // আগে Email অ্যাকাউন্ট লগইন থাকলে সাইনআউট করে Anonymous নিন
    if (auth.currentUser && auth.currentUser.email) {
      await signOut(auth);
    }
    const anonUser = auth.currentUser || await (await signInAnonymously(auth)).user;

    const userRef = doc(db, "users", input);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return showMessage("অ্যাকাউন্ট পাওয়া যায়নি", "error");

    const userData = snap.data();
    const ok = await verifyPin(secret, userData.salt, userData.pinHash);
    if (!ok) return showMessage("ভুল পিন", "error");

    // স্ট্যাটাস চেক
    const status = userData.status || "active";
    if (status === "transferred") {
      return showMessage(`এই অ্যাকাউন্ট নতুন নম্বরে ট্রান্সফার হয়েছে (${userData.transferredTo || "নতুন নম্বর"})।`, "error");
    }
    if (status === "suspended") return showMessage("আপনার অ্যাকাউন্ট সাসপেন্ড করা হয়েছে।", "error");
    if (status === "deleted") return showMessage("এই অ্যাকাউন্ট ডিলিট করা হয়েছে।", "error");

    // এককালীন ডিফল্ট ফিল্ড মাইগ্রেশন
    const patch = {};
    if (!userData.authUid) patch.authUid = anonUser.uid;
    if (!userData.status) patch.status = "active";
    if (!userData.plan) patch.plan = "free";
    if (userData.planExpiresAt === undefined) patch.planExpiresAt = null;
    if (userData.deleted === undefined) patch.deleted = false;
    if (Object.keys(patch).length > 0) {
      try { await updateDoc(userRef, patch); } catch (e) { console.warn("Migration:", e); }
    }

    localStorage.setItem("paybook_mobile", input);
    showMessage("লগইন সফল!", "success");
    setTimeout(() => window.location.href = "dashboard.html", 1000);
  } catch (err) {
    showMessage("লগইন এরর: " + err.message, "error");
  }
});

// ===== 3-STEP PIN RECOVERY =====
let recoveryMobile = "", recoveryUser = null, recoverySalt = "", recoveryAnswerHash = "";
const step1 = document.getElementById("recovery-step-1");
const step2 = document.getElementById("recovery-step-2");
const step3 = document.getElementById("recovery-step-3");

document.getElementById("recovery-step1-btn")?.addEventListener("click", async () => {
  const mobile = document.getElementById("recovery-mobile").value.trim();
  if (!/^[0-9]{10}$/.test(mobile)) return showMessage("সঠিক ১০-ডিজিট মোবাইল নম্বর দিন", "error");

  try {
    await authReady;
    const snap = await getDoc(doc(db, "users", mobile));
    if (!snap.exists()) return showMessage("এই নম্বরে কোনো অ্যাকাউন্ট নেই", "error");

    recoveryMobile = mobile;
    recoveryUser = snap.data();
    recoverySalt = recoveryUser.salt;
    recoveryAnswerHash = recoveryUser.panicAHash || recoveryUser.clueHash || "";

    const clueLabel = recoveryUser.clue ||
      (recoveryUser.panicQId && CLUE_TEXT[recoveryUser.panicQId]) ||
      "আপনার সিকিউরিটি প্রশ্নের উত্তর দিন";

    document.getElementById("recovery-clue-label").innerText = clueLabel;
    document.getElementById("recovery-altphone").value = recoveryUser.altPhone || "";

    step1.classList.add("hidden");
    step2.classList.remove("hidden");
    showMessage("অ্যাকাউন্ট পাওয়া গেছে। Clue যাচাই করুন।", "success");
  } catch (e) { showMessage("সমস্যা: " + e.message, "error"); }
});

document.getElementById("recovery-step2-btn")?.addEventListener("click", async () => {
  const altPhone = document.getElementById("recovery-altphone").value.trim();
  const answer = document.getElementById("recovery-answer").value.trim();
  if (!answer) return showMessage("সিকিউরিটি উত্তর দিন", "error");

  const expectedAlt = (recoveryUser.altPhone || "").trim();
  if (expectedAlt && altPhone !== expectedAlt) return showMessage("AltPhone মিলছে না", "error");
  if (!/^[0-9]{10}$/.test(altPhone)) return showMessage("সঠিক ১০-ডিজিট AltPhone দিন", "error");

  try {
    const ok = await verifyPin(answer.toLowerCase(), recoverySalt, recoveryAnswerHash);
    if (!ok) return showMessage("সিকিউরিটি উত্তর ভুল", "error");

    step2.classList.add("hidden");
    step3.classList.remove("hidden");
    showMessage("যাচাই সফল! নতুন পিন দিন।", "success");
  } catch (e) { showMessage("সমস্যা: " + e.message, "error"); }
});

document.getElementById("recovery-back-to-1")?.addEventListener("click", () => {
  step2.classList.add("hidden");
  step1.classList.remove("hidden");
});

document.getElementById("recovery-step3-btn")?.addEventListener("click", async () => {
  const newPin = document.getElementById("recovery-new-pin").value;
  const confirmPin = document.getElementById("recovery-confirm-pin").value;
  if (newPin.length !== 6) return showMessage("নতুন পিন ৬ ডিজিটের হতে হবে", "error");
  if (newPin !== confirmPin) return showMessage("দুটি পিন মিলছে না", "error");

  try {
    await authReady;
    const authUser = auth.currentUser;
    const newSalt = generateSalt();
    const newHash = await hashPin(newPin, newSalt);

    await updateDoc(doc(db, "users", recoveryMobile), {
      pinHash: newHash,
      salt: newSalt,
      authUid: authUser.uid,
      pinResetAt: new Date(),
      ...(recoveryUser.altPhone ? {} : { altPhone: document.getElementById("recovery-altphone").value.trim() })
    });

    showMessage("পিন সফলভাবে রিসেট হয়েছে! এখন লগইন করুন।", "success");
    step3.classList.add("hidden");
    recoveryForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
    document.getElementById("login-mobile").value = recoveryMobile;
  } catch (e) { showMessage("রিসেট ব্যর্থ: " + e.message, "error"); }
});
