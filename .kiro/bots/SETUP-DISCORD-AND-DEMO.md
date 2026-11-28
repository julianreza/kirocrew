# Setup Guide: 3 Kiro Bots + 6 Custom Agents + Discord Demo Runbook

Panduan ini dibuat khusus untuk repo `/Users/rezajulian/Documents/kirocrew` (Next.js 16 + React 19 + Supabase + Bun) agar siap didemokan dalam **1–3 hari**.

---

## Step 0 — WAJIB: Buat Initial Git Commit Dulu!
Saat ini branch `main` di repo ini belum memiliki commit (`No commits yet`). Fitur **isolated Git worktree** di Kiro Crew (`v0.12.0+`) membutuhkan minimal 1 commit di `main` agar bisa membuat worktree paralel untuk `be-worker` dan `fe-worker`.

Jalankan sekali di terminal:
```bash
cd /Users/rezajulian/Documents/kirocrew
git add .
git commit -m "chore: initial admin dashboard & kiro crew agent configs"
```

---

## Step 1 — Install Kiro Crew & Sinkronkan 6 Custom Agents
1. Jika Kiro Crew belum terpasang:
   ```bash
   curl -fsSL https://download.crew.kiro.dev/cli.sh | sh
   kirocrew setup
   kirocrew gateway
   ```
2. Enam Custom Agents sudah tersedia di `.kiro/agents/`:
   - `tech-lead.json` *(High-Reasoning: API Contract + Isolated Review)*
   - `be-worker.json` *(Fast: `app/api/**`, `lib/supabase/**`, `supabase/**`)*
   - `fe-worker.json` *(Fast: `components/**`, `app/page.tsx`)*
   - `integrator.json` *(Balanced: Merge worktrees + `tsc`/`lint`/`build`)*
   - `qa-agent.json` *(Isolated Context: `bun test` + Contract Verification)*
   - `docs-agent.json` *(Fast: `docs/API.md`, `CHANGELOG.md`, PR Summary)*
3. Jika Kiro Crew di mesinmu membaca custom agent dari direktori global `~/.kiro/agents/`, salin sekali:
   ```bash
   mkdir -p ~/.kiro/agents
   cp /Users/rezajulian/Documents/kirocrew/.kiro/agents/*.json ~/.kiro/agents/
   ```

---

## Step 2 — Setup Discord Bot & 3 Channel Demo (< 10 Menit)
1. **Buat Server Discord Pribadi** (misal nama server: `Kiro Crew Demo`) dengan 3 text channel:
   - `#delivery` → untuk **`Orchestrator Bot`**
   - `#issue-triage` → untuk **`Issue Triage Bot`**
   - `#ci-health` → untuk **`CI & Dependency Bot`**
2. **Buat Aplikasi di Discord Developer Portal** (`https://discord.com/developers/applications`):
   - Klik **New Application** → beri nama (misal `KiroCrewDemo`).
   - Buka tab **Bot** → klik **Reset Token** → simpan token-nya.
   - **PENTING:** Di bagian **Privileged Gateway Intents**, nyalakan **Message Content Intent** (wajib agar bot bisa membaca pesan di channel/thread server!).
   - Buka **OAuth2 → URL Generator** → centang scope `bot` → centang permissions `Send Messages`, `Read Message History`, `Create Public Threads`, `Send Messages in Threads` → buka URL hasil generate dan invite bot ke server `Kiro Crew Demo`.
3. **Ambil Discord User ID kamu:**
   - Di Discord App: **Settings → Advanced → nyalakan Developer Mode**.
   - Klik kanan profil kamu sendiri → **Copy User ID**.
4. **Hubungkan di Kiro Crew Dashboard:**
   - Buka **Settings → Messaging Channels → Discord**.
   - Aktifkan **Enable Discord**, tempel **Bot Token**, masukkan **User ID** kamu di **Allowed users**, lalu klik **Save** (atau isi `DISCORD_BOT_TOKEN` di `~/.kiro/crew/.env` lalu jalankan `kirocrew restart`).

---

