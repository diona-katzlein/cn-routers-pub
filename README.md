# CN-Router

OpenAI-Compatible Multi-Provider AI Gateway, Pool Failover, Alias Router, & Live Traffic Monitor.

## Fitur Utama
- **Multi-Provider Pool & Priority**: Round-robin + fallback otomatis berdasarkan prioritas.
- **Model Aliases & Pool Bansos**: Pemetaan 1 nama alias publik ke banyak model upstream.
- **API Keys & Invite Generator**: Pembatasan IP, RPM, kuota token/credit, cooldown, serta izin model Uncensored/Abliterated.
- **Live Logs & Analytics**: Monitor trafik real-time (`cn-router-flow`), laporan harian (CSV), pemakaian per model, dan estimasi biaya USD/IDR live.
- **Fast Agentic Mode**: Mendukung tool-calling & reasoning untuk IDE (VS Code, Cursor, Kilo Code, dll).

---

## Panduan Instalasi

### 1. Prasyarat
- **Python 3.10+**
- **MySQL / MariaDB** (untuk penyimpanan log request)

### 2. Clone & Install Dependensi
```bash
git clone https://github.com/diona-katzlein/cn-routers-pub.git
cd cn-routers-pub

python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Konfigurasi Environment
Salin file `.env.example` menjadi `.env`, lalu sesuaikan konfigurasi MySQL (`MYSQL_USER=cn_router_user`, `MYSQL_DB=cn_router_db`, dll.) dan `ADMIN_PASSWORD`:
```bash
cp .env.example .env
```

### 4. Jalankan Server
Jalankan dengan **1 worker async** (wajib `--workers 1` agar rate-limiter & cooldown in-memory sinkron):
```bash
uvicorn main:app --host 0.0.0.0 --port 8001 --workers 1
```
Atau di Windows, cukup jalankan `launch.bat`.

Buka dashboard melalui browser di `http://localhost:8001`.

---

## Supported By

<a href="https://arxpay.my.id/?r=ARXFN5DZB" target="_blank">
  <img src="https://arxpay.my.id/static/img/arxpays-mark.webp" alt="ArxPay" width="64" />
</a>

**[Daftar / Akses ArxPay](https://arxpay.my.id/?r=ARXFN5DZB)**
