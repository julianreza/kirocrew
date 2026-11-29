import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NextRequest } from "next/server";
import { parseCustomerFilters, parseCustomerInput } from "./customer-input";
import { GET, POST } from "./route";

const url = "http://localhost/api/customers";
const validCustomer = { name: "Clara", email: "clara@example.com" };

describe("Customers API contract", () => {
  it("combines search, plan and inactive filtering", () => {
    assert.deepEqual(
      parseCustomerFilters(new URLSearchParams("q=%20Clara%20&plan=Growth&active=false")),
      { filters: { q: "Clara", plan: "Growth", active: false } },
    );
    assert.deepEqual(parseCustomerFilters(new URLSearchParams()), {
      filters: { q: undefined, plan: null, active: null },
    });
    assert.deepEqual(parseCustomerFilters(new URLSearchParams("active=true")), {
      filters: { q: undefined, plan: null, active: true },
    });
  });

  it("returns HTTP 400 for an invalid plan or active filter", async () => {
    for (const query of ["plan=Unknown", "active=1", "active="]) {
      const response = await GET(new NextRequest(`${url}?${query}`));
      assert.equal(response.status, 400);
      assert.equal(typeof (await response.json()).error, "string");
    }
  });

  it("returns HTTP 400 for invalid email and spent values", async () => {
    const invalid = [
      null,
      { ...validCustomer, email: "clara@" },
      { ...validCustomer, email: "clara..test@example.com" },
      { ...validCustomer, spent: -0.1 },
      { ...validCustomer, spent: "0" },
      { ...validCustomer, spent: "" },
      { ...validCustomer, spent: null },
      { ...validCustomer, spent: false },
      { ...validCustomer, spent: 2_147_483_648 },
    ];
    for (const body of invalid) {
      const response = await POST(new NextRequest(url, {
        method: "POST",
        body: JSON.stringify(body),
      }));
      assert.equal(response.status, 400);
      assert.equal(typeof (await response.json()).error, "string");
    }
  });

  it("defaults omitted spent to zero and rounds valid fractional spent", () => {
    for (const [spent, expected] of [[undefined, 0], [0, 0], [10.5, 11]]) {
      assert.deepEqual(parseCustomerInput({ ...validCustomer, spent }), {
        customer: { ...validCustomer, spent: expected, plan: "Starter", active: true },
      });
    }
    assert.ok("error" in parseCustomerInput({ ...validCustomer, spent: Infinity }));
  });
});
