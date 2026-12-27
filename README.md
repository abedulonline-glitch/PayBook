# 📗 PayBook — Master Documentation (README.md)

> **Single Source of Truth** — এই ফাইলটি কপি করলে প্রজেক্টের সম্পূর্ণ জ্ঞান সংরক্ষিত থাকে।
> ফিক্স বা নতুন ফিচারের পর এই ফাইল আপডেট করা **বাধ্যতামূলক**।

| বিষয় | তথ্য |
|---|---|
| App Name | PayBook |
| Repository | `abedulonline-glitch/PayBook` |
| Firebase Project | `paybook-cc6be` |
| Firestore Location | `asia-east1` |
| Hosting | Firebase Hosting (`public/`) + GitHub Actions auto-deploy |
| Tech Stack | Pure HTML + CSS + Vanilla JS (ES Modules) + Firebase v10.12.0 (Firestore) |
| Image Hosting | ImgBB API (fallback: Base64) |
| Documentation Version | 1.0 — Pre-Fix Baseline |
| Last Updated | 2026-12-27 |
| Status | 🟡 In Development (Security & Spec Fixes Pending) |

---

## ১. প্রজেক্ট পরিচিতি

PayBook একটি **ব্যক্তিগত/ক্ষুদ্র ব্যবসার লেজার ও বকেয়া ব্যবস্থাপনা অ্যাপ**। মূল বৈশিষ্ট্য:

- কাস্টমার ও সাপ্লায়ারের হিসাব (Given ↑ লাল / Received ↓ সবুজ)
- দুই পক্ষের মধ্যে **Mirror Sync** — একপক্ষ এন্ট্রি দিলে অন্যপক্ষের ফোনে উল্টো টাইপে (Given↔Received) কন্ট্যাক্ট ও লেনদেন তৈরি হয়
- **Secret Mode (কাঁচা)** — গোপন পিন দিয়ে চালু হয়; অ্যামাউন্ট ÷100 করে দেখায়; নির্দিষ্ট সময় পর অটো-এক্সিট
- **Global Defaulter Network** *(পরিকল্পিত)* — ৩+ বকেয়া হলে স্বয়ংক্রিয় ট্যাগ
- রিপোর্ট (PDF/CSV), WhatsApp শেয়ার, ওয়ালেট (UPI রিচার্জ), অ্যাডমিন প্যানেল

---

## ২. বর্তমান স্ট্যাটাস (Snapshot)

| মডিউল | অবস্থা |
|---|---|
| Auth (Register/Login) | 🟡 আংশিক (AltPhone, Clue, ProfilePic, PIN Recovery, Manager Hire নেই) |
| Ledger (Customer/Supplier) | 🟡 কাজ করছে, কিন্তু কাঁচা ডাটা ফিল্টার বাগ |
| Secret Mode (কাঁচা) | 🟡 আংশিক (÷100 আছে, ২.৫s hold ও অটো-এক্সিট নেই) |
| Mirror Sync | 🟡 আংশিক (sync চলে, রিয়েল-টাইম নয়, রিভিউ বাগ) |
| Defaulter Network | 🔴 সম্পূর্ণ অনুপস্থিত |
| Reports | 🟡 শুধু Business Summary (CSV/প্রিন্ট); Individual PDF ও Public Statement নেই |
| Wallet & Subscription | 🟡 ওয়ালেট রিচার্জ আছে; সাবস্ক্রিপশন সিস্টেম অসম্পূর্ণ |
| Admin Panel | 🟡 কাজ করছে, তবে হার্ডকোডেড পিন `1234` (অনিরাপদ) |
| Settings | 🔴 শুধু Panic Timeout |
| Firestore Security Rules | 🔴 সম্পূর্ণ খোলা (`if true`) — বড় ঝুঁকি |

---

## ৩. টেক স্ট্যাক ও ডিপেন্ডেন্সি

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **Firebase SDK:** `10.12.0` (CDN via gstatic)
  - `firebase-app.js`, `firebase-firestore.js`
- **Font:** Hind Siliguri (Google Fonts)
- **Image Upload:** ImgBB API (`api.imgbb.com`) — ক্লায়েন্ট সাইড, API Key `config.js`-এ
- **PDF/রিপোর্ট:** ব্রাউজার `window.print()` + CSV (কোনো PDF লাইব্রেরি নেই)
- **Auth:** কাস্টম PBKDF2-হ্যাশড PIN (Firebase Auth ব্যবহার হয় না)
- **Deploy:** GitHub Actions → Firebase Hosting

