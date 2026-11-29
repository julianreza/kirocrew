import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  CUSTOMERS,
  formatCurrency,
  INITIAL_ORDERS,
  KPI_METRICS,
  REVENUE_SERIES,
  SYSTEM_QUOTAS,
  type OrderStatus,
} from "./dashboard-data";

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  "Completed",
  "Pending",
  "Processing",
  "Flagged",
]);

const VALID_CUSTOMER_PLANS = new Set(["Enterprise", "Growth", "Starter"]);

describe("dashboard-data baseline", () => {
  it("formats USD amounts without decimal places", () => {
    assert.equal(formatCurrency(0), "$0");
    assert.equal(formatCurrency(640), "$640");
    assert.equal(formatCurrency(148920), "$148,920");
  });

  it("keeps seed orders aligned with contract invariants", () => {
    assert.ok(INITIAL_ORDERS.length > 0);
    for (const order of INITIAL_ORDERS) {
      assert.ok(order.id.startsWith("ORD-"));
      assert.ok(order.customer.trim().length > 0);
      assert.ok(order.email.includes("@"));
      assert.ok(Number.isInteger(order.amount) && order.amount > 0);
      assert.ok(VALID_ORDER_STATUSES.has(order.status));
    }
    const flaggedCount = INITIAL_ORDERS.filter(
      (order) => order.status === "Flagged"
    ).length;
    assert.ok(flaggedCount >= 1);
  });

  it("keeps seed customers, KPIs, series, and quotas well-formed", () => {
    assert.ok(CUSTOMERS.length > 0);
    for (const customer of CUSTOMERS) {
      assert.ok(customer.id.startsWith("CUS-"));
      assert.ok(customer.email.includes("@"));
      assert.ok(VALID_CUSTOMER_PLANS.has(customer.plan));
      assert.ok(customer.spent >= 0);
    }

    assert.equal(KPI_METRICS.length, 4);
    assert.equal(REVENUE_SERIES["7D"].length, 7);
    assert.equal(REVENUE_SERIES["30D"].length, 8);
    assert.equal(REVENUE_SERIES["12M"].length, 12);

    for (const quota of SYSTEM_QUOTAS) {
      assert.ok(quota.value >= 0 && quota.value <= quota.max);
    }
  });
});

describe("kiro crew agent configs", () => {
  it("defines valid JSON specs for all 6 custom agents", () => {
    const agentsDir = join(process.cwd(), ".kiro", "agents");
    const files = readdirSync(agentsDir).filter((f) => f.endsWith(".json")).sort();
    assert.deepEqual(files, [
      "be-worker.json",
      "docs-agent.json",
      "fe-worker.json",
      "integrator.json",
      "qa-agent.json",
      "tech-lead.json",
    ]);

    for (const file of files) {
      const spec = JSON.parse(readFileSync(join(agentsDir, file), "utf8")) as {
        name?: string;
        description?: string;
        model?: string;
        tools?: string[];
        prompt?: string;
      };
      assert.equal(spec.name, file.replace(".json", ""));
      assert.ok(typeof spec.description === "string" && spec.description.length > 0);
      assert.ok(typeof spec.model === "string" && spec.model.length > 0);
      assert.ok(Array.isArray(spec.tools) && spec.tools.length > 0);
      assert.ok(!spec.tools.includes("@kirocrew-work"));
      assert.ok(typeof spec.prompt === "string" && spec.prompt.length > 0);
    }
  });
});
