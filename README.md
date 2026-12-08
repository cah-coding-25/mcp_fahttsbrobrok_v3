# FahVoiceForge MCP HTTPS Server (Vercel & Hosting Node Ready)

Paket ZIP ini berisi server **Model Context Protocol (MCP)** yang sudah dikompilasi ke **CommonJS (`api/index.js`)** agar 100% langsung berjalan di **Vercel Serverless** maupun hosting Node.js lain tanpa error build/ESM, mendukung **HTTPS penuh**, OAuth 2.0 Discovery, Smart Voice Text Splitter Pro, dan isolasi per **ID unik setiap aplikasi** (`/mcp/w/<ID_Unik_Aplikasi>`).

## Cara Deploy Gratis ke Vercel (Wajib HTTPS)

1. Ekstrak seluruh isi file ZIP ini ke folder baru di komputer/HP Anda.
2. Buat repository baru di **GitHub**, lalu upload seluruh isi folder ini (pastikan folder `api/` termasuk `api/index.js`, `package.json`, `vercel.json` ikut ter-upload).
3. Buka **https://vercel.com/new**, impor repository GitHub tersebut.
4. Pada **Environment Variables** di Vercel:
   - `MCP_TOKEN_SECRET` = isi string acak minimal 32 karakter.
5. *(Sangat Disarankan agar Multi-Perangkat & Antrean 100% Stabil di Vercel Serverless)*:
   - Di dashboard proyek Vercel Anda, buka tab **Storage** -> **Connect Store** -> pilih **Upstash Redis** (atau **Vercel KV**, paket gratis tersedia).
   - Vercel otomatis mengisi variabel `KV_REST_API_URL` & `KV_REST_API_TOKEN` (atau `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`).
   - Tanpa Redis/KV, Vercel menyimpan antrean sementara di `/tmp` per kontainer saja (bisa tidak sinkron bila Vercel memindahkan request ke kontainer lain). Dengan Redis/KV gratis, ribuan perangkat tetap terisolasi per `/mcp/w/<app_unique_id>` dan sinkron 100%.
6. Klik **Deploy** (atau **Redeploy** jika baru menambahkan Redis/KV). Domain **HTTPS** gratis langsung aktif.
7. Tempel domain `https://nama-proyek.vercel.app` ke aplikasi Fahtts (menu **Pengaturan -> Konektor MCP AI**). Setiap instalasi aplikasi otomatis memiliki **ID Unik Aplikasi** (`and_ws_...`) dan kredensial sendiri sehingga tidak pernah bertabrakan antar perangkat.

## Deploy ke Hosting Node Permanen (Railway / Render / VPS)
- Jalankan `npm install` lalu `npm start` (menjalankan `node api/index.js` pada `process.env.PORT || 3000`).

## Endpoint Penting (HTTPS)
- Status Server: `https://<domain-vercel>/` dan `https://<domain-vercel>/api/health`
- MCP Server per Aplikasi: `https://<domain-vercel>/mcp/w/<app_unique_id>`
- OAuth Metadata: `https://<domain-vercel>/.well-known/oauth-authorization-server`