---

## ৪. আর্কিটেকচার (উচ্চ-স্তরের)

~~~
┌─────────────────────────────────────────────────────────┐
│                    Browser (Mobile First)                │
│  index.html → auth.js  ──┐                              │
│  dashboard.html          │                              │
│  ledger.html             │  ES Modules + Firebase SDK   │
│  transaction.html        ├──► firebase-init.js           │
│  wallet.html             │      └─ config.js             │
│  panic.html              │                              │
│  settings.html           │                              │
│  admin.html              │                              │
└──────────────────────────┼──────────────────────────────┘
                           │ HTTPS (Public API Key)
                           ▼
┌─────────────────────────────────────────────────────────┐
│           Cloud Firestore (asia-east1)                   │
│  users/{mobile}            parties/{partyId}             │
│  transactions/{txId}       settings/global               │
│  wallet_requests/{id}      (planned) global_defaulters/  │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│       Firebase Hosting (public/) ◄── GitHub Actions      │
└─────────────────────────────────────────────────────────┘
~~~

**গুরুত্বপূর্ণ:** কোনো ব্যাকএন্ড/Cloud Function নেই। সব লজিক ক্লায়েন্ট সাইড। ফলে Firestore Rules ও ক্লায়েন্ট-সাইড সিক্রেট (যেমন Admin PIN) ঝুঁকিপূর্ণ।

---

## ৫. ফাইল স্ট্রাকচার

~~~
PayBook/
├── firebase.json                  # Hosting config (public: "public")
├── .github/workflows/firebase-deploy.yml   # Auto deploy (main branch)
├── README.md                      # ← এই ফাইল
└── public/
    ├── index.html                 # Login + Signup (এক পেজে টগল)
    ├── dashboard.html             # হোম: ট্যাব, সামারি, পার্টি লিস্ট, রিপোর্ট
    ├── ledger.html                # নির্দিষ্ট পার্টির লেনদেন টাইমলাইন
    ├── transaction.html           # নতুন লেনদেন এন্ট্রি ফর্ম
    ├── wallet.html                # ওয়ালেট রিচার্জ (UPI)
    ├── panic.html                 # Security Unlock (প্যানিক পিন)
    ├── settings.html              # সেটিংস (বর্তমানে শুধু panicTimeout)
    ├── admin.html                 # Admin Panel (হার্ডকোডেড পিন)
    ├── css/
    │   └── style.css              # সম্পূর্ণ UI (Burgundy primary, timeline)
    └── js/
        ├── firebase-init.js       # Firebase app + Firestore + offline persistence
        ├── config.js              # firebaseConfig + IMGBB_API_KEY
        ├── auth.js                # Signup/Login, hashPin, panicPinHash
        ├── dashboard.js           # পার্টি লিস্ট, সামারি, মিরর সিঙ্ক, রিপোর্ট
        ├── ledger.js              # onSnapshot টাইমলাইন, রিভিউ/এডিট/ডিলিট, WhatsApp
        ├── transaction.js         # এন্ট্রি সেভ, ইমেজ কম্প্রেশন + আপলোড
        ├── wallet.js              # UPI deep link, রিচার্জ রিকোয়েস্ট
        ├── panic.js               # প্যানিক পিন ভেরিফাই + সেশন টাইমার
        ├── settings.js            # শুধু panicTimeout আপডেট
        └── admin.js               # গ্লোবাল সেটিংস, wallet_requests অ্যাপ্রুভ
~~~

**নোট:** `dashboard.html`, `ledger.html`, `transaction.html`, `wallet.html`, `admin.html` — প্রতিটির `?v=N` ক্যাশ-বাস্টিং ভার্সন আছে। ফাইল বদলালে `v` বাড়াতে হবে।

---

## ৬. Firestore ডাটা মডেল (Complete Schema)

> ⚠️ এই সেকশনই সবচেয়ে গুরুত্বপূর্ণ। নতুন ফিচার যোগ করার আগে এখানে ফিল্ড যোগ করুন।

### ৬.১ `users/{mobile}` — মূল অ্যাকাউন্ট
ডকুমেন্ট আইডি = ১০-ডিজিট মোবাইল নম্বর।

