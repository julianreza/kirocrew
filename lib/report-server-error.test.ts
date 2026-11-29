import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  buildGitHubIssueTitle,
  formatDiscordErrorEmbed,
  reportServerError,
  resetErrorCooldownCache,
  type ServerErrorPayload,
} from "./report-server-error";

const SAMPLE_ERROR: ServerErrorPayload = {
  message: "Database connection timed out",
  method: "POST",
  path: "/api/orders",
  routePath: "/api/orders",
  routeType: "route",
  statusCode: 500,
  code: "57014",
  source: "api-handler",
};

describe("reportServerError", () => {
  beforeEach(() => {
    resetErrorCooldownCache();
  });

  it("no-ops cleanly when no target env vars are configured", async () => {
    let called = false;
    const mockFetch = (async () => {
      called = true;
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;

    const result = await reportServerError(SAMPLE_ERROR, {
      env: {},
      fetchImpl: mockFetch,
    });

    assert.equal(called, false);
    assert.deepEqual(result, { skipped: true, reason: "no-targets" });
  });

  it("sends Discord embed and suppresses duplicate bursts within cooldown", async () => {
    const calls: Array<{ url: string; body: string }> = [];
    const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body ?? "") });
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;

    const env = {
      DISCORD_ERROR_WEBHOOK_URL: "https://discord.com/api/webhooks/test/token",
    };

    const first = await reportServerError(SAMPLE_ERROR, {
      env,
      fetchImpl: mockFetch,
      now: () => 1_000_000,
      cooldownMs: 60_000,
    });
    const second = await reportServerError(SAMPLE_ERROR, {
      env,
      fetchImpl: mockFetch,
      now: () => 1_030_000,
      cooldownMs: 60_000,
    });

    assert.equal(first.skipped, false);
    assert.equal(first.discord, "sent");
    assert.equal(second.skipped, true);
    assert.equal(second.reason, "cooldown");
    assert.equal(calls.length, 1);

    const parsed = JSON.parse(calls[0].body);
    assert.equal(parsed.embeds[0].color, 0xdc2626);
    assert.match(parsed.embeds[0].title, /POST \/api\/orders/);
  });

  it("deduplicates open GitHub issues before creating a new issue", async () => {
    const title = buildGitHubIssueTitle(SAMPLE_ERROR);
    const methods: string[] = [];

    const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
      methods.push(`${init?.method ?? "GET"} ${String(input)}`);
      if ((init?.method ?? "GET") === "GET") {
        return new Response(JSON.stringify([{ title }]), { status: 200 });
      }
      return new Response(JSON.stringify({ number: 99 }), { status: 201 });
    }) as unknown as typeof fetch;

    const result = await reportServerError(SAMPLE_ERROR, {
      env: { GITHUB_ERROR_TOKEN: "ghp_test_token" },
      fetchImpl: mockFetch,
    });

    assert.equal(result.github, "duplicate");
    assert.equal(methods.length, 1);
  });

  it("creates GitHub issue and sends Kiro Crew webhook when configured, never throwing on failure", async () => {
    const calls: string[] = [];
    const mockFetch = (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      calls.push(`${init?.method ?? "GET"} ${url}`);
      if (url.includes("discord.com")) {
        throw new Error("network down");
      }
      if (url.includes("api.github.com") && (init?.method ?? "GET") === "GET") {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 201 });
    }) as unknown as typeof fetch;

    const result = await reportServerError(SAMPLE_ERROR, {
      env: {
        DISCORD_ERROR_WEBHOOK_URL: "https://discord.com/api/webhooks/test/token",
        GITHUB_ERROR_TOKEN: "ghp_test_token",
        KIROCREW_WEBHOOK_URL: "https://tunnel.example.com/api/hooks/agent",
        KIROCREW_WEBHOOK_TOKEN: "kc_test_token",
      },
      fetchImpl: mockFetch,
    });

    assert.equal(result.skipped, false);
    assert.equal(result.discord, "failed");
    assert.equal(result.github, "created");
    assert.equal(result.kirocrew, "sent");
    assert.equal(calls.length, 4);
  });

  it("formats Discord embed with expected fields", () => {
    const embed = formatDiscordErrorEmbed(SAMPLE_ERROR, "2026-11-29T14:00:00.000Z");
    assert.equal(embed.embeds.length, 1);
    assert.equal(embed.embeds[0].timestamp, "2026-11-29T14:00:00.000Z");
    assert.ok(embed.embeds[0].fields.some((f) => f.name === "Error Code"));
  });

  it("supports client-error source payloads cleanly", async () => {
    const bodies: string[] = [];
    const mockFetch = (async (_input: string | URL | Request, init?: RequestInit) => {
      bodies.push(String(init?.body ?? ""));
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;

    const result = await reportServerError(
      {
        message: "Cannot read properties of undefined (reading 'status')",
        method: "CLIENT",
        path: "/?tab=orders",
        routePath: "/",
        routeType: "error-boundary",
        statusCode: 500,
        source: "client-error",
      },
      {
        env: {
          DISCORD_ERROR_WEBHOOK_URL: "https://discord.com/api/webhooks/test/token",
        },
        fetchImpl: mockFetch,
      }
    );

    assert.equal(result.skipped, false);
    assert.equal(result.discord, "sent");
    assert.equal(bodies.length, 1);
    const parsed = JSON.parse(bodies[0]);
    assert.equal(parsed.embeds[0].footer.text, "Source: client-error");
    assert.match(parsed.embeds[0].title, /CLIENT \//);
  });
});
