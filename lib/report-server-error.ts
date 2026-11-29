export interface ServerErrorPayload {
  message: string;
  method: string;
  path: string;
  routePath?: string;
  routeType?: string;
  statusCode?: number;
  code?: string;
  digest?: string;
  source?: "onRequestError" | "api-handler" | "client-error";
}

export interface ReportServerErrorResult {
  skipped: boolean;
  reason?: "no-targets" | "cooldown";
  discord?: "sent" | "failed" | "skipped";
  github?: "created" | "duplicate" | "failed" | "skipped";
  kirocrew?: "sent" | "failed" | "skipped";
}

export interface ReportServerErrorDeps {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  now?: () => number;
  cooldownMs?: number;
}

const DEFAULT_COOLDOWN_MS = 5 * 60 * 1000;
const MAX_COOLDOWN_ENTRIES = 200;
const DEFAULT_GITHUB_REPO = "julianreza/kirocrew";
const REQUEST_TIMEOUT_MS = 5000;

const recentSignatures = new Map<string, number>();

export function resetErrorCooldownCache(): void {
  recentSignatures.clear();
}

function truncate(value: string, max: number): string {
  const clean = value.replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function buildErrorSignature(payload: ServerErrorPayload): string {
  const method = payload.method.toUpperCase();
  const route = payload.routePath || payload.path.split("?")[0] || "/";
  const msg = truncate(payload.message, 120);
  return `${method}:${route}:${payload.code ?? ""}:${msg}`;
}

export function buildGitHubIssueTitle(payload: ServerErrorPayload): string {
  const method = payload.method.toUpperCase();
  const route = payload.routePath || payload.path.split("?")[0] || "/";
  const status = payload.statusCode ?? 500;
  return truncate(`[Prod ${status}] ${method} ${route}`, 120);
}

export function formatDiscordErrorEmbed(
  payload: ServerErrorPayload,
  timestampIso: string
) {
  const method = payload.method.toUpperCase();
  const route = payload.routePath || payload.path.split("?")[0] || "/";
  const status = payload.statusCode ?? 500;

  const fields = [
    { name: "Endpoint", value: `\`${method} ${truncate(payload.path, 200)}\``, inline: true },
    { name: "Route", value: `\`${truncate(route, 200)}\``, inline: true },
    { name: "Status", value: `\`HTTP ${status}\``, inline: true },
  ];

  if (payload.routeType) {
    fields.push({ name: "Type", value: `\`${payload.routeType}\``, inline: true });
  }
  if (payload.code) {
    fields.push({ name: "Error Code", value: `\`${truncate(payload.code, 80)}\``, inline: true });
  }
  if (payload.digest) {
    fields.push({ name: "Digest", value: `\`${truncate(payload.digest, 80)}\``, inline: true });
  }

  return {
    username: "KiroCrew Production Monitor",
    embeds: [
      {
        title: truncate(`🚨 Server Error (${status}) — ${method} ${route}`, 200),
        description: `\`\`\`\n${truncate(payload.message, 1000)}\n\`\`\``,
        color: 0xdc2626,
        fields,
        footer: {
          text: `Source: ${payload.source ?? "onRequestError"}`,
        },
        timestamp: timestampIso,
      },
    ],
  };
}

function buildGitHubIssueBody(
  payload: ServerErrorPayload,
  timestampIso: string
): string {
  const method = payload.method.toUpperCase();
  const route = payload.routePath || payload.path.split("?")[0] || "/";
  const status = payload.statusCode ?? 500;

  return [
    "## Automated Production Server Error Report",
    "",
    `- **Status:** \`HTTP ${status}\``,
    `- **Request:** \`${method} ${truncate(payload.path, 250)}\``,
    `- **Route:** \`${truncate(route, 250)}\``,
    payload.routeType ? `- **Route Type:** \`${payload.routeType}\`` : null,
    payload.code ? `- **Error Code:** \`${truncate(payload.code, 100)}\`` : null,
    payload.digest ? `- **Next.js Digest:** \`${truncate(payload.digest, 100)}\`` : null,
    `- **Source:** \`${payload.source ?? "onRequestError"}\``,
    `- **Timestamp (UTC):** \`${timestampIso}\``,
    "",
    "### Error Message",
    "```",
    truncate(payload.message, 1500),
    "```",
    "",
    "_Auto-reported by Next.js `instrumentation.ts` / server error hook for Kiro Crew triage._",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");
}

function isWithinCooldown(signature: string, nowMs: number, cooldownMs: number): boolean {
  const lastSeen = recentSignatures.get(signature);
  if (lastSeen !== undefined && nowMs - lastSeen < cooldownMs) {
    return true;
  }
  if (recentSignatures.size >= MAX_COOLDOWN_ENTRIES) {
    const oldestKey = recentSignatures.keys().next().value;
    if (oldestKey !== undefined) {
      recentSignatures.delete(oldestKey);
    }
  }
  recentSignatures.set(signature, nowMs);
  return false;
}

async function sendToDiscord(
  webhookUrl: string,
  payload: ServerErrorPayload,
  timestampIso: string,
  fetchImpl: typeof fetch
): Promise<"sent" | "failed"> {
  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formatDiscordErrorEmbed(payload, timestampIso)),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

async function createGitHubIssue(
  token: string,
  repo: string,
  payload: ServerErrorPayload,
  timestampIso: string,
  fetchImpl: typeof fetch
): Promise<"created" | "duplicate" | "failed"> {
  const title = buildGitHubIssueTitle(payload);
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "kirocrew-next-error-hook",
  };

  try {
    const listRes = await fetchImpl(
      `https://api.github.com/repos/${repo}/issues?state=open&per_page=30`,
      { method: "GET", headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }
    );
    if (listRes.ok) {
      const openItems = (await listRes.json()) as Array<{
        title?: string;
        pull_request?: unknown;
      }>;
      const alreadyOpen = openItems.some(
        (item) => !item.pull_request && item.title === title
      );
      if (alreadyOpen) {
        return "duplicate";
      }
    }

    const createRes = await fetchImpl(
      `https://api.github.com/repos/${repo}/issues`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          title,
          body: buildGitHubIssueBody(payload, timestampIso),
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      }
    );
    return createRes.ok ? "created" : "failed";
  } catch {
    return "failed";
  }
}