| ফিল্ড | টাইপ | বর্ণনা |
|---|---|---|
| `mobile` | string | ১০-ডিজিট নম্বর |
| `name` | string | ইউজারের নাম |
| `salt` | string | র‍্যান্ডম UUID (PBKDF2 salt) |
| `pinHash` | string | লগইন PIN-এর PBKDF2 হ্যাশ (base64) |
| `panicPinHash` | string | প্যানিক PIN-এর হ্যাশ |
| `panicQId` | string | সিকিউরিটি প্রশ্নের আইডি (`childhood_friend`, `first_school`, `mother_tongue`, `birth_city`) |
| `panicAHash` | string | সিকিউরিটি উত্তর-এর হ্যাশ |
| `panicTimeout` | int64 | প্যানিক সেশন সময় (সেকেন্ড), ডিফল্ট 60 |
| `language` | string | `"bn"` |
| `createdAt` | timestamp | তৈরি হওয়ার সময় |
| `profilePic` | string *(optional)* | ImgBB URL (কোডে ব্যবহৃত) |
| `walletBalance` | number *(optional)* | ওয়ালেট ব্যালেন্স (কোডে ব্যবহৃত) |
| `editSubValidUntil` | timestamp *(optional)* | এডিট সাবস্ক্রিপশনের মেয়াদ (কোডে চেক হয়, কিন্তু কোথাও সেট হয় না) |
| `altPhone` | string *(planned)* | বিকল্প ফোন (পিন রিকভারি) |
| `clue` | string *(planned)* | রিকভারি ক্লু |
| `role` | string *(planned)* | `user` / `manager` |
| `ownerMobile` | string *(planned)* | ম্যানেজারের ক্ষেত্রে অ্যাডমিনের নম্বর |

### ৬.২ `parties/{partyId}` — কন্ট্যাক্ট (Customer/Supplier)

| ফিল্ড | টাইপ | বর্ণনা |
|---|---|---|
| `ownerMobile` | string | যার লেজারে পার্টি — মালিকের নম্বর |
| `name` | string | পার্টির নাম |
| `mobile` | string | পার্টির ১০-ডিজিট নম্বর |
| `partyType` | string | `"customer"` / `"supplier"` |
| `profilePic` | string *(optional)* | ImgBB URL |
| `isAutoSynced` | boolean *(optional)* | Mirror Sync-এ স্বয়ংক্রিয়ভাবে তৈরি হলে `true` |
| `createdAt` | timestamp | তৈরি সময় |

### ৬.৩ `transactions/{txId}` — লেনদেন

| ফিল্ড | টাইপ | বর্ণনা |
|---|---|---|
| `ownerMobile` | string | মালিকের নম্বর |
| `partyId` | string | কোন পার্টির সাথে |
| `counterpartyMobile` | string | অপর পক্ষের নম্বর |
| `direction` | string | `"given"` (↑ লাল) / `"received"` (↓ সবুজ) |
| `accountType` | string | `"paka"` / `"kacha"` |
| `visibleAmount` | int64/number | ইনপুট দেওয়া অ্যামাউন্ট (কাঁচা হলে ÷100 করে দেখায়) |
| `note` | string | নোট |
| `date` | timestamp | লেনদেনের তারিখ |
| `imageUrls` | array<string> | ImgBB URL-এর অ্যারে (fallback: Base64 data URI) |
| `isUploadingImages` | boolean | আপলোড চলমান কিনা |
| `isDeleted` | boolean | সফট-ডিলিট |
| `isMirrored` | boolean | Mirror Sync-এ তৈরি ডকুমেন্ট হলে `true` |
| `originalTxId` | string *(only mirrors)* | মূল ট্রানজেকশনের আইডি |
| `status` | string | `"pending"` / `"approved"` / `"rejected"` |
| `rejectReason` | string | রিজেক্টের কারণ |
| `verifiedBy` | array<string> | ভেরিফাই করা ইউজার (এখনো populate হয় না) |
| `deletedBy` | array<string> | ডিলিট করা ইউজার (এখনো populate হয় না) |
| `nextCollectionDate` | timestamp *(planned)* | পরবর্তী কালেকশনের তারিখ — **এখনো কোডে নেই** |
| `overdue` | boolean *(planned)* | Defaulter Network-এর জন্য |

**Mirror ডকুমেন্টের আইডি কনভেনশন:** `mirror_{originalTxId}_{receiverMobile}`

### ৬.৪ `settings/global` — অ্যাপ গ্লোবাল কনফিগ

