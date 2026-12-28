<div align="center">

<img src="assets/mantaff-logo-v2.png" alt="MANTAFF Logo" width="210" />

# Deteksi Ngantuk (Sleep Detector)

**Aplikasi Web Progresif (PWA) mobile-first untuk memantau tanda-tanda kantuk dan kelelahan secara *real-time* langsung dari kamera browser.**

![React](https://img.shields.io/badge/React-18.3-0180E3?style=for-the-badge&logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.0-001B3E?style=for-the-badge&logo=vite&logoColor=00AFF8)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-00AFF8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18.11%2B%20%2F%2020_LTS-001B3E?style=for-the-badge&logo=node.js&logoColor=FD9D02)
![Express](https://img.shields.io/badge/Express-4.21-FD6003?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13%2B-0043AB?style=for-the-badge&logo=postgresql&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Face_Landmarker-FD9D02?style=for-the-badge)
![License: MIT](https://img.shields.io/badge/License-MIT-001B3E?style=for-the-badge)

</div>

---

## Tentang Proyek

**Deteksi Ngantuk** membantu pengendara, pekerja shift malam, dan operator mendapatkan peringatan dini sebelum terjadi *microsleep*. Seluruh deteksi wajah dijalankan secara lokal di browser menggunakan **MediaPipe Face Landmarker**, sehingga **video mentah kamera tidak pernah dikirim atau disimpan ke server**. Hanya metadata numerik dan log kejadian kantuk yang disinkronkan secara *real-time* melalui **WebSocket** ke backend **Node.js** dan disimpan ke **PostgreSQL**.

---

## Fitur Utama

- **Deteksi Wajah Real-Time (Client-Side):** Menghitung **EAR** (*Eye Aspect Ratio*), **MAR** (*Mouth Aspect Ratio*), **PERCLOS**, dan posisi kepala (*head nod / pitch*).
- **Peringatan Bertingkat:** Alarm audio (`siren`, `beep`, `chime`), peringatan visual layar kontras tinggi, serta getaran perangkat (*haptic feedback*).
- **Kalibrasi & Sensitivitas:** Kalibrasi ukuran mata normal pengguna dengan pilihan sensitivitas (`low`, `medium`, `high`).
- **Sinkronisasi Real-Time & Offline Queue:** Event sesi dikirim via **WebSocket** (`/ws`). Saat koneksi terputus, data disimpan sementara di antrean lokal dan disinkronkan otomatis lewat `POST /api/sessions/sync` ketika kembali online.
- **Riwayat Sesi & Autentikasi JWT:** Registrasi/login aman dengan `bcryptjs` + JWT, manajemen pengaturan per pengguna, dan riwayat sesi pemantauan di PostgreSQL.
- **PWA & Mobile-First:** Antarmuka mode gelap ramah malam, navigasi bawah ramah ibu jari, *Screen Wake Lock* agar layar tetap menyala, dan dapat diinstal ke *home screen*.

---

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, `lucide-react`, `vite-plugin-pwa` |
| **Deteksi Wajah** | `@mediapipe/tasks-vision` (Face Landmarker + WASM) |
| **Backend** | Node.js (ESM), Express 4, `ws` (WebSocket), `zod`, `helmet`, `cors` |
| **Autentikasi** | `jsonwebtoken` (JWT) & `bcryptjs` |
| **Database** | PostgreSQL 13+ (`pg`) |
| **Testing** | Node.js built-in test runner (`node --test`) |

---

## Arsitektur Sistem

```mermaid
flowchart LR
    A["Kamera Perangkat\n(getUserMedia)"] --> B["MediaPipe\nFace Landmarker"]
    B --> C["PWA Client\nReact + Vite (:5173)"]
    C -->|"REST /api & WS /ws"| D["Backend Server\nExpress + ws (:4000)"]
    D --> E["PostgreSQL 13+\nUsers, Sessions & Events"]
```

---

## Struktur Proyek

```text
sleep-detector/
├── assets/
│   └── mantaff-logo-v2.png   # Logo header dokumentasi
├── client/                   # Frontend React + Vite + Tailwind CSS + PWA (port 5173)
│   ├── src/
│   │   ├── components/       # UI kamera, alert, kalibrasi, telemetri, navigasi
│   │   ├── hooks/            # FaceMesh, alarm, kamera, wake lock, WebSocket
│   │   ├── pages/            # Auth, Monitor, History, Settings
│   │   ├── services/         # REST API client & offline queue
│   │   └── utils/            # Kalkulator EAR/MAR & formatter
│   └── tests/                # Unit test frontend
└── server/                   # Backend Express + WebSocket + PostgreSQL (port 4000)
    ├── .env.example          # Template konfigurasi environment
    ├── src/
    │   ├── config/           # Environment & PostgreSQL pool
    │   ├── db/               # Script migrasi & file SQL (001_init.sql)
    │   ├── middleware/       # Autentikasi JWT & error handler
    │   ├── routes/           # Auth, settings, dan sessions endpoints
    │   └── ws/               # Server WebSocket real-time
    └── tests/                # Integration test backend
```

---

## Panduan Instalasi Cepat

> Untuk versi PDF A4 lengkap dengan desain visual & troubleshooting, unduh **[PANDUAN.pdf](PANDUAN.pdf)**.

### Prasyarat
- **Node.js** `18.11+` (disarankan **20 LTS**)
- **PostgreSQL** `13+` (diperlukan untuk `gen_random_uuid()`)
- Browser modern dengan akses kamera & koneksi internet saat pemuatan pertama model MediaPipe CDN

### 1. Buat Database PostgreSQL

```bash
createdb -U postgres deteksingantuk
```

### 2. Jalankan Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env   # Edit DATABASE_URL & JWT_SECRET
npm run migrate
npm run dev
```

Verifikasi koneksi server dan database:

```bash
curl http://localhost:4000/api/health
# {"status":"ok","db":"connected"}
```

#### Variabel Environment (`server/.env`)

| Variabel | Wajib | Default | Keterangan |
| --- | :---: | --- | --- |
| `PORT` | Tidak | `4000` | Port HTTP & WebSocket backend |
| `DATABASE_URL` | **Ya** | — | Connection string PostgreSQL |
| `JWT_SECRET` | **Ya** | — | Secret acak panjang untuk JWT |
| `CORS_ORIGIN` | Tidak | `http://localhost:5173` | Origin frontend yang diizinkan (pisahkan koma jika lebih dari satu) |

### 3. Jalankan Frontend (`client/`)

Buka terminal baru:

```bash
cd client
npm install
npm run dev
```

Akses aplikasi di **http://localhost:5173**. Vite otomatis mem-proxy `/api` → `http://localhost:4000` dan `/ws` → `ws://localhost:4000`.

> **Tidak ada akun default / seed.** Saat pertama kali membuka aplikasi, pilih tab **Daftar** untuk membuat akun baru (nama min. 2 karakter, email valid, kata sandi min. 6 karakter).

> **Catatan Penggunaan di Ponsel:** Akses kamera (`getUserMedia`) dan instalasi PWA mewajibkan *secure context* (`http://localhost` atau **HTTPS**). Gunakan HTTPS saat mengakses dari perangkat mobile di jaringan LAN atau produksi.

---

## Daftar Endpoint API & WebSocket

### REST API

| Method | Endpoint | Auth | Deskripsi |
| --- | --- | :---: | --- |
| `GET` | `/api/health` | Tidak | Cek status server & koneksi database |
| `POST` | `/api/auth/register` | Tidak | Registrasi akun baru |
| `POST` | `/api/auth/login` | Tidak | Login & mendapatkan token JWT |
| `GET` | `/api/auth/me` | JWT | Profil pengguna saat ini |
| `GET` | `/api/settings` | JWT | Ambil pengaturan ambang deteksi & alarm |
| `PUT` | `/api/settings` | JWT | Perbarui pengaturan deteksi & alarm |
| `GET` | `/api/sessions` | JWT | Daftar riwayat sesi pemantauan (maks. 50 terbaru) |
| `GET` | `/api/sessions/:id` | JWT | Detail sesi beserta log event (maks. 200 event) |
| `POST` | `/api/sessions/sync` | JWT | Sinkronisasi antrean sesi & event dari mode offline |

### WebSocket (`/ws?token=<JWT>`)

Tipe pesan yang didukung: `SESSION_START`, `HEARTBEAT`, `DROWSINESS_ALERT`, `YAWN_DETECTED`, `HEAD_NOD`, dan `SESSION_END`.

---

## Pengujian & Build Produksi

```bash
# Unit test frontend (tanpa database)
cd client && npm test

# Integration test backend (butuh PostgreSQL termigrasi & server/.env valid)
cd server && npm test

# Build produksi frontend (output: client/dist/)
cd client && npm run build
```

---

## Lisensi

Proyek ini dirilis di bawah lisensi **[MIT License](LICENSE)**.

---

## Creator & Kontak

Dibuat oleh **Abdullah** — **MANTAFF** (*Learn | Grow | Earn | Impact*)

- **Kontak (WhatsApp saja):** [+62 812-1122-1792](https://wa.me/6281211221792) (`081211221792`)
- **Instagram / YouTube / TikTok / Threads:** `@bangdoelai`

---

<div align="center">
  <sub>© 2026 Abdullah · MANTAFF — Built for safer journeys and focused shifts.</sub>
</div>
