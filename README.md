# Web App Orchestrator

<p align="center">
  <strong>Desktop Application Modern untuk Windows 11 — Orchestrator Multi-PHP & Multi-Web Application Simultan dengan Auto PHP Detection, Dynamic Port Allocation, 1-Click HTTPS Tunneling, dan Background Daemons Management.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Windows%2011%20%7C%2010-0078D4?logo=windows&logoColor=white" alt="Platform" />
  <img src="https://img.shields.io/badge/Electron-v34-47848F?logo=electron&logoColor=white" alt="Electron" />
  <img src="https://img.shields.io/badge/React-v19-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-v5-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/TailwindCSS-v3-38B2AC?logo=tailwindcss&logoColor=white" alt="TailwindCSS" />
  <img src="https://img.shields.io/badge/License-MIT-green.svg" alt="License" />
</p>

---

## 🌟 Fitur Utama

### 1. 🌐 1-Click Localhost Tunneling & QR Code (Mobile Testing & Webhook)
- **1-Klik Bagikan ke URL HTTPS Publik**: Bagikan aplikasi lokal ke domain publik terenkripsi SSL gratis tanpa perlu setting router, port-forwarding, atau registrasi akun.
- **Otomatis Build Frontend Assets**: Secara otomatis menjalankan `npm run build` saat tunnel dimulai untuk mencegah error CORS dan Mixed Content di browser mobile.
- **QR Code untuk Mobile Testing**: Scan langsung QR Code dengan kamera HP (Android/iOS) untuk uji coba tampilan responsive, formulir, atau flow aplikasi nyata.
- **Webhook Payment Gateway Ready**: Sangat ideal untuk testing callback/webhook dari payment gateway (*Midtrans, Xendit, Tripay, Duitku, Stripe, dll*).
- **Fitur Ganti URL (Re-roll Cloud Node)**: 1-klik ganti URL jika node cloud tunnel mengalami *502 Bad Gateway*.
- **Auto-Lifecycle Cleanup**: Otomatis menutup tunnel publik saat server lokal dihentikan (*Stop*).

### 2. ⚡ Multi-Application Runner Simultan
- Jalankan 1, 2, atau puluhan aplikasi PHP & Laravel secara bersamaan tanpa bentrok port.
- Kontrol individual **Start / Stop / Restart** per project, serta aksi massal **Start All** & **Stop All**.
- Penghentian proses menggunakan `tree-kill` untuk menjamin tidak ada background process PHP/Node yang tertinggal (*no orphan processes*).

### 3. 🐘 Auto-Detect PHP Version & OTA PHP Downloader
- Otomatis membaca batasan versi PHP dari `composer.json` project (misal: `"php": "^8.2"` atau `^8.3`).
- Otomatis mendeteksi dan menggunakan binary PHP yang paling cocok dari:
  - Laragon (`C:\laragon\bin\php\` atau `D:\laragon\bin\php\`)
  - App Managed OTA PHP Runtimes
  - Custom PHP binary path per project
- **Over-The-Air (OTA) PHP Manager**: Download & ekstrak binary PHP versi resmi (*PHP 8.0, 8.1, 8.2, 8.3, 8.4*) langsung dari UI tanpa konfigurasi manual.
- **Auto-Recovery**: Otomatis mendeteksi error mismatch composer (`platform_check.php`) dan mengarahkan ke versi PHP yang lebih tinggi.

### 4. ⚙️ Background Workers & Daemons Orchestration
- **Frontend Dev Server**: Otomatis mendeteksi dan menjalankan `npm run dev` (Vite / Webpack).
- **Queue Worker**: Otomatis menjalankan background queue worker `php artisan queue:listen` / `queue:work`.
- **Task Scheduler**: Otomatis menjalankan background cron `php artisan schedule:work`.
- **Laravel Reverb**: Otomatis menjalankan websocket server `php artisan reverb:start`.
- Tab console viewer interaktif khusus untuk masing-masing daemon worker.

### 5. ⌨️ Interactive Artisan Command Palette (`Ctrl + K`)
- Shortcut keyboard global **`Ctrl + K`** untuk mencari dan mengeksekusi perintah Artisan:
  - `route:list`, `migrate`, `migrate:rollback`, `migrate:fresh --seed`, `optimize:clear`, `config:cache`, `view:clear`, `tinker`, dan custom command.
- Output log realtime langsung diarahkan ke ANSI console viewer.

### 6. 📝 In-App `.env` Quick Editor & `laravel.log` Viewer
- Modal editor `.env` dengan fitur filter pencarian variabel dan penyimpanan langsung yang aman.
- Tab khusus di Log Viewer untuk memantau error log dari `storage/logs/laravel.log` dengan fitur *Clear Log* dan *Open in Folder*.

### 7. 💓 Smart Port Manager & Live Health-Check
- Alokasi port dinamis bebas konflik mulai dari port default `8000`, `8001`, `8002`, dst.
- Healthcheck paralel dengan deteksi kesiapan endpoint `/up` — tombol URL menampilkan status **`starting...`** dan hanya aktif saat server sudah siap menerima request.
- Tampilan live latency response time (*ms*).

### 8. 🪟 Windows 11 Fluent UI & 2-Row Top Bar
- Header 2-baris yang lapang dan terorganisir:
  - **Baris 1**: Brand, MySQL status indicator (port 3306), Command Palette (`Ctrl+K`), Action Buttons (Start/Stop All, Scan, Add, PHP Manager, Settings, Theme).
  - **Baris 2**: Search bar luas, Filter pills (*All, Favorites, Running*), dan View Switcher (*Table List vs Grid Cards*).
- Dukungan **Light Mode**, **Dark Mode**, dan **System Mode** (*prefers-color-scheme*).
- Minimize to Windows 11 System Tray dengan quick context menu.

---

## 🛠️ Tech Stack

- **Framework**: Electron 34 + Vite 6
- **Frontend**: React 19 + TypeScript
- **Styling**: Tailwind CSS + Lucide Icons + AnsiUp
- **Tunneling**: Localtunnel + QRCode
- **Process Management**: Node.js `child_process` + `tree-kill` + `net` / `http` socket pings

---

## 🚀 Cara Menjalankan & Build

### 1. Prasyarat
- Node.js >= 18.x
- Git

### 2. Mode Development
```bash
# Clone repository
git clone https://github.com/oksgt/php-app-orchestrator.git
cd php-app-orchestrator

# Install dependencies
npm install

# Jalankan dalam mode development Electron + Vite
npm run dev:electron
```

### 3. Build Executable Windows (Production)
```bash
# Build binary folder Windows (win-unpacked)
npm run build:dir
```
File executable akan dibuat di folder:
```
release\win-unpacked\Web App Orchestrator.exe
```

---

## 📄 Lisensi

Proyek ini dilisensikan di bawah lisensi [MIT](LICENSE).