| ফিল্ড | টাইপ | বর্ণনা |
|---|---|---|
| `adminPhone` | string | অ্যাডমিনের নম্বর |
| `adminUpi` | string | পেমেন্ট UPI |
| `adminWhatsapp` | string | অ্যাডমিন WhatsApp |
| `editSubPrice` | int64 | এডিট সাবস্ক্রিপশন মূল্য (₹/মাস) |
| `monthlySubPrice` | int64 | মাসিক সাবস্ক্রিপশন মূল্য (₹) |
| `partnerAccessPrice` | int64 | পার্টনার অ্যাক্সেস মূল্য (₹) |

### ৬.৫ `wallet_requests/{reqId}` — ওয়ালেট রিচার্জ অনুরোধ

| ফিল্ড | টাইপ | বর্ণনা |
|---|---|---|
| `userMobile` | string | অনুরোধকারীর নম্বর |
| `amount` | number | টাকার পরিমাণ |
| `utr` | string | UTR/Transaction ID |
| `screenshotUrl` | string | ImgBB স্ক্রিনশট URL |
| `status` | string | `"pending"` / `"approved"` / `"rejected"` |
| `date` | timestamp | অনুরোধের সময় |

### ৬.৬ `global_defaulters/{phone}` *(planned)*

| ফিল্ড | টাইপ | বর্ণনা |
|---|---|---|
| `phone` | string | ডিফল্টারের নম্বর |
| `name` | string | নাম |
| `totalOutstanding` | number | মোট বকেয়া |
| `evidenceNotes` | array<string> | শেষ ৩টি নোট |
| `taggedAt` | timestamp | ট্যাগ করার সময় |
| `taggedBy` | string | `"auto"` / `admin mobile` |

---

## ৭. Auth ও নিরাপত্তা মডেল (বর্তমান)

### ৭.১ লগইন/সাইনআপ ফ্লো
1. সাইনআপ: `mobile` (১০ ডিজিট) + `name` + `pin` (৬ ডিজিট) + `panicPin` (৬ ডিজিট) + security Q/A
2. `salt = crypto.randomUUID()` তৈরি হয়
3. `PBKDF2(pin, salt, 100000 iterations, SHA-256)` → base64 → `pinHash`
4. `localStorage.setItem("paybook_mobile", mobile)` → `dashboard.html`
5. লগইন: `users/{mobile}` থেকে `salt` এনে একই হ্যাশ মিলিয়ে দেখা

### ৭.২ প্যানিক (কাঁচা) মোড
- `panic.html` → প্যানিক পিন দিয়ে `panicPinHash` মিলিয়ে `sessionStorage.setItem("panic_unlock_until", Date.now() + panicTimeout*1000)`
- বর্তমানে ট্রিগার: ড্যাশবোর্ড লোগোতে **ডাবল-ট্যাপ**
- স্পেক্স অনুযায়ী হওয়া উচিত: হেডারের **₹ ব্যালেন্সে ২.৫ সেকেন্ড hold**

### ৭.৩ নিরাপত্তা ঝুঁকি (গুরুত্বপূর্ণ)
- ❌ **Firestore Rules:** `allow read, write: if true` — সব ডাটা উন্মুক্ত
- ❌ **Admin PIN:** `admin.js`-এ `const ADMIN_PIN = "1234"` হার্ডকোডেড (সোর্স দেখলেই দেখা যায়)
- ❌ **কোনো Firebase Auth নেই:** Rules দিয়ে user-based access control করা যাচ্ছে না
- ❌ **ImgBB API Key:** ক্লায়েন্ট সাইডে পাবলিক (abuse সম্ভব)
- ⚠️ Firebase config পাবলিক থাকা স্বাভাবিক, তবে Rules না থাকলে বিপদ

**সুপারিশ (রোডম্যাপের ধাপ A):** Firebase App Check + কঠোর Rules, অথবা Cloud Function প্রক্সি, অথবা Anonymous/Custom Auth + Custom Claims।

---

## ৮. ফিচার ডকুমেন্টেশন (বর্তমান আচরণ)

### ৮.১ ড্যাশবোর্ড (`dashboard.html/js`)
- Customer/Supplier ট্যাব
- সামারি: মোট Received ও Given (শুধু পাকা, নরমাল মোডে; প্যানিক মোডে শুধু কাঁচা)
- পার্টি লিস্ট (নাম, টাইপ, ব্যালেন্স)
- `+` বাটনে নতুন পার্টি যোগ (নাম + ১০ ডিজিট মোবাইল; ডুপ্লিকেট ও নিজের নম্বর ব্লক)
- হেডার: ওয়ালেট ব্যালেন্স (ক্লিক→wallet.html), CSV ডাউনলোড, PDF প্রিন্ট, প্রোফাইল ছবি (ক্লিক→আপলোড), লগআউট
- লোগো ডাবল-ট্যাপ → `panic.html`
- `syncCrossPartyData()` — পেজ লোডে অন্য পক্ষের পার্টি ও লেনদেন মিরর করে

