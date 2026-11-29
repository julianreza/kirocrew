# Kiro Crew Admin Dashboard

Next.js 16 + React 19 + Tailwind CSS v4 + Supabase + Bun Admin Dashboard equipped with a **3-Bot + 6-Custom-Agent** Kiro Crew delivery setup.

- **Production:** https://kirocrew.vercel.app
- **API Docs:** [`docs/API.md`](./docs/API.md)
- **Changelog:** [`CHANGELOG.md`](./CHANGELOG.md)
- **Kiro Crew & Discord Runbook:** [`.kiro/bots/SETUP-DISCORD-AND-DEMO.md`](./.kiro/bots/SETUP-DISCORD-AND-DEMO.md)

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) & React 19
- **Styling & UI:** Tailwind CSS v4 + shadcn/ui (`@base-ui/react`, `lucide-react`)
- **Database:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) — schema in [`supabase/schema.sql`](./supabase/schema.sql)
- **Runtime & Package Manager:** Bun (`bun@1.4.4`)

---

## Local Setup

1. Install dependencies:
   ```bash
   bun install
   ```
2. Copy environment variables and fill in your Supabase project credentials:
   ```bash
   cp env.example .env.local
   ```
3. Apply [`supabase/schema.sql`](./supabase/schema.sql) to your Supabase database.
4. Start the development server:
   ```bash
   bun dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Verification Commands

```bash
bun test              # Run unit & config baseline tests
bunx tsc --noEmit     # TypeScript typecheck
bun run lint          # ESLint
bun run build         # Production Next.js build
```

---

## API Endpoints

| Route | Methods | Purpose |
| --- | --- | --- |
| `/api/dashboard` | `GET` | Overview metrics, series, quotas, and recent activity |
| `/api/orders` | `GET`, `POST` | List/filter orders (with `summary.flaggedCount`) & create orders |
| `/api/orders/[id]` | `PATCH`, `DELETE` | Update order status/fields or delete an order |
| `/api/customers` | `GET`, `POST` | Search/list customers & create customers |
| `/api/customers/[id]` | `PATCH`, `DELETE` | Update customer fields/active status or delete a customer |
| `/api/settings` | `GET`, `PUT` | Read and update workspace settings |

See [`docs/API.md`](./docs/API.md) for detailed request/response contracts.

---

## Kiro Crew Setup (3 Bots + 6 Custom Agents)

### 3 Bots ([`.kiro/bots/`](./.kiro/bots))
1. **`Orchestrator Bot`** ([`orchestrator-bot.md`](./.kiro/bots/orchestrator-bot.md)) — Conductor orchestrating Tech Lead → Approval Gate → Parallel FE/BE worktrees → Integrator → Isolated QA/Review → Docs, PR & Vercel deploy verification.
2. **`Issue Triage Bot`** ([`issue-triage-bot.md`](./.kiro/bots/issue-triage-bot.md)) — Strictly read-only intake from GitHub Issues (`gh issue list`), Discord `#issue-triage`, and production `5xx` alerts; scores `P0`–`P3` and hands off to `Orchestrator Bot`.
3. **`CI & Dependency Bot`** ([`ci-dependency-bot.md`](./.kiro/bots/ci-dependency-bot.md)) — Runs `tsc`/`lint`/`build`, dependency audits, and read-only live production `5xx` probes against `https://kirocrew.vercel.app`, handing off incidents to `Issue Triage Bot`.

### 6 Custom Agents ([`.kiro/agents/`](./.kiro/agents))
`tech-lead`, `be-worker`, `fe-worker`, `integrator`, `qa-agent`, and `docs-agent`.

Follow [`.kiro/bots/SETUP-DISCORD-AND-DEMO.md`](./.kiro/bots/SETUP-DISCORD-AND-DEMO.md) to connect Discord channels, sync custom agents to `~/.kiro/agents/`, and run the live demo.

<!-- pr-watcher smoke test -->
