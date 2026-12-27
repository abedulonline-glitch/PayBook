# PayBook

> A Bangla-first, mobile-first personal & small-business ledger app with dual-party mirror sync, a hidden "Kaccha" (secret) mode, and wallet-based subscription.

**Status:** 🚧 Under active redevelopment (v1 = as-is documentation, v2 = after fixes)
**Last Updated:** 2026-12-27

---

## 1. Overview

PayBook helps a shop owner or small trader track money **given to** and **received from** customers/suppliers. Its distinguishing features are:

- **Dual-party Mirror Sync** — when A adds B as a party, B automatically gets A as a party; transactions reflect on both sides with reversed direction.
- **Secret Mode (Kaccha / কাঁচা)** — a PIN-protected disguised view where amounts are divided by 100, intended for private/off-book entries.
- **Wallet & Subscription** — users recharge a wallet via UPI and spend it on edit-subscription / monthly plan / partner access.
- **Admin Panel** — a single admin manages global pricing, UPI ID, and approves wallet recharge requests.

Primary language: **Bengali (bn)**. UI is optimized for mobile browsers.

---

## 2. Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML + CSS + ES Modules (no framework, no bundler) |
| Backend / DB | Firebase Firestore (v10.12.0 modular SDK via CDN) |
| Auth | Custom: phone + 6-digit PIN, PBKDF2-SHA256 hashed client-side with per-user salt (⚠ see Security) |
| Image Hosting | ImgBB API (with Base64 fallback in transaction upload) |
| Hosting | Firebase Hosting (`public/` folder) |
| CI/CD | GitHub Actions (`firebase-deploy.yml.txt` → `.github/workflows/`) |
| Offline | `enableIndexedDbPersistence` (deprecated API, still functional) |

No backend server / Cloud Functions at present. All logic runs client-side.

---

## 3. File Structure