### ৮.২ লেজার (`ledger.html/js`)
- `onSnapshot` দিয়ে রিয়েল-টাইম টাইমলাইন
- Given → ডানে (লাল), Received → বামে (সবুজ)
- ছবি ক্লিক → ফুল স্ক্রিন ভিউয়ার (swipe সাপোর্ট)
- প্রোফাইল মোডাল: নাম/ফোন এডিট, ছবি পরিবর্তন, ছবি জুম
- লেনদেন অ্যাকশন:
  - Creator: rejected হলে ✏️ Edit (শুধু amount), pending না হলে 🗑️ Delete
  - Recipient: pending হলে 👁️ Review (Approve/Reject) — শুধু `editSubValidUntil` অ্যাক্টিভ থাকলে
  - WhatsApp শেয়ার (🟢) — পুরো লেজার টেবিল পাঠায়
- বাগ: `accountType` ফিল্টার নেই → নরমাল মোডেও কাঁচা লেনদেন দেখায়

### ৮.৩ নতুন লেনদেন (`transaction.html/js`)
- URL প্যারাম: `partyId`, `name`, `type` (given/received), `accountType` (paka/kacha)
- তারিখ ডিফল্ট আজ
- ছবি: ক্যামেরা বা গ্যালারি (একাধিক), ক্লায়েন্টে ৮০০px/০.৭ JPEG কম্প্রেশন
- আপলোড: ImgBB (৫ সেকেন্ড টাইমআউট) → ব্যর্থ হলে Base64 fallback
- পাকা মোডে ছবি বাধ্যতামূলক; কাঁচা মোডে প্যানিক পিন লাগে
- সেভ: `status: "pending"`, `isMirrored: false`

### ৮.৪ ওয়ালেট (`wallet.html/js`)
- ব্যালেন্স প্রদর্শন, UPI আইডি (settings থেকে), QR (`img/qr.png` — না থাকলে হাইড)
- UPI Deep Link (`upi://pay?...`) → ২ সেকেন্ড পর প্রুফ সেকশন দেখায়
- UTR + স্ক্রিনশট (ImgBB) → `wallet_requests` এ pending
- অ্যাডমিন Approve করলে `walletBalance` increment হয়

### ৮.৫ অ্যাডমিন (`admin.html/js`)
- লগইন: হার্ডকোডেড `1234`
- Global settings এডিট (UPI, WhatsApp, ৩টি প্রাইস)
- Pending `wallet_requests` লিস্ট → Approve (ব্যালেন্স বাড়ায়) / Reject

### ৮.৬ প্যানিক (`panic.html/js`)
- ৬ ডিজিট প্যানিক পিন ইনপুট → হ্যাশ মিলিয়ে সেশন আনলক

### ৮.৭ সেটিংস (`settings.html/js`)
- শুধু `panicTimeout` (১৫–৩০০ সেকেন্ড) পরিবর্তন

---

## ৯. Secret Mode (কাঁচা) — বর্তমান লজিক

- `sessionStorage.panic_unlock_until` টাইমস্ট্যাম্প দিয়ে চেক
- ড্যাশবোর্ড সামারি: প্যানিক মোডে শুধু `kacha`, নরমালে শুধু `paka`
- `amount ÷ 100` করে দেখায় (UI-তে)
- প্যানিক ইন্ডিকেটর: লাল ব্লিংকিং বার, ক্লিক করলে এক্সিট
- ⚠️ লেজারে ফিল্টার নেই (লিক)
- ⚠️ অটো-এক্সিট টাইমার নেই (পেজ রিলোড না করা পর্যন্ত সক্রিয় থাকে)
- ⚠️ রিপোর্টে ÷100 হয় না (UI ও রিপোর্টে হিসাব আলাদা)

---

## ১০. Mirror Sync — বর্তমান লজিক

`dashboard.js → syncCrossPartyData()`:
1. `parties`-এ `where("mobile","==",mobile)` → যে পার্টিগুলো আমাকে যোগ করেছে
2. প্রতিটির `ownerMobile`-এর বিপরীতে আমার `parties` খোঁজা; না থাকলে উল্টো `partyType` দিয়ে তৈরি (নাম = ফোন নম্বর!)
3. সেই owner-এর সব `transactions` এনে যেগুলোতে `counterpartyMobile === mobile` এবং `!isMirrored`, সেগুলোর মিরর ডক বানায় (`direction` উল্টে, `originalTxId` সেট করে)
4. Approve/Reject করলে `originalTxId == txId` কোয়েরি দিয়ে মিরর আপডেট করে

