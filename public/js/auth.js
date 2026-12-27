import { db, authReady } from "./firebase-init.js";
import { doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { hashPin, generateSalt, verifyPin } from "./crypto-utils.js";

const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");
const authMessage = document.getElementById("auth-message");

function showMessage(msg, type) {
  authMessage.style.display = "block";
  authMessage.textContent = msg;
  authMessage.className = type;
}

// ===== Security Question -> Clue text map =====
const CLUE_TEXT = {
  childhood_friend: "আপনার শৈশবের সেরা বন্ধুর নাম কী?",
  first_school: "আপনার প্রথম স্কুলের নাম কী?",
  mother_tongue: "আপনার মায়ের ডাকনাম কী?",
  birth_city: "আপনি কোন শহরে জন্মগ্রহণ করেছেন?"
};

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
  if (!answer) return showMessage("Clue / সিকিউরিটি উত্তর দিন", "error");

  try {
    showMessage("অ্যাকাউন্ট তৈরি হচ্ছে...", "success");
    const authUser = await authReady;

    const userRef = doc(db, "users", mobile);
    const existing = await getDoc(userRef);
    if (existing.exists()) return showMessage("এই নম্বর দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে", "error");

    const salt = generateSalt();
    const pinHash = await hashPin(pin, salt);
    const panicPinHash = await hashPin(panicPin, salt);
    const answerHash = await hashPin(answer.toLowerCase(), salt);

    await setDoc(userRef, {
      mobile,
      altPhone,
      name,
      salt,
      pinHash,
      panicPinHash,
      panicQId: qId,
      panicAHash: answerHash, // clue answer hash (recovery-এর জন্য)
      panicTimeout: 60,
      language: "bn",
      authUid: authUser.uid,
      walletBalance: 0,
      createdAt: new Date()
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
  const pin = document.getElementById("login-pin").value;

  try {
    showMessage("লগইন চেক করা হচ্ছে...", "success");
    const authUser = await authReady;

    const userRef = doc(db, "users", mobile);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return showMessage("অ্যাকাউন্ট পাওয়া যায়নি", "error");

    const user = snap.data();
    const ok = await verifyPin(pin, user.salt, user.pinHash);
    if (!ok) return showMessage("ভুল পিন", "error");

    // পুরনো ইউজারে authUid না থাকলে migration
    if (!user.authUid) {
      try { await updateDoc(userRef, { authUid: authUser.uid }); }
      catch (e) { console.warn("authUid migration failed:", e); }
    }

    localStorage.setItem("paybook_mobile", mobile);
    showMessage("লগইন সফল!", "success");
    setTimeout(() => window.location.href = "dashboard.html", 1000);

  } catch (err) {
    showMessage("লগইন এরর: " + err.message, "error");
  }
});

// ====================================================
// ===== 3-STEP PIN RECOVERY =====
// ====================================================
let recoveryMobile = "";
let recoveryUser = null;
let recoverySalt = "";
let recoveryAnswerHash = "";

const step1 = document.getElementById("recovery-step-1");
const step2 = document.getElementById("recovery-step-2");
const step3 = document.getElementById("recovery-step-3");

// ---- Step 1: Phone lookup ----
document.getElementById("recovery-step1-btn").addEventListener("click", async () => {
  const mobile = document.getElementById("recovery-mobile").value.trim();
  if (!/^[0-9]{10}$/.test(mobile))
    return showMessage("সঠিক ১০-ডিজিট মোবাইল নম্বর দিন", "error");

  try {
    await authReady;
    const snap = await getDoc(doc(db, "users", mobile));
    if (!snap.exists()) return showMessage("এই নম্বরে কোনো অ্যাকাউন্ট নেই", "error");

    recoveryMobile = mobile;
    recoveryUser = snap.data();
    recoverySalt = recoveryUser.salt;
    recoveryAnswerHash = recoveryUser.panicAHash || recoveryUser.clueHash || "";

    // Clue label দেখাও
    let clueLabel = "";
    if (recoveryUser.clue) clueLabel = recoveryUser.clue;
    else if (recoveryUser.panicQId && CLUE_TEXT[recoveryUser.panicQId])
      clueLabel = CLUE_TEXT[recoveryUser.panicQId];
    else clueLabel = "আপনার সিকিউরিটি প্রশ্নের উত্তর দিন";

    document.getElementById("recovery-clue-label").innerText = clueLabel;
    document.getElementById("recovery-altphone").value = recoveryUser.altPhone || "";

    step1.classList.add("hidden");
    step2.classList.remove("hidden");
    showMessage("অ্যাকাউন্ট পাওয়া গেছে। Clue যাচাই করুন।", "success");
  } catch (e) {
    showMessage("সমস্যা: " + e.message, "error");
  }
});

// ---- Step 2: AltPhone + Clue answer verify ----
document.getElementById("recovery-step2-btn").addEventListener("click", async () => {
  const altPhone = document.getElementById("recovery-altphone").value.trim();
  const answer = document.getElementById("recovery-answer").value.trim();

  if (!answer) return showMessage("Clue / সিকিউরিটি উত্তর দিন", "error");

  // AltPhone check (পুরনো ইউজারে না থাকলে বাধ্যতামূলক নয়)
  const expectedAlt = (recoveryUser.altPhone || "").trim();
  if (expectedAlt && altPhone !== expectedAlt)
    return showMessage("AltPhone মিলছে না", "error");

  if (!/^[0-9]{10}$/.test(altPhone))
    return showMessage("সঠিক ১০-ডিজিট AltPhone দিন", "error");

  try {
    const ok = await verifyPin(answer.toLowerCase(), recoverySalt, recoveryAnswerHash);
    if (!ok) return showMessage("Clue / সিকিউরিটি উত্তর ভুল", "error");

    // Step 3 দেখাও
    step2.classList.add("hidden");
    step3.classList.remove("hidden");
    showMessage("যাচাই সফল! নতুন পিন দিন।", "success");
  } catch (e) {
    showMessage("সমস্যা: " + e.message, "error");
  }
});

document.getElementById("recovery-back-to-1").addEventListener("click", () => {
  step2.classList.add("hidden");
  step1.classList.remove("hidden");
});

// ---- Step 3: Reset PIN ----
document.getElementById("recovery-step3-btn").addEventListener("click", async () => {
  const newPin = document.getElementById("recovery-new-pin").value;
  const confirmPin = document.getElementById("recovery-confirm-pin").value;

  if (newPin.length !== 6) return showMessage("নতুন পিন ৬ ডিজিটের হতে হবে", "error");
  if (newPin !== confirmPin) return showMessage("দুটি পিন মিলছে না", "error");

  try {
    const authUser = await authReady;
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
    loginForm.classList.remove("hidden");
    recoveryForm.classList.add("hidden");

    document.getElementById("login-mobile").value = recoveryMobile;
  } catch (e) {
    showMessage("রিসেট ব্যর্থ: " + e.message, "error");
  }
});