## Step 3 — Buat 3 Kiro Bots di Kiro Crew Dashboard
Buka sidebar kiri **Bots** di Kiro Crew Web Dashboard dan buat 3 bot berikut dengan *copy-paste* playbook-nya:
1. **`Orchestrator Bot`** → dari [orchestrator-bot.md](./orchestrator-bot.md) *(Permission: `Normal`, Heartbeat: Off)*
2. **`Issue Triage Bot`** → dari [issue-triage-bot.md](./issue-triage-bot.md) *(Permission: `Reads`, Heartbeat: On/Manual)*
3. **`CI & Dependency Bot`** → dari [ci-dependency-bot.md](./ci-dependency-bot.md) *(Permission: `Reads`/`Normal`, Cron: Daily / Manual)*

> **Pre-Stage Prep (Sebelum Naik Panggung):**
> - Jalankan **1x audit** di `CI & Dependency Bot` agar **Repo Health Dashboard**-nya sudah berisi hasil nyata (bot ini akan langsung mendeteksi status `tsc`/`lint`/`build` dan paket yang tidak dipakai di `package.json`, seperti `cn` & `install`!).
> - Kirim **1 laporan bug** ke `Issue Triage Bot` agar **Issue Triage Dashboard**-nya sudah terisi 1 tiket terverifikasi siap di-handoff saat demo!

---

## Step 4 — Cheat Sheet Prompt untuk Live Demo (35 Menit, Anti-Dead-Air)

### Pre-Demo (Dilakukan H-1 / 15 menit sebelum acara)
- **Ke `CI & Dependency Bot` (`#ci-health`):**
  > `Jalankan full repo health check (tsc, lint, build) dan audit package.json. Update Repo Health Dashboard kamu.`
- **Ke `Issue Triage Bot` (`#issue-triage`):**
  > `Ada laporan dari tim ops: di halaman Orders dashboard, user belum bisa memfilter order berdasarkan status "Flagged" lewat API/UI sekaligus melihat jumlah total order yang di-flag dengan badge peringatan, dan endpoint POST/PATCH order belum memvalidasi amount <= 0. Tolong triage, cari file terdampak, dan kasih prioritas.`

### Di Atas Panggung — Babak 1 (Menit 10–14)
1. Tunjukkan 30 detik **Repo Health Dashboard** (`CI & Dependency Bot`) & 30 detik **Triage Dashboard** (`Issue Triage Bot`).
2. Dari HP lewat Discord `#delivery`, kirim ke **`Orchestrator Bot`**:
   > `[mini] Tolong kerjakan tiket dari Issue Triage Bot: tambahkan validasi amount > 0 + summary count untuk status "Flagged" di endpoint Orders API (app/api/orders), dan tampilkan Filter "Flagged Only" + Flagged Alert Badge di Dashboard Orders UI (components/dashboard/data-section.tsx). Jalankan Tech Lead dulu untuk API contract & file ownership, lalu tunggu approval saya.`
3. Tunggu ~30–60 detik → **Proposal Card** muncul di Discord & Dashboard → tunjukkan **Strict File Ownership** + **Command-Denied List / Sandbox** → balas dari HP:
   > `Approve, silakan jalankan be-worker dan fe-worker paralel.`

### Di Atas Panggung — Babak "Cooking Show" (Menit 14–22)
- Biarkan `be-worker` + `fe-worker` bekerja paralel di background → pindah ke slide untuk menjelaskan arsitektur penuh (3 Kiro Bots, 6 Workers, Isolated Git Worktree, Tiered Models, Circuit Breaker max 2x retry).

### Di Atas Panggung — Babak 2 (Menit 22–29)
- Notifikasi Report Card masuk ke Discord `#delivery`!
- Buka **Kiro Crew Web Dashboard** (zoom 125–150%) dan tunjukkan:
  1. Worktree terpisah `be-worker` & `fe-worker` yang digabung `integrator`.
  2. Bukti tes nyata dari `qa-agent` (isolated context) & audit `tech-lead`.
  3. Update otomatis `docs/API.md` & `CHANGELOG.md` dari `docs-agent`.
  4. **Living Dashboard** `Orchestrator Bot` yang ikut ter-update.

### Plan B (Jika Wi-Fi Venue Bermasalah)
- Lakukan minimal **1x full dry run sukses** H-1, biarkan sesi & Report Card-nya tersimpan di Kiro Crew Web Dashboard, dan rekam **clip layar 60 detik** untuk cadangan jika API latency melonjak di panggung.