**সীমাবদ্ধতা:**
- শুধু ড্যাশবোর্ড লোডে চলে (রিয়েল-টাইম নয়)
- মিরর পার্টির নাম আসল নাম নয়, মোবাইল নম্বর
- মিরর ডক রিভিউ করলে `originalTxId` mismatch-এ মূল ডক আপডেট হয় না (বাগ)
- `verifiedBy[]` populate হয় না; "ব্লিংকিং 👁️" নেই (স্ট্যাটিক বাটন)

---

## ১১. বর্তমান Bug ও Issue তালিকা

### 🔴 Critical
| # | Issue | ফাইল |
|---|---|---|
| C1 | Firestore Rules সম্পূর্ণ খোলা | Firebase Console |
| C2 | Admin PIN `1234` হার্ডকোডেড | `admin.js` |
| C3 | Ledger-এ `accountType` ফিল্টার নেই → কাঁচা ডাটা লিক | `ledger.js` |
| C4 | Mirror ডক রিভিউ/এডিট/ডিলিটে মূল ডক আপডেট হয় না | `ledger.js` |
| C5 | প্যানিক অটো-এক্সিট টাইমার নেই | `dashboard.js` |
| C6 | প্যানিক ট্রিগার স্পেক্সের সাথে অমিল (ডাবল-ট্যাপ vs ২.৫s hold) | `dashboard.js` |

### 🟠 Major
| # | Issue | ফাইল |
|---|---|---|
| M1 | Mirror Sync রিয়েল-টাইম নয়; পার্টির নাম = মোবাইল নম্বর | `dashboard.js` |
| M2 | রিপোর্টে কাঁচা ÷100 হচ্ছে না | `dashboard.js` |
| M3 | `editSubValidUntil` কোথাও সেট হয় না → সাবস্ক্রিপশন গেট অকার্যকর | সব |
| M4 | `verifiedBy`/`deletedBy` populate হয় না; ব্লিংকিং 👁️ নেই | `ledger.js` |
| M5 | `transaction.js`-এ কাঁচা মোডের UI টেক্সট ভুল (পাকা লেখা) | `transaction.js` |
| M6 | `hashPin`/PBKDF2 কোড ৫ ফাইলে ডুপ্লিকেট | সব |
| M7 | `wallet.js` — UPI deep link-এর ২ সেকেন্ড টাইমার নির্ভরযোগ্য নয় | `wallet.js` |
| M8 | `nextCollectionDate` ফিল্ড অনুপস্থিত | `transaction.js` |

### 🟡 Minor
| # | Issue | ফাইল |
|---|---|---|
| m1 | `enableIndexedDbPersistence` deprecated (v10.12) | `firebase-init.js` |
| m2 | লোগো ডাবল-ট্যাপ ট্রিগার আবিষ্কারযোগ্য নয় | `dashboard.js` |
| m3 | Editar transaction শুধু rejected-এ, শুধু amount | `ledger.js` |
| m4 | `dashboard.html`-এর "উভয়" বাটনের `switchAccountType` খালি | `dashboard.js` |

---

## ১২. স্পেক্স vs বাস্তবায়ন চেকলিস্ট

### 🔐 Auth
- [x] Register (Name + Phone + PIN)
- [ ] Register-এ AltPhone + Clue + ProfilePic
- [x] Login (Phone + PIN)
- [ ] PIN-based routing (Admin/Manager/User)
- [ ] Manager Hire (নিজের PIN, admin data access)
- [ ] 3-Step PIN Recovery (Phone → Clue+AltPhone → New PIN)
- [ ] Change PIN

### 📒 Ledger
- [x] Customer/Supplier ট্যাব
- [x] Given/Received এন্ট্রি
- [x] Notes + Bill Images
- [ ] Next Collection Date
- [x] Edit/Delete/Verify (আংশিক)
- [ ] History (পূর্ণ)
- [ ] WhatsApp per-transaction share (এখন শুধু পুরো লেজার)

### 🔒 Secret Mode
- [ ] 2.5s hold on ₹ → PIN → activate
- [x] Amount ÷ 100 display
- [ ] 60s auto-exit
- [ ] Separate balance/tx view (Ledger-এ ফিল্টার নেই)

