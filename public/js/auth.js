import { db, authReady } from "./firebase-init.js";
import { doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { hashPin, generateSalt } from "./crypto-utils.js";

const signupForm = document.getElementById("signup-form");
const loginForm  = document.getElementById("login-form");
const authMessage = document.getElementById("auth-message");

function showMessage(msg, type) {
  authMessage.style.display = "block";
  authMessage.textContent = msg;
  authMessage.className = type;
}

// ===== SIGN-UP =====
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mobile   = document.getElementById("signup-mobile").value.trim();
  const name     = document.getElementById("signup-name").value.trim();
  const pin      = document.getElementById("signup-pin").value;
  const panicPin = document.getElementById("signup-panic-pin").value;
  const qId      = document.getElementById("signup-security-q").value;
  const answer   = document.getElementById("signup-security-a").value.trim();

  if (!/^[0-9]{10}$/.test(mobile)) return showMessage("সঠিক ১০-ডিজিট মোবাইল নম্বর দিন", "error");
  if (pin.length !== 6)            return showMessage("পিন ৬ ডিজিটের হতে হবে", "error");
  if (panicPin.length !== 6)       return showMessage("প্যানিক পিন ৬ ডিজিটের হতে হবে", "error");

  try {
    showMessage("অ্যাকাউন্ট তৈরি হচ্ছে...", "success");
    const authUser = await authReady;

    const userRef = doc(db, "users", mobile);
    if ((await getDoc(userRef)).exists())
      return showMessage("এই নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে", "error");

    const salt = generateSalt();
    await setDoc(userRef, {
      mobile, name, salt,
      pinHash:      await hashPin(pin, salt),
      panicPinHash: await hashPin(panicPin, salt),
      panicQId:     qId,
      panicAHash:   await hashPin(answer.toLowerCase(), salt),
      panicTimeout: 60,
      language:     "bn",
      authUid:      authUser.uid,
      walletBalance: 0,
      createdAt:    new Date()
    });

    localStorage.setItem("paybook_mobile", mobile);
    showMessage("সাইন-আপ সফল! ড্যাশবোর্ডে যাচ্ছে...", "success");
    setTimeout(() => window.location.href = "dashboard.html", 1500);
  } catch (err) {
    showMessage("সাইন-আপ এরর: " + err.message, "error");
  }
});

// ===== LOGIN =====
loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const mobile = document.getElementById("login-mobile").value.trim();
  const pin    = document.getElementById("login-pin").value;

  try {
    showMessage("লগইন চেক করা হচ্ছে...", "success");
    const authUser = await authReady;

    const userRef = doc(db, "users", mobile);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return showMessage("অ্যাকাউন্ট পাওয়া যায়নি", "error");

    const userData = snap.data();
    const enteredHash = await hashPin(pin, userData.salt);
    if (enteredHash !== userData.pinHash) return showMessage("ভুল পিন", "error");

    // One-time migration: attach authUid if missing (old user docs)
    if (!userData.authUid) {
      try { await updateDoc(userRef, { authUid: authUser.uid }); }
      catch (e) { console.warn("authUid migration failed (non-fatal):", e); }
    }

    localStorage.setItem("paybook_mobile", mobile);
    showMessage("লগইন সফল!", "success");
    setTimeout(() => window.location.href = "dashboard.html", 1000);
  } catch (err) {
    showMessage("লগইন এরর: " + err.message, "error");
  }
});
