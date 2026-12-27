import { db, authReady } from "./firebase-init.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { verifyPin } from "./crypto-utils.js";

const mobile = localStorage.getItem("paybook_mobile");
if (!mobile) window.location.href = "index.html";

document.getElementById("unlock-btn").addEventListener("click", async () => {
  const pin = document.getElementById("panic-pin").value;
  const errEl = document.getElementById("panic-error");
  errEl.innerText = "";

  if (pin.length !== 6) { errEl.innerText = "৬-ডিজিটের পিন দিন"; return; }

  try {
    await authReady;
    const snap = await getDoc(doc(db, "users", mobile));
    const user = snap.data();

    const ok = await verifyPin(pin, user.salt, user.panicPinHash);
    if (!ok) {
      errEl.innerText = "ভুল পিন!";
      document.getElementById("panic-pin").value = "";
      return;
    }

    const timeout = user.panicTimeout || 60;
    sessionStorage.setItem("panic_unlock_until", Date.now() + timeout * 1000);
    window.location.href = "dashboard.html";
  } catch (err) {
    errEl.innerText = "সমস্যা: " + err.message;
  }
});

document.getElementById("cancel-btn").addEventListener("click", () => {
  window.location.href = "dashboard.html";
});