### 🌐 Mirror Sync
- [x] Add করলে mirror contact তৈরি
- [x] Reverse type (Given↔Received)
- [ ] Verification 👁️ blinking eye
- [x] onSnapshot (নিজের ledger-এ)
- [ ] onSnapshot (মিরর সিঙ্কে)

### 🚨 Global Defaulter Network
- [ ] Auto-tag: 3+ overdue
- [ ] Manual shield toggle (bal > 0)
- [ ] `global_defaulters/{phone}` কালেকশন
- [ ] Evidence: last 3 tx notes + total outstanding

### 📄 Reports
- [ ] Individual Ledger PDF (pakka/kaccha split)
- [x] Business Summary PDF (প্রিন্ট/CSV)
- [ ] Public Statement (WhatsApp link viewer)
- [ ] WhatsApp per-tx share

### ⚙️ Settings
- [ ] Manager management
- [ ] Change PIN
- [ ] Transfer Account
- [ ] Admin Profile Edit (name/pic/phone)
- [x] Logout

---

## ১৩. Roadmap (ধাপে ধাপে ফিক্স)

### ধাপ A — আর্কিটেকচার ও সিকিউরিটি (সর্বোচ্চ প্রায়োরিটি)
1. Firestore Security Rules কঠোর করা (App Check/Auth মডেল ঠিক করে)
2. Admin অথেন্টিকেশন ঠিক করা (হার্ডকোড পিন বাদ)
3. শেয়ার্ড `js/crypto-utils.js` (hashPin এক জায়গায়)
4. `panic_unlock` গ্লোবাল টাইমার + অটো-এক্সিট
5. Ledger-এ `accountType` ফিল্টার

### ধাপ B — Auth সম্পূর্ণকরণ
1. Register-এ AltPhone + Clue + ProfilePic
2. 3-Step PIN Recovery পেজ/ফ্লো
3. Role/Manager রাউটিং (`role`, `ownerMobile` ফিল্ড)
4. Change PIN

### ধাপ C — Ledger ও Secret Mode
1. ২.৫s hold on ₹ ট্রিগার
2. ৬০s অটো-এক্সিট + কাউন্টডাউন
3. Next Collection Date ফিল্ড + UI
4. per-tx WhatsApp share
5. Mirror রিভিউ বাগ ফিক্স, ব্লিংকিং 👁️
6. Mirror Sync-এ রিয়েল-টাইম + আসল নাম

### ধাপ D — Defaulter Network
1. overdue ক্যালকুলেশন (nextCollectionDate ভিত্তিতে)
2. `global_defaulters` কালেকশন
3. শিল্ড টগল + এভিডেন্স ভিউ

### ধাপ E — Wallet ও Subscription
1. ওয়ালেট থেকে সাবস্ক্রিপশন কেনা (editSubValidUntil সেট)
2. Monthly/Partner access লজিক
3. অ্যাডমিন অ্যাপ্রুভাল ফ্লো সংযোগ

### ধাপ F — Reports ও Public Statement
1. Individual Ledger PDF (পাকা/কাঁচা আলাদা)
2. Business Summary PDF (ঠিক ÷100 হিসাবসহ)
3. Public Statement পেজ (read-only লিংক)

### ধাপ G — Settings/Admin ও ডকুমেন্টেশন
1. Manager management, Transfer Account, Profile Edit
2. README আপডেট + Changelog
3. ফাইনাল ডিপ্লয় + রিগ্রেশন টেস্ট

---

## ১৪. Setup ও Deployment

### ১৪.১ লোকাল ডেভেলপমেন্ট
~~~bash
git clone https://github.com/abedulonline-glitch/PayBook.git
cd PayBook
# Firebase CLI (একবার)
npm install -g firebase-tools
firebase login
firebase use paybook-cc6be
# লোকাল সার্ভ (Firebase Emulators বা যেকোনো static server)
firebase serve --only hosting
# অথবা
npx serve public
~~~

### ১৪.২ কনফিগারেশন
- `public/js/config.js` → `firebaseConfig` + `IMGBB_API_KEY`
- Firebase Console → Project Settings → Web App থেকে কনফিগ
- Firestore Rules: `firebase deploy --only firestore:rules`

### ১৪.৩ ডিপ্লয়মেন্ট (GitHub Actions)
`main` ব্রাঞ্চে push করলেই `.github/workflows/firebase-deploy.yml` চলে।
প্রয়োজনীয় GitHub Secrets:
- `FIREBASE_SERVICE_ACCOUNT` — service account JSON
- `FIREBASE_PROJECT_ID` — `paybook-cc6be`
- `GITHUB_TOKEN` — অটো-প্রদত্ত