async function sendToKiroCrewWebhook(
  webhookUrl: string,
  token: string,
  payload: ServerErrorPayload,
  timestampIso: string,
  fetchImpl: typeof fetch
): Promise<"sent" | "failed"> {
  const title = buildGitHubIssueTitle(payload);
  const slug = (payload.routePath || payload.path)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
    .slice(0, 40) || "root";

  try {
    const res = await fetchImpl(webhookUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "Vercel Production 500",
        sessionKey: `hook:prod-500:${slug}`,
        deliver: true,
        message: `${title}\n\n${buildGitHubIssueBody(payload, timestampIso)}`,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

/**
 * Reports production server errors (5xx / unhandled throws) to configured channels:
 * - Discord webhook (`DISCORD_ERROR_WEBHOOK_URL`)
 * - GitHub Issues (`GITHUB_ERROR_TOKEN`, optional `GITHUB_ERROR_REPO`)
 * - Kiro Crew inbound webhook (`KIROCREW_WEBHOOK_URL` + `KIROCREW_WEBHOOK_TOKEN`)
 *
 * Safe to call anywhere on the server: silently no-ops when no targets are set,
 * suppresses bursts with a 5-minute cooldown, and never throws.
 */
export async function reportServerError(
  payload: ServerErrorPayload,
  deps: ReportServerErrorDeps = {}
): Promise<ReportServerErrorResult> {
  const env = deps.env ?? process.env;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const nowMs = (deps.now ?? Date.now)();
  const cooldownMs = deps.cooldownMs ?? DEFAULT_COOLDOWN_MS;

  const discordUrl = env.DISCORD_ERROR_WEBHOOK_URL?.trim();
  const githubToken = env.GITHUB_ERROR_TOKEN?.trim();
  const githubRepo = env.GITHUB_ERROR_REPO?.trim() || DEFAULT_GITHUB_REPO;
  const kiroUrl = env.KIROCREW_WEBHOOK_URL?.trim();
  const kiroToken = env.KIROCREW_WEBHOOK_TOKEN?.trim();

  if (!discordUrl && !githubToken && !(kiroUrl && kiroToken)) {
    return { skipped: true, reason: "no-targets" };
  }

  const signature = buildErrorSignature(payload);
  if (isWithinCooldown(signature, nowMs, cooldownMs)) {
    return { skipped: true, reason: "cooldown" };
  }

  const timestampIso = new Date(nowMs).toISOString();

  const [discord, github, kirocrew] = await Promise.all([
    discordUrl
      ? sendToDiscord(discordUrl, payload, timestampIso, fetchImpl)
      : Promise.resolve<"skipped">("skipped"),
    githubToken
      ? createGitHubIssue(githubToken, githubRepo, payload, timestampIso, fetchImpl)
      : Promise.resolve<"skipped">("skipped"),
    kiroUrl && kiroToken
      ? sendToKiroCrewWebhook(kiroUrl, kiroToken, payload, timestampIso, fetchImpl)
      : Promise.resolve<"skipped">("skipped"),
  ]);

  return { skipped: false, discord, github, kirocrew };
}