ম্যানুয়াল ডিপ্লয়:
~~~bash
firebase deploy --only hosting
~~~

---

## ১৫. নতুন ডেভেলপারের জন্য নিয়ম (Contributing Rules)

1. **নতুন Firestore ফিল্ড যোগ করলে** → সেকশন ৬-এ টেবিলে যোগ করুন।
2. **নতুন ফিচার যোগ করলে** → সেকশন ৮-এ আচরণ লিখুন + সেকশন ১২ চেকলিস্টে টিক দিন।
3. **বাগ ফিক্স করলে** → সেকশন ১১ থেকে সরান + Changelog-এ যোগ করুন।
4. **HTML/JS বদলালে** → HTML-এর `?v=N` বাড়ান (ক্যাশ বাস্টিং)।
5. **কোনো ফিচার মুছলে** → README থেকে সরান, চুপচাপ রাখবেন না।
6. **সিক্রেট/কী** → `config.js`-এ (পাবলিক Firebase config স্বাভাবিক; তবু Rules না থাকলে বিপদ)।
7. **কমিট মেসেজ:** `feat: ...`, `fix: ...`, `docs: ...` ফরম্যাট ব্যবহার করুন।
8. **কোড ডুপ্লিকেশন এড়ান** — শেয়ার্ড মডিউল (`js/crypto-utils.js` ইত্যাদি) বানান।

---

## ১৬. চলমান কাজ ও অমাপ্ত সিদ্ধান্ত (Pending Decisions)

> নতুন চ্যাট/ডেভেলপার এই সেকশন পড়ে যেখানে থেমেছিলাম সেখান থেকে শুরু করতে পারবেন।

ফিক্স শুরুর আগে এই ৭টি প্রশ্নের উত্তর দরকার:

1. **কাঁচা ÷100 লজিক:** ইউজার 500 লিখবে আর স্ক্রিনে 5 দেখাবে? নাকি 5 লিখলে 500 সেভ হবে? রিপোর্ট/WhatsApp-এ কোনটা যাবে?
2. **প্যানিক ট্রিগার:** ₹-এ ২.৫s hold প্রধান ট্রিগার? লোগো ডাবল-ট্যাপ রাখবেন?
3. **Mirror Sync:** অনুমতি ছাড়াই সব মিরর হবে? পার্টির নাম `users/{phone}` থেকে আনবেন?
4. **Wallet/Subscription:** ওয়ালেট থেকে সাবস্ক্রিপশন কেনা যাবে? তিন প্রাইসের সুবিধা কী কী?
5. **Manager Hire:** ম্যানেজার নিজের নম্বর+PIN-এ লগইন করে অ্যাডমিনের ডাটা দেখবে? অনুমতি কে দেবে/রিভোক করবে?
6. **Defaulter Network:** "3+ overdue" মানে কী? লিস্ট সবার জন্য উন্মুক্ত? ভুল ট্যাগ রিমুভের অধিকার কার?
7. **Public Statement:** read-only পাবলিক নাকি টোকেন-প্রোটেক্টেড? শুধু পাকা নাকি কাঁচাও?

---

## ১৭. Changelog

### v0.1.0 — Pre-Fix Baseline (2026-12-27)
- README.md প্রথমবার তৈরি (ডকুমেন্টেশন বেসলাইন)
- বর্তমান কোড ও ডাটাবেস স্ট্রাকচার ডকুমেন্ট করা হলো
- বাগ ও স্পেক্স-গ্যাপ তালিকাভুক্ত করা হলো
- ফিক্স কাজ এখনো শুরু হয়নি

*(পরবর্তী প্রতিটি ফিক্সের পর এখানে তারিখ + পরিবর্তন যোগ করুন)*

---

## ১৮. লাইসেন্স ও যোগাযোগ

- **মালিক:** `abedulonline-glitch` (GitHub)
- **প্রজেক্ট:** PayBook — ব্যক্তিগত লেজার অ্যাপ
- **সাপোর্ট:** GitHub Issues ব্যবহার করুন

---

> 📌 **মনে রাখুন:** এই README.md-ই প্রজেক্টের মাস্টার ডকুমেন্ট। কোনো ফিচার/বাগ/স্ট্রাকচার বদলালে এখানে আপডেট না করলে ভবিষ্যতে একই সমস্যা ফিরে আসবে।
